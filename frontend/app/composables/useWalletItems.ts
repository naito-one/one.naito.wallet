import { eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { lockedSession, session } from '~/lib/session'
import { hasDomainKey, latestPeers, unverifiedIssuer } from '~/lib/keyring'
import { flaggedWallets } from '~/sync/store'
import type { WalletItem } from '~/lib/walletItem'

/**
 * Get every wallet this device knows, with the current user's permissions, and the peers they verified
 *
 * @param placeholderName Name of wallets we hold no key for
 */
export default function useWalletItems(placeholderName: string) {
  const { $sync, $rotation } = useNuxtApp()

  const userId = computed(() => (session.value ?? lockedSession.value)?.userId)

  const wallets = liveIncrementalQuery(
    db
      .select({
        ...getTableColumns(schema.wallets),
        demo: schema.demoWallets.kind,
      })
      .from(schema.wallets)
      .leftJoin(
        schema.demoWallets,
        eq(schema.demoWallets.walletId, schema.wallets.id),
      )
      .where(not(schema.wallets.deleted))
      .orderBy(schema.wallets.created, schema.wallets.id),
    schema.wallets.id,
  )
  const grants = liveIncrementalQuery(
    db.select().from(schema.walletGrants),
    schema.walletGrants.id,
  )
  const knownUsers = liveIncrementalQuery(
    db.select().from(schema.knownUsers),
    schema.knownUsers.id,
  )
  const rotationFlags = liveIncrementalQuery(
    flaggedWallets(db),
    schema.walletRotations.walletId,
  )

  const flagged = computed(
    () => new Set((rotationFlags.rows.value ?? []).map((row) => row.walletId)),
  )
  // a trusted device keeps every wallet offline, see `keepEveryWallet` in the sync engine
  const keptOffline = computed(
    () =>
      new Set(
        (session.value ?? lockedSession.value)?.trusted
          ? (grants.rows.value ?? [])
              .filter((grant) => !grant.deleted)
              .map((grant) => grant.walletId)
          : [],
      ),
  )
  const latest = computed(() => latestPeers(knownUsers.rows.value ?? []))
  const peers = computed(() =>
    [...latest.value.values()].sort((a, b) =>
      a.nickname.localeCompare(b.nickname),
    ),
  )

  /**
   * True once every source of the items answered, so an item never changes because a source answered late
   *
   * A locked session waits too, since the unlock modal covers the list
   */
  const answered = computed(
    () =>
      [wallets, grants, knownUsers, rotationFlags].every(
        (query) => query.rows.value !== undefined,
      ) &&
      !lockedSession.value &&
      (!session.value || $rotation.status.resumed),
  )

  const items = computed<WalletItem[] | undefined>(() => {
    const all = grants.rows.value
    const stored = wallets.rows.value
    if (!answered.value || !all || !stored) {
      return undefined
    }
    const item = (
      wallet: schema.Wallet,
      demo: WalletItem['demo'],
      held: schema.WalletGrant | undefined,
      unopened: boolean,
    ): WalletItem => ({
      wallet,
      demo,
      unopened,
      held,
      issued: all.filter(
        (g) =>
          g.walletId === wallet.id &&
          g.grantedBy === userId.value &&
          g.userId !== userId.value &&
          !g.deleted,
      ),
      // a wallet created without an account has no grant, and we own it
      owner: !held || (held.grantedBy === userId.value && !held.deleted),
      canWrite: (held?.accessLevel ?? 'write') === 'write',
      stuck: $rotation.status.stuck.includes(wallet.id),
      rotatingHere: $rotation.status.rotating.includes(wallet.id),
      revoked: Boolean(held?.deleted),
      rotating: flagged.value.has(wallet.id),
      unverified: Boolean(unverifiedIssuer(wallet.id)),
      hasKey: hasDomainKey(wallet.id),
    })
    const shown = stored.map(({ demo, ...wallet }) =>
      item(
        wallet,
        demo,
        all.find((g) => g.walletId === wallet.id && g.userId === userId.value),
        false,
      ),
    )
    // we can't open the row of a wallet we hold no key for, so we show a placeholder
    // only once the issuers caught up, because a grant can arrive before its issuer's known-users entry
    const unopened = all
      .filter(
        (g) =>
          $sync.status.complete.grantIssuers &&
          g.userId === userId.value &&
          !g.deleted &&
          !hasDomainKey(g.walletId) &&
          !stored.some((wallet) => wallet.id === g.walletId),
      )
      .map((held) =>
        item(
          {
            id: held.walletId,
            name: placeholderName,
            // we can't read the currency, and an unopened wallet shows none
            currency: '',
            rate: '1',
            decimals: 2,
            // we never write rows to an unopened wallet, so nothing derives from this key
            idKey: new Uint8Array(),
            created: held.grantedAt,
            opTime: held.opTime,
            deleted: false,
          },
          null,
          held,
          true,
        ),
      )
    return [...shown, ...unopened]
  })

  return {
    /**
     * Undefined until every source answered
     */
    items,
    /**
     * Latest entry of each verified peer, sorted by nickname
     */
    peers,
    /**
     * Latest entry of each verified peer, by user id
     */
    latest,
    /**
     * Ids of the wallets this device keeps fully downloaded
     */
    keptOffline,
    /**
     * The live queries behind the items, for `useFirstSync`
     */
    queries: { wallets, grants, knownUsers },
  }
}
