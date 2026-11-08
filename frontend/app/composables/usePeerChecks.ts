import type { Ref } from 'vue'
import type { KnownUser } from '~/db/schema'
import { checkPeer, PeerCheck } from '~/lib/session'

/**
 * Check each peer's keys against the ones the server publishes. Results are by known-users entry id
 *
 * An entry is missing while its check runs. An unreachable peer is checked again once the sync engine is neither busy nor offline
 *
 * @param peers Peers to check again whenever the list changes
 */
export default function usePeerChecks(peers: Ref<KnownUser[]>) {
  const { $sync } = useNuxtApp()
  const checks = ref(new Map<string, PeerCheck>())

  // ignores the results of checks started before the list changed
  let token = 0

  async function check(list: KnownUser[]) {
    const mine = token
    await Promise.all(
      list.map(async (peer) => {
        const result = await checkPeer(peer)
        if (mine === token) {
          checks.value.set(peer.id, result)
        }
      }),
    )
  }

  watch(
    peers,
    (list) => {
      token++
      checks.value.clear()
      void check(list)
    },
    { immediate: true },
  )

  watch(
    () => $sync.status.busy || $sync.status.offline,
    (waiting) => {
      // the engine also stops being busy when the server refuses the session, but that doesn't mean the server answers us
      if (waiting || !$sync.status.syncing || $sync.status.sessionEnded) {
        return
      }
      const unreachable = peers.value.filter(
        (peer) => checks.value.get(peer.id) === PeerCheck.UNREACHABLE,
      )
      if (unreachable.length > 0) {
        void check(unreachable)
      }
    },
  )

  return checks
}
