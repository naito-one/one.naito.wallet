import { listApiKeys, type ApiKey } from '~/lib/apiKeys'
import { session } from '~/lib/session'

/**
 * Load the user's API keys once the session is unlocked and the device has a network, and again each time the network comes back
 */
export default function useApiKeys() {
  const { t } = useI18n()
  const { $sync } = useNuxtApp()
  const showError = useErrorToast()

  /**
   * The user's keys, null until loaded
   */
  const keys = ref<ApiKey[] | null>(null)
  /**
   * True if the last load failed
   */
  const failed = ref(false)

  async function load() {
    failed.value = false
    try {
      keys.value = await listApiKeys()
    } catch (e) {
      failed.value = true
      showError(t('general.apiKeysLoadFailed'), e)
    }
  }

  // opening the records needs the unlocked keys
  watch(
    () => Boolean(session.value) && $sync.status.online,
    (ready) => {
      if (ready) {
        void load()
      }
    },
    { immediate: true },
  )

  return { keys, failed, load }
}
