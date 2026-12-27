import {
  moneySign,
  moneyText,
  readAmount,
  subtractMoney,
  toMoney,
  type Money,
} from '~/lib/money'
import { insertRecord, type RecordInput } from '~/lib/records'
import type { LocalTx } from '~/sync/store'
import {
  movableAmount,
  type MovedPart,
  movedPartValue,
  unsigned,
} from './movedParts'
import type { FormState, RecordFormProps } from './state'
import type { FormAccounts } from './useAccounts'
import type { FormAmounts } from './useAmounts'
import type { FormDebtLink } from './useDebtLink'
import type { FormShares } from './useShares'

/**
 * The parts of the edited record the user moves to other categories. The form shows the amount left, and saving it stores each part as a record of its own
 */
export function useMovedParts(
  props: RecordFormProps,
  state: FormState,
  {
    accounts,
    amounts,
    debt,
    shares,
  }: {
    accounts: FormAccounts
    amounts: FormAmounts
    debt: FormDebtLink
    shares: FormShares
  },
) {
  const parts = ref<MovedPart[]>([])

  function reset() {
    parts.value = []
  }

  /**
   * Amount a part has to stay below. Null when no part can move, because the form holds no amount above zero or the shares take all of it
   */
  const movable = computed(() => {
    const typed = readAmount(state.amount || '')
    if (typed === null || moneySign(toMoney(typed)) <= 0 || !shares.shares) {
      return null
    }
    const amount = movableAmount(
      amounts.value,
      shares.shares.map((share) => share.value),
    )
    return moneySign(amount) > 0 ? amount : null
  })

  /**
   * Take `amount` out of the amount the form shows, and remember to store it under `categoryId`
   */
  function move(amount: Money, categoryId: string) {
    state.amount = moneyText(subtractMoney(unsigned(amounts.value), amount))
    // the rest keeps all the decimals of the record
    amounts.filled.amount = state.amount
    parts.value.push({ amount, categoryId })
  }

  /**
   * Store the moved parts as records without a link to the edited one
   *
   * @param fields What the form stores on the edited record
   */
  async function store(
    tx: LocalTx,
    record: { accountId: string; value: Money; payee: string | null },
    fields: Omit<RecordInput, 'categoryId' | 'value' | 'payee'>,
  ) {
    // a transfer can put the form's fields on the account at its other end
    const accountId = amounts.transfer ? record.accountId : fields.accountId
    for (const { amount, categoryId } of parts.value) {
      await insertRecord(tx, {
        ...fields,
        accountId,
        categoryId,
        value: movedPartValue(
          amount,
          state.kind,
          record.value,
          accounts.accountsById.get(accountId)?.decimals,
        ),
        // the payee of a debt is a person, who has nothing to do with the part
        payee: debt.onDebt ? record.payee : state.payee || null,
      })
    }
  }

  return reactive({ parts, reset, movable, move, store })
}
