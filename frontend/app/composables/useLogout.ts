import { logout, pendingChanges, revokedWallets } from '~/lib/session'
import { runAfterRedraw } from '~/utils'

const { $rotation } = useNuxtApp()
const localePath = useLocalePath()

const open = ref(false)
const busy = ref(false)
// read when the modal opens, since it counts rows rather than following them
const pending = ref(0)
const revoked = ref(0)
// the flag names this session, so nothing else can complete the rotation (docs/security-whitepaper.md, Section 8.3)
const rotating = computed(() => $rotation.status.rotating.length > 0)

export default function useLogout() {
  return {
    open,
    busy,
    pending,
    revoked,
    rotating,
    onLogout() {
      pending.value = pendingChanges()
      revoked.value = revokedWallets()
      open.value = true
    },

    async onConfirm() {
      if (busy.value) {
        return
      }
      busy.value = true
      await runAfterRedraw()
      try {
        await logout()
        await navigateTo(localePath('/login'))
        open.value = false
      } finally {
        busy.value = false
      }
    },
  }
}
