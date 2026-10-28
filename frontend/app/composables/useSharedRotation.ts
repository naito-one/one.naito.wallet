import type { Ref } from 'vue'
import type * as schema from '~/db/schema'
import type { WalletItem } from '~/lib/walletItem'

/**
 * Wallet the user owns and rotates, with every grant they issued on it and the latest known-users entry of each grantee
 */
export interface SharedWallet {
  item: WalletItem
  issued: { grant: schema.WalletGrant; peer: schema.KnownUser }[]
}

/**
 * Take the wallets the user shared with `peer`, let the user confirm who keeps access to each, and rotate them (docs/security-whitepaper.md, Section 8.3)
 *
 * We take the wallets once they are synced, and only once per peer, so the checkboxes survive a reconnection
 */
export default function useSharedRotation(options: {
  peer: Ref<schema.KnownUser | null>
  /**
   * The user's wallets, undefined until loaded, and whether they are still syncing
   */
  items: () => WalletItem[] | undefined
  loading: () => boolean
  /**
   * The user's known users
   */
  peers: () => schema.KnownUser[]
  /**
   * Returns true if the grant to the peer means we rotate its wallet
   */
  rotates: (grant: schema.WalletGrant, peer: schema.KnownUser) => boolean
  /**
   * Returns true if a grant on a rotated wallet starts checked
   */
  kept: (grant: schema.WalletGrant, peer: schema.KnownUser) => boolean
}) {
  const { $rotation } = useNuxtApp()

  /**
   * Every wallet as it was when we took the lists, or null before
   */
  const taken = ref<WalletItem[] | null>(null)
  /**
   * Wallets we rotate, frozen with `taken`, so we act on what the user saw
   */
  const shared = ref<SharedWallet[]>([])
  /**
   * Whether each grant on a shared wallet is kept through the rotation, by grant id
   */
  const keep = reactive<Record<string, boolean>>({})
  /**
   * Wallets already rotated, so a retry continues where it failed
   */
  const rotated = ref<string[]>([])

  const sharedPeers = computed(() => [
    ...new Map(
      shared.value.flatMap(({ issued }) =>
        issued.map(({ peer }) => [peer.id, peer] as const),
      ),
    ).values(),
  ])
  const checks = usePeerChecks(sharedPeers)

  function take() {
    const peer = options.peer.value
    const items = options.items()
    if (taken.value || !peer || !items || options.loading()) {
      return
    }
    taken.value = items
    shared.value = items
      .filter(
        (item) =>
          item.owner &&
          item.issued.some((grant) => options.rotates(grant, peer)),
      )
      .map((item) => ({
        item,
        // drop grants of previously forgotten users, because we can't verify their keys anymore
        issued: item.issued.flatMap((grant) => {
          const holder = options
            .peers()
            .find((known) => known.userId === grant.userId)
          return holder ? [{ grant, peer: holder }] : []
        }),
      }))
    for (const { issued } of shared.value) {
      for (const { grant } of issued) {
        keep[grant.id] = options.kept(grant, peer)
      }
    }
  }

  watch(options.peer, () => {
    for (const key of Object.keys(keep)) {
      delete keep[key]
    }
    rotated.value = []
    shared.value = []
    taken.value = null
    take()
  })
  // a modal opened while syncing takes the lists once the sync caught up
  watch(() => Boolean(options.items()) && !options.loading(), take)

  /**
   * Rotate each shared wallet for the grants the user checked, skipping the wallets already rotated
   *
   * @param progress Called before each wallet's rotation, with its place in the list
   */
  async function rotate(progress: (item: WalletItem, index: number) => void) {
    for (const [i, { item, issued }] of shared.value.entries()) {
      const walletId = item.wallet.id
      if (rotated.value.includes(walletId)) {
        continue
      }
      progress(item, i)
      // the users and access levels the user saw, even if the grants changed since
      const kept = issued
        .filter(({ grant }) => keep[grant.id])
        .map(({ grant: { id, userId, accessLevel } }) => ({
          id,
          userId,
          accessLevel,
        }))
      await $rotation.rotate(walletId, kept)
      rotated.value.push(walletId)
    }
  }

  return { taken, shared, keep, checks, rotate }
}
