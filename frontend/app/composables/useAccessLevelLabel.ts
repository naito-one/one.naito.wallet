import type { WalletGrant } from '~/db/schema'

/**
 * Get the translated label of a grant's access level
 */
export default function useAccessLevelLabel() {
  const { t } = useI18n()

  return function accessLevelLabel(grant: Pick<WalletGrant, 'accessLevel'>) {
    return grant.accessLevel === 'write'
      ? t('general.accessLevel.write')
      : t('general.accessLevel.read')
  }
}
