import type { PGliteWithLive } from '@electric-sql/pglite/live'
import { shallowRef, type Ref } from 'vue'
import { walletGrants, type WalletGrant } from '../db/schema'
import {
  forgetDomainKey,
  getDomainKey,
  holdsSigningKey,
  setRotatingKey,
  unverifiedWallets,
  unwrapHeldGrants,
} from '../lib/keyring'
import type { HookedEngine, SyncHooks } from './engine'
import { syncTables, type Row, type SyncTableName } from './registry'
import { createLocalStore, type LocalDb } from './store'

/**
 * Tables rewritten by a key rotation or a password change. The user's stream carries them
 */
export const REKEYED_TABLES = [
  'wallet_grants_held',
  'known_users',
  'import_templates',
  'seen_tips',
  'wallet_grants_issued',
] as const satisfies SyncTableName[]

// plain SQL, because the live query system needs it
/**
 * Wallets shared with the user whose grant is dropped, with rows still stored here
 *
 * The owner's own dropped grant means a deleted wallet instead, handled by `deleteWalletsLeftElsewhere`
 */
const REVOKED_QUERY = `SELECT g.wallet_id FROM wallet.wallet_grants g
  JOIN wallet.wallets w ON w.id = g.wallet_id AND NOT w.deleted
  WHERE g.user_id = $1 AND g.granted_by <> $1 AND g.deleted`
const PEERS_QUERY = 'SELECT user_id FROM wallet.known_users WHERE NOT deleted'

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
 * Create the rules the sync engine runs about wallets, their grants and the keys the grants wrap
 *
 * We unwrap the grants on start, when they arrive, and when their issuer's known-user entry changes
 */
export function createWalletRules(deps: WalletRulesDeps): WalletRules {
  const revoked = shallowRef<string[]>([])
  const store = () => createLocalStore(deps.db())
  // set while the engine runs
  let engine: HookedEngine | undefined
  // the peers of the last `onKnownUsers`, to tell which ones changed
  let knownPeers = new Set<string>()
  let unwrapping: Promise<unknown> = Promise.resolve()

  /**
   * Unwrap the domain keys of the grants of `userId` selected by `which`, and store the changed key sources
   *
   * Runs one at a time, because each run reads the key sources the previous one stores
   *
   * @returns Wallets whose grants were checked, whether their key changed or not
   */
  function unwrap(
    userId: string,
    which: (grant: WalletGrant) => boolean,
  ): Promise<string[]> {
    const run = unwrapping.then(async () => {
      // the engine may have stopped meanwhile
      if (engine?.status.syncing !== userId) {
        return []
      }
      const { grants, knownUsers } = await store().userRows()
      // the deleted wallet row uploads sealed under the wallet's key. until it does, the user's own deleted grant still gives that key
      const deleting = new Set(await store().queuedWalletDeletions())
      const held = grants
        .filter((grant) => grant.userId === userId)
        .map((grant) =>
          grant.grantedBy === userId && deleting.has(grant.walletId)
            ? { ...grant, deleted: false }
            : grant,
        )
      // all grants of a wallet, because accepting one depends on the others
      const wallets = new Set(held.filter(which).map((grant) => grant.walletId))
      if (wallets.size === 0) {
        return []
      }
      const changed = await unwrapHeldGrants(
        held.filter((grant) => wallets.has(grant.walletId)),
        knownUsers,
        await store().keySources(),
      )
      await store().saveKeySources(changed)
      return [...wallets]
    })
    // the next run waits for this one even if it fails
    unwrapping = run.catch(() => {})
    return run
  }

  /**
   * Unwrap again the grants selected by `which`. Then fetch their wallets and retry what their keys may open
   *
   * @param reach Whether to fetch the wallets and retry what their keys may open. False while starting
   */
  async function rekey(
    userId: string,
    which: (grant: WalletGrant) => boolean,
    reach = true,
  ) {
    try {
      const touched = await unwrap(userId, which)
      if (reach && touched.length > 0 && engine) {
        void engine.track(fetchWallets(userId, touched))
        await engine.keysChanged(touched)
      }
    } catch (err) {
      engine?.fail('Failed to unwrap grants again', err)
      throw err
    }
  }

  /**
   * Unwrap again the grants issued by these peers
   */
  function onKnownUsers(userId: string, userIds: string[]) {
    const peers = new Set(userIds)
    // include removed peers, so we forget the keys from their grants
    const changed = new Set([...peers, ...knownPeers])
    knownPeers = peers
    // logged by `rekey`
    void engine
      ?.track(rekey(userId, (grant) => changed.has(grant.grantedBy)))
      .catch(() => {})
  }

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
      await engine?.receive(syncTables.wallets, wire, userId)
    } catch (err) {
      console.error('Failed to fetch wallets the streams cannot deliver', err)
    }
  }

  return {
    revoked,

    async start(userId, hooked) {
      engine = hooked
      await rekey(userId, () => true, false)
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
        deps.pg().live.query<{
          wallet_id: string
        }>(REVOKED_QUERY, [userId], (results) => {
          revoked.value = results.rows.map((wallet) => wallet.wallet_id)
        }),
        // unwraps right away when the app adds a known user, without waiting for the server's echo
        deps.pg().live.query<{ user_id: string }>(PEERS_QUERY, [], (results) =>
          onKnownUsers(
            userId,
            results.rows.map((peer) => peer.user_id),
          ),
        ),
      ]
    },

    stop() {
      engine = undefined
      knownPeers = new Set()
      revoked.value = []
    },

    async applied(userId, table, rows) {
      if (table.table !== walletGrants) {
        return
      }
      const ids = new Set(rows.map((row) => row.id))
      // logged by `rekey`, and retried on the next start
      await rekey(userId, (grant) => ids.has(grant.id)).catch(() => {})
      if (rows.some((row) => row.deleted)) {
        await store().deleteWalletsLeftElsewhere(userId)
      }
    },

    async discarded(userId, table, rows) {
      if (table.table !== walletGrants) {
        return
      }
      const wallets = new Set(
        rows
          .filter((row) => row.userId === userId)
          .map((row) => row.walletId as string),
      )
      if (wallets.size === 0) {
        return
      }
      // `unwrap` skips a wallet without a held grant, so it would keep its key
      const { grants } = await store().userRows()
      for (const walletId of wallets) {
        if (
          !grants.some(
            (grant) => grant.userId === userId && grant.walletId === walletId,
          )
        ) {
          forgetDomainKey(walletId)
        }
      }
      // logged by `rekey`
      await rekey(userId, (grant) => wallets.has(grant.walletId)).catch(
        () => {},
      )
    },

    unsealable: unverifiedWallets,

    async gone(userId, walletId) {
      // we drop the grant, as if the server had revoked our access
      await store().dropHeldGrant(userId, walletId)
      await rekey(userId, (grant) => grant.walletId === walletId, false)
    },

    userLive: (userId) => fetchWallets(userId),
  }
}
