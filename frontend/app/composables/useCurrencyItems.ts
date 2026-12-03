import { CURRENCIES, isKnownCurrency } from '~/lib/currencies'

/**
 * Get the currencies a picker offers, with their name in the user's language, sorted by that name
 *
 * @param extra Currencies to offer on top of ours, such as the ones the wallet uses
 */
export default function useCurrencyItems(extra: MaybeRefOrGetter<string[]>) {
  const { locale } = useI18n()

  return computed(() => {
    const names = new Intl.DisplayNames(locale.value, { type: 'currency' })
    const currencies = new Set<string>([...CURRENCIES, ...toValue(extra)])
    return [...currencies]
      .map<{ value: string; label: string }>((currency) => {
        // the browser can't name a currency it doesn't know, and refuses a code that isn't 3 letters
        if (!isKnownCurrency(currency)) {
          return { value: currency, label: currency }
        }
        const name = names.of(currency)!
        // some languages, such as French, write currency names in lower case
        const capitalized =
          name.charAt(0).toLocaleUpperCase(locale.value) + name.slice(1)
        return { value: currency, label: `${capitalized} (${currency})` }
      })
      .sort((a, b) => a.label.localeCompare(b.label, locale.value))
  })
}
