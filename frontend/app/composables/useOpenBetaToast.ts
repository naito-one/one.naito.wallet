/**
 * Tell the user they are part of the open beta, after they sign up or log in. Shows nothing outside the open beta
 *
 * The returned function also thanks a user who got free months with an open beta seat, when given `freeMonths`
 */
export default function useOpenBetaToast() {
  const toast = useToast()
  const { t, localeProperties } = useI18n()

  return function welcome(
    openBetaEnd: string | null,
    freeMonths: number | null = null,
  ) {
    if (!openBetaEnd) {
      return
    }
    const date = new Date(openBetaEnd).toLocaleDateString(
      localeProperties.value.language,
    )
    toast.add({
      title:
        freeMonths === null
          ? t('general.openBetaToast.title')
          : t('general.openBetaToast.seatTitle'),
      description:
        freeMonths === null
          ? t('general.openBetaToast.description', { date })
          : t(
              'general.openBetaToast.seatDescription',
              { n: freeMonths, date },
              freeMonths,
            ),
      color: 'info',
      icon: 'i-material-symbols-feedback-outline-rounded',
      duration: 10000,
    })
  }
}
