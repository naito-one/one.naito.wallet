import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { shallowRef, type Ref } from 'vue'
import { walletGrants } from '../db/schema'
import {
  getDomainKey,
  holdsSigningKey,
  setRotatingKey,
  unverifiedWallets,
} from '../lib/keyring'
import { decodeAll } from './codec'
import type { SyncHooks } from './engine'
import { syncTables, type Row, type SyncTableName } from './registry'
import { createLocalStore, type LocalDb } from './store'

/**
 * Tables rewritten by a key rotation or a password change. The user's stream carries them
 */
export const REKEYED_TABLES = [
  'wallet_grants_held',
  'known_users',
  'wallet_grants_issued',
] as const satisfies SyncTableName[]

// plain SQL, because the live query system needs it
/**
 * Wallets shared with the user whose grant is dropped, with rows still stored here
 *
 * The owner's own dropped grant means a deleted wallet instead, handled by `deleteWalletsLeftElsewhere`
 */
const REVOKED_QUERY = `SELECT g.wallet_id FROM wallet_grants g
  JOIN wallets w ON w.id = g.wallet_id AND NOT w.deleted
  WHERE g.user_id = $1 AND g.granted_by <> $1 AND g.deleted`

export interface WalletRulesDeps {
  /**
   * Read on each use, because reconnecting to the database worker replaces the database
   */
  db: () => LocalDb
  pg: () => PGliteWithLive
  /**
   * `GET /api/wallets`, to fetch wallets a new grant gives access to
   */
  findWallets: (ids: string[]) => Promise<Row[]>
}

export interface WalletRules extends SyncHooks {
  /**
   * Wallets shared with the user whose grant was dropped, with rows still stored here. They stay until the user keeps or deletes the wallet
   */
  readonly revoked: Readonly<Ref<string[]>>
}

/**
 * Create the rules the sync engine runs about wallets and their grants
 */
export function createWalletRules(deps: WalletRulesDeps): WalletRules {
  const revoked = shallowRef<string[]>([])
  const store = () => createLocalStore(deps.db())

  /**
   * Fetch the server's rows of wallets we hold a key for
   *
   * The user's stream only pushes a wallet when its row changes. So it never delivers a wallet a new grant gives access to, or the changes made while our grant was gone
   *
   * @param ids Wallets to fetch. Defaults to wallets we hold a grant on but don't store
   */
  async function fetchWallets(userId: string, ids?: string[]) {
    try {
      // a wallet without a key can't be opened yet. it is fetched once its key is unwrapped
      const wanted = (ids ?? (await store().missingWallets(userId))).filter(
        (id) => getDomainKey(id),
      )
      if (wanted.length === 0) {
        return
      }
      const wire = await deps.findWallets(wanted)
      // the stream isn't the only source of the rotation flag
      await store().saveRotationFlags(wire)
      const { rows, undecoded } = await decodeAll(
        syncTables.wallets,
        wire,
        userId,
      )
      await store().applyRemote(syncTables.wallets, rows, undefined, undecoded)
    } catch (err) {
      console.error('Failed to fetch wallets the streams cannot deliver', err)
    }
  }

  return {
    revoked,

    async start(userId) {
      // a dropped grant is the only sign of a wallet deleted while this device was away
      await store().deleteWalletsLeftElsewhere(userId)
      // a rotation this device started seals under its new key. one prepared under other account keys waits for a session holding them
      for (const rotation of await store().rotations()) {
        if (
          rotation.stage !== 'locking' &&
          holdsSigningKey(rotation.signingPublicKey)
        ) {
          setRotatingKey(rotation.walletId, rotation.domainKey)
        }
      }
      return [
        await deps.pg().live.query<{
          wallet_id: string
        }>(REVOKED_QUERY, [userId], (results) => {
          revoked.value = results.rows.map((wallet) => wallet.wallet_id)
        }),
      ]
    },

    stop() {
      revoked.value = []
    },

    async applied(userId, table, rows) {
      if (table.table === walletGrants && rows.some((row) => row.deleted)) {
        await store().deleteWalletsLeftElsewhere(userId)
      }
    },

    unsealable: unverifiedWallets,

    async gone(userId, walletId) {
      // like for revoked access. the engine then forgets its key
      await store().dropHeldGrant(userId, walletId)
    },

    keysChanged: fetchWallets,

    userLive: (userId) => fetchWallets(userId),
  }
}
