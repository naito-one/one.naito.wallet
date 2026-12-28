import { APIError } from '~/lib/client'
import { TranslatedError } from '~/lib/errors'
import { ERROR_KEYS, type ErrorKey } from '~/lib/shared'

/**
 * Show an error to the user and log it. An error whose title is already on screen replaces it. The returned function has a `clear()` that removes the toasts it showed
 */
export default function useErrorToast() {
  const toast = useToast()
  const { t } = useI18n()
  const shown: (string | number)[] = []

  function describe(e: unknown): string {
    const { i18n, params } =
      e instanceof TranslatedError
        ? e
        : e instanceof APIError
          ? { i18n: e.details?.i18n, params: {} }
          : { i18n: undefined, params: {} }
    // a key from a newer backend than this frontend falls back to `unknown`
    return ERROR_KEYS.includes(i18n as ErrorKey)
      ? t(`errors.${i18n}`, params)
      : t('errors.unknown')
  }

  function failed(title: string, e: unknown) {
    console.error(title, e)
    const { id } = toast.add({
      id: title,
      title,
      description: describe(e),
      color: 'error',
      icon: 'material-symbols:error-outline-rounded',
    })
    shown.push(id)
  }

  function clear() {
    shown.splice(0).forEach((id) => toast.remove(id))
  }

  return Object.assign(failed, { clear })
}
