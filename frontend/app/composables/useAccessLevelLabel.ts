import type { WalletGrant } from '~/db/schema'

/**
 * Label of the access level a grant carries, which its column holds as plain text
 */
export default function useAccessLevelLabel() {
  const { t } = useI18n()

  return function accessLevelLabel(grant: WalletGrant) {
    return grant.accessLevel === 'write'
      ? t('general.accessLevel.write')
      : t('general.accessLevel.read')
  }
}
