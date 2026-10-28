import { preferences } from '~/lib/preferences'

/**
 * Returns the BCP 47 tag used to format numbers. This is the user's choice, or the interface language by default
 */
export default function useNumberLocale() {
  const { localeProperties } = useI18n()
  return computed(() =>
    preferences.value.numberLocale === 'default'
      ? localeProperties.value.language!
      : preferences.value.numberLocale,
  )
}
