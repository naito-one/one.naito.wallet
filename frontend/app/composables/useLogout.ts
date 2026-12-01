import { logout, pendingChanges, revokedWallets } from '~/lib/session'
import { runAfterRedraw } from '~/utils'

const open = ref(false)
const busy = ref(false)
// counted when the modal opens, not live
const pending = ref(0)
const revoked = ref(0)
export default function useLogout() {
  const { $rotation } = useNuxtApp()
  const localePath = useLocalePath()
  // only this session can complete its rotation (docs/security-whitepaper.md, Section 8.3)
  const rotating = computed(() => $rotation.status.rotating.length > 0)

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
