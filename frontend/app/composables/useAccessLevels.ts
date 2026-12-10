import type { AccessLevel } from '~/lib/crypto/grant'

/**
 * Get the access levels a known user can have on a wallet, with their translated label and icon
 */
export default function useAccessLevels() {
  const { t } = useI18n()

  const levels = computed(() => [
    {
      label: t('general.accessLevel.read'),
      value: 'read' as AccessLevel,
      icon: 'material-symbols:table-eye-outline-rounded',
    },
    {
      label: t('general.accessLevel.write'),
      value: 'write' as AccessLevel,
      icon: 'material-symbols:contract-edit-outline-rounded',
    },
  ])

  /**
   * Get the level of the given grant. Anything but write access counts as read access
   */
  function levelOf(grant: { accessLevel: string }) {
    return (
      levels.value.find((one) => one.value === grant.accessLevel) ??
      levels.value[0]!
    )
  }

  return { levels, levelOf }
}
