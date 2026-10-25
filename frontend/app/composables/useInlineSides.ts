/**
 * Get the physical sides where a line starts and ends in the current language
 *
 * Reka UI doesn't mirror a popover's `side` for right-to-left languages, so we pass it one of these
 */
export default function useInlineSides() {
  const { localeProperties } = useI18n()

  return computed(() =>
    localeProperties.value.dir === 'rtl'
      ? { start: 'right' as const, end: 'left' as const }
      : { start: 'left' as const, end: 'right' as const },
  )
}
