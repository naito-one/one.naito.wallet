import { authenticatedClient } from '~/lib/session'

/**
 * Delete the account on the server, and tell the user when the card of its recurring payment could not be deleted
 */
export default function useDeleteAccount() {
  const toast = useToast()
  const { t } = useI18n()

  return async function deleteAccount() {
    const { tokensDeleted } = await authenticatedClient().users.deleteCurrent()
    if (!tokensDeleted) {
      toast.add({
        title: t('general.accountDeletion.cardNotDeleted.title'),
        description: t('general.accountDeletion.cardNotDeleted.description'),
        color: 'warning',
        icon: 'material-symbols:warning-outline-rounded',
        // the user has to read it, so it stays until they close it
        duration: 0,
      })
    }
  }
}
