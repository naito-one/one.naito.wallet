import type { PluralizationRule } from 'vue-i18n'

/**
 * Plural rules per locale, following CLDR. vue-i18n's default rule only ever picks between a singular and a plural, which most of these languages do not match.
 *
 * A rule returns the index of the branch to use, so a message carries exactly as many pipe separated branches as its locale's rule can return, in the same order.
 */

/**
 * One form for every count
 */
const noPlural: PluralizationRule = () => 0

/**
 * One form for 1, another for every other count, 0 included
 */
const oneSingular: PluralizationRule = (count) => (count === 1 ? 0 : 1)

/**
 * One form for 0 and 1, another above
 */
const zeroAndOneSingular: PluralizationRule = (count) => (count > 1 ? 1 : 0)

/**
 * one, few, many
 */
const russian: PluralizationRule = (count) => {
  const lastDigit = count % 10
  const lastTwoDigits = count % 100
  if (lastDigit === 1 && lastTwoDigits !== 11) return 0
  if (
    lastDigit >= 2 &&
    lastDigit <= 4 &&
    (lastTwoDigits < 12 || lastTwoDigits > 14)
  )
    return 1
  return 2
}

/**
 * zero, one, two, few, many, other
 */
const arabic: PluralizationRule = (count) => {
  if (count === 0) return 0
  if (count === 1) return 1
  if (count === 2) return 2
  const lastTwoDigits = count % 100
  if (lastTwoDigits >= 3 && lastTwoDigits <= 10) return 3
  if (lastTwoDigits >= 11) return 4
  return 5
}

export default defineI18nConfig(() => ({
  pluralRules: {
    en: oneSingular,
    de: oneSingular,
    fr: zeroAndOneSingular,
    es: oneSingular,
    zh: noPlural,
    hi: zeroAndOneSingular,
    ru: russian,
    ja: noPlural,
    ar: arabic,
  },
}))
