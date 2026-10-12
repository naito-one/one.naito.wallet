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
 * Every wallet this device knows of, with what the current user may do with it, and the peers they verified
 *
 * The caller's page has to declare the `wallets`, `wallet_grants_issued` and `wallet_grants_held` streams in its route meta, since the items read what those deliver
 *
 * @param placeholderName What to call a wallet we hold no key for, whose row we therefore can't open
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
      // a wallet created without an account has no grant at all, and we own that one too
      owner: !held || (held.grantedBy === userId.value && !held.deleted),
      canWrite: (held?.accessLevel ?? 'write') === 'write',
      ready: Boolean(session.value) && $sync.status.complete.domainKeys,
      stuck: $rotation.status.stuck.includes(wallet.id),
      rotatingHere: $rotation.status.rotating.includes(wallet.id),
      revoked: Boolean(held?.deleted),
      // the sync engine stored a rotation flag for this wallet (also happens when the current session is rotating), or the stream got locked because another session is rotating
      // both cases are checked, as the server flag could arrive after we tried modifying the wallet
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
    // the row of a wallet we hold no key for can't be opened, so it isn't stored and is shown under a placeholder name
    // only once the key streams caught up, since a grant arriving before its issuer's known-users entry holds no key meanwhile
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
            // the currency is sealed under the key we don't hold, and nothing the entry of an unopened wallet shows reads one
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
     * The peers the user verified, their latest entry each, sorted by nickname
     */
    peers,
    /**
     * The peers the user verified, their latest entry each, by user id
     */
    latest,
    /**
     * The ids of the wallets this device keeps fully downloaded
     */
    keptOffline,
    /**
     * The live queries behind the items, for the caller to pass to `useFirstSync`
     */
    queries: { wallets, grants, knownUsers },
  }
}
