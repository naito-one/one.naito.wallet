import { recordCategories, TRANSFERS } from '~/lib/categories'
import type { RecordFormProps } from './state'

/**
 * Accounts and categories the form picks from, by id
 */
export function useAccounts(props: RecordFormProps) {
  const categoriesById = computed(
    () => new Map(props.categories.map((category) => [category.id, category])),
  )
  const accountsById = computed(
    () => new Map(props.accounts.map((account) => [account.id, account])),
  )

  const otherAccounts = useOtherWalletAccounts(() => props.walletId)
  const otherById = computed(
    () => new Map(otherAccounts.value.map((account) => [account.id, account])),
  )

  /**
   * Get an account of either side of a transfer: one of the wallet's, or one of another wallet this device holds
   */
  function sideAccount(id: string) {
    return accountsById.value.get(id) ?? otherById.value.get(id)
  }

  const accountItems = computed(() =>
    props.accounts.map((account) => ({
      value: account.id,
      label: account.name,
    })),
  )

  /**
   * Categories the picker offers, without the transfers category
   */
  const chosenCategories = computed(() => recordCategories(props.categories))

  /**
   * Category of transfers
   */
  const transfersCategory = computed(
    () => props.categories.find((category) => category.key === TRANSFERS)?.id,
  )

  return reactive({
    categoriesById,
    accountsById,
    otherAccounts,
    otherById,
    sideAccount,
    accountItems,
    chosenCategories,
    transfersCategory,
  })
}

export type FormAccounts = ReturnType<typeof useAccounts>
