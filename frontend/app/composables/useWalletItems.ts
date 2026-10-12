import { not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  hasDomainKey,
  latestPeers,
  lockedSession,
  session,
  unverifiedIssuer,
} from '~/lib/session'
import type { WalletItem } from '~/lib/walletItem'

/**
 * Get every wallet this device knows, with the current user's permissions, and the peers they verified
 *
 * The page has to declare the `wallets`, `wallet_grants_issued` and `wallet_grants_held` streams in its route meta
 *
 * @param placeholderName Name of wallets we hold no key for
 */
export default function useWalletItems(placeholderName: string) {
  const { $sync, $rotation } = useNuxtApp()

  const userId = computed(() => (session.value ?? lockedSession.value)?.userId)

  const wallets = liveIncrementalQuery(
    db
      .select()
      .from(schema.wallets)
      .where(not(schema.wallets.deleted))
      .orderBy(schema.wallets.created),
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
    db.select().from(schema.walletRotations),
    schema.walletRotations.walletId,
  )
  const offline = liveIncrementalQuery(
    db.select().from(schema.offlineWallets),
    schema.offlineWallets.walletId,
  )

  const flagged = computed(
    () => new Set((rotationFlags.rows.value ?? []).map((row) => row.walletId)),
  )
  const keptOffline = computed(
    () => new Set((offline.rows.value ?? []).map((row) => row.walletId)),
  )
  const latest = computed(() => latestPeers(knownUsers.rows.value ?? []))
  const peers = computed(() =>
    [...latest.value.values()].sort((a, b) =>
      a.nickname.localeCompare(b.nickname),
    ),
  )

  const items = computed<WalletItem[]>(() => {
    const all = grants.rows.value ?? []
    const stored = wallets.rows.value ?? []
    const item = (
      wallet: schema.Wallet,
      held: schema.WalletGrant | undefined,
      unopened: boolean,
    ): WalletItem => ({
      wallet,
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
      ready: Boolean(session.value) && $sync.status.complete.domainKeys,
      stuck: $rotation.status.stuck.includes(wallet.id),
      rotatingHere: $rotation.status.rotating.includes(wallet.id),
      revoked: Boolean(held?.deleted),
      // the server flagged the wallet, or locked its stream because another session is rotating it
      // we check both, because the flag can arrive after a write was refused
      rotating:
        flagged.value.has(wallet.id) || $sync.status.locked.includes(wallet.id),
      unverified: Boolean(unverifiedIssuer(wallet.id)),
      hasKey: hasDomainKey(wallet.id),
    })
    const shown = stored.map((wallet) =>
      item(
        wallet,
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
            created: held.grantedAt,
            opTime: held.opTime,
            deleted: false,
          },
          held,
          true,
        ),
      )
    return [...shown, ...unopened]
  })

  return {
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
