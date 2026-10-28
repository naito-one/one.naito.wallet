import * as z from 'zod'
import { coercedString } from '~/utils'

/**
 * Minimum password length. Password managers generate longer passwords by default
 */
const PASSWORD_MIN_LENGTH = 16

/**
 * Validation for a password field. Non-prod builds only require a non-empty password, so test accounts can use short ones
 */
export default function usePasswordSchema() {
  const { t } = useI18n()
  const isDev = useIsDev()

  return computed(() =>
    coercedString.pipe(
      isDev
        ? z.string().nonempty({ error: t('validation.nonempty') })
        : z.string().min(PASSWORD_MIN_LENGTH, {
            error: t('validation.passwordLength', {
              min: PASSWORD_MIN_LENGTH,
            }),
          }),
    ),
  )
}
