import { CURRENCIES } from '~/lib/accounts'

/**
 * Get the currencies a picker offers, with their name in the user's language
 */
export default function useCurrencyItems() {
  const { t } = useI18n()

  return computed(() =>
    CURRENCIES.map<{ value: string; label: string }>((currency) => ({
      value: currency,
      label: `${t(`general.currencies.${currency}`)} (${currency})`,
    })),
  )
}
