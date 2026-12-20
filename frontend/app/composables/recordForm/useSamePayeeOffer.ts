import { db } from '~/db/database'
import {
  moveSamePayee,
  renameSamePayee,
  samePayeeNames,
  samePayeeRecords,
  type SamePayeeSource,
} from '~/lib/records'
import type { FormState, RecordFormProps } from './state'
import type { FormAccounts } from './useAccounts'
import type { FormDebtLink } from './useDebtLink'

/**
 * Offers to carry the payee and category the user gave an entry over to the other entries of that payee
 */
export function useSamePayeeOffer(
  props: RecordFormProps,
  state: FormState,
  { accounts, debt }: { accounts: FormAccounts; debt: FormDebtLink },
) {
  const { t } = useI18n()
  const failed = useErrorToast()
  const toast = useToast()

  /**
   * Offer to rename the payee on the other records, planned payments and debts that carry its old spelling. Once the user answered, offer the category of `source` to the other records of the payee
   *
   * A debt sets the payee of its entries, so we make no rename offer when `source` is on a debt before or after the edit
   *
   * @param before `source` before the edit
   */
  async function offer(
    source: SamePayeeSource,
    before: {
      payee: string | null
      debtId: string | null
      categoryId: string | null
    },
  ) {
    const offerCategory = () => offerCategoryMove(source, before.categoryId)
    const oldPayee = before.payee
    const newPayee = state.payee || null
    if (
      !oldPayee ||
      !newPayee ||
      oldPayee === newPayee ||
      before.debtId ||
      debt.onDebt
    ) {
      return offerCategory()
    }
    const { ids, plannedIds, debtIds } = await samePayeeNames(
      db,
      props.walletId,
      source,
      oldPayee,
      newPayee,
    )
    const count = ids.length + plannedIds.length + debtIds.length
    if (count === 0) {
      return offerCategory()
    }
    toast.add({
      title: t(
        'general.renameSamePayee',
        { from: oldPayee, to: newPayee, count },
        count,
      ),
      color: 'info',
      icon: 'material-symbols:info-outline-rounded',
      close: false,
      // the category offer waits for the answer
      duration: 0,
      actions: [
        {
          label: t('general.acceptSamePayee'),
          size: 'md',
          onClick: async () => {
            try {
              await db.transaction((tx) =>
                renameSamePayee(tx, props.walletId, source, oldPayee, newPayee),
              )
            } catch (e) {
              failed(t('components.recordFormModal.failed'), e)
            }
            await offerCategory()
          },
        },
        {
          label: t('general.declineSamePayee'),
          size: 'md',
          color: 'neutral',
          variant: 'outline',
          onClick: offerCategory,
        },
      ],
    })
  }

  /**
   * Offer to move the other records and planned payments of the payee of `source` to the category the edit gave it
   *
   * @param before Category of `source` before the edit
   */
  async function offerCategoryMove(
    source: SamePayeeSource,
    before: string | null,
  ) {
    const { stored, ids, plannedIds } = await samePayeeRecords(
      db,
      props.walletId,
      source,
    )
    if (
      !stored ||
      stored.categoryId === before ||
      ids.length + plannedIds.length === 0
    ) {
      return
    }
    const categoryId = stored.categoryId!
    const names = {
      payee: stored.payee ?? stored.description,
      category: accounts.categoriesById.get(categoryId)?.name,
    }
    const records = t('general.otherRecords', ids.length)
    const planned = t('general.plannedPayments', plannedIds.length)
    toast.add({
      title:
        plannedIds.length === 0
          ? t('general.samePayee', { ...names, count: ids.length }, ids.length)
          : t('general.samePayeeAlso', {
              ...names,
              what:
                ids.length === 0
                  ? planned
                  : t('general.recordsAndPlanned', { records, planned }),
            }),
      color: 'info',
      icon: 'material-symbols:info-outline-rounded',
      close: false,
      actions: [
        {
          label: t('general.acceptSamePayee'),
          size: 'md',
          onClick: () =>
            db
              .transaction((tx) =>
                moveSamePayee(tx, props.walletId, source, categoryId),
              )
              .catch((e) => failed(t('components.recordFormModal.failed'), e)),
        },
        {
          label: t('general.declineSamePayee'),
          size: 'md',
          color: 'neutral',
          variant: 'outline',
        },
      ],
    })
  }

  return offer
}
