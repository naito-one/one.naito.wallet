import type { PluralizationRule } from 'vue-i18n'

// plural rules per locale, following CLDR. vue-i18n's default only knows singular and plural
// a rule returns the index of the pipe separated branch to use, so a message has one branch per index its locale's rule returns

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
 * Russian plural forms: one, few, many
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
 * Arabic plural forms: zero, one, two, few, many, other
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
