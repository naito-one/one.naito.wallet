// when the app loads or switches to a locale no native speaker has proofread, we tell the user in that language
export default defineNuxtPlugin((nuxtApp) => {
  // useI18n needs a component
  const { t, locale, locales } = nuxtApp.$i18n
  const toast = useToast()

  watch(
    locale,
    (code) => {
      if (locales.value.find((l) => l.code === code)?.reviewed) {
        return
      }
      toast.add({
        id: 'translation-notice',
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
