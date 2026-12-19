import { authenticatedClient } from '~/lib/session'

/**
 * Delete the account on the server, and tell the user when the payment method saved for its recurring payment could not be deleted, or its Google Play subscription could not be cancelled
 */
export default function useDeleteAccount() {
  const toast = useToast()
  const { t } = useI18n()

  return async function deleteAccount() {
    const { tokensDeleted, subscriptionsCancelled } =
      await authenticatedClient().users.deleteCurrent()
    const failures = [
      !tokensDeleted && 'paymentMethodNotDeleted',
      !subscriptionsCancelled && 'subscriptionNotCancelled',
    ].filter((key) => key !== false)
    for (const key of failures) {
      toast.add({
        title: t(`general.accountDeletion.${key}.title`),
        description: t(`general.accountDeletion.${key}.description`),
        color: 'warning',
        icon: 'material-symbols:warning-outline-rounded',
        // the user has to read it, so it stays until they close it
        duration: 0,
      })
    }
  }
}
