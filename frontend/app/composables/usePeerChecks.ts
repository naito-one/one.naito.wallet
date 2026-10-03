import type { Ref } from 'vue'
import type { KnownUser } from '~/db/schema'
import { checkPeer, PeerCheck } from '~/lib/session'

/**
 * Where each peer in `peers` stands against the keys the server publishes for them, by known-users entry id
 *
 * An entry is missing from the map while its check is on its way. A peer the server couldn't be asked about is checked again once the sync engine's streams are back in step with the server, which is the app's sign that the network is back. A failure the streams never saw, such as a single error answer, waits for the list of peers to change
 *
 * @param peers The peers to check, rechecked whenever the list changes
 */
export default function usePeerChecks(peers: Ref<KnownUser[]>) {
  const { $sync } = useNuxtApp()
  const checks = ref(new Map<string, PeerCheck>())

  // token guards against stale async writes when peers change mid-flight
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
    () => $sync.status.busy,
    (busy) => {
      // the engine also stops being busy when the session ends, which says nothing about the server
      if (busy || !$sync.status.syncing || $sync.status.sessionEnded) {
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
