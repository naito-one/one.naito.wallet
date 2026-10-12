import { CURRENCIES } from '~/lib/accounts'

/**
 * The currencies a picker offers, each named in the user's language next to its code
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
