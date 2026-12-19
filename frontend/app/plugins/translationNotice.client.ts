import { preferences, setPreferences } from '~/lib/preferences'

// we tell the user once per locale when no native speaker has proofread it yet
// logging out resets the preferences, so the notice shows again after that
export default defineNuxtPlugin((nuxtApp) => {
  // useI18n needs a component
  const { t, locale, locales } = nuxtApp.$i18n
  const toast = useToast()

  watch(
    locale,
    (code) => {
      const shown = preferences.value.translationNoticeShown
      if (
        locales.value.find((l) => l.code === code)?.reviewed ||
        shown.includes(code)
      ) {
        return
      }
      setPreferences({ translationNoticeShown: [...shown, code] })
      // a toast added under an existing id keeps its running timer, so a new locale gets a new toast and its full duration
      for (const l of shown) {
        toast.remove(`translation-notice-${l}`)
      }
      toast.add({
        id: `translation-notice-${code}`,
        title: t('general.translationNotice.title'),
        description: t('general.translationNotice.description'),
        color: 'info',
        icon: 'i-material-symbols-language',
        duration: 10000,
      })
    },
    { immediate: true },
  )
})
