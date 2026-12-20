import * as z from 'zod'
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import { moneySign, moneyText } from '~/lib/money'
import { coercedString } from '~/utils'
import { type FormState, NEW_DEBT, type RecordFormProps } from './state'
import type { FormAmounts } from './useAmounts'
import type { FormSchedule } from './useSchedule'

/**
 * The debt the entry is booked on, and the Settle tab bringing that debt back to zero
 */
export function useDebtLink(
  props: RecordFormProps,
  state: FormState,
  { amounts, schedule }: { amounts: FormAmounts; schedule: FormSchedule },
) {
  const { t } = useI18n()

  /**
   * Debt the entry is booked on. Sets its category and payee
   */
  const debtLink = computed(() =>
    amounts.transfer ? null : (state.debtId ?? null),
  )
  const onDebt = computed(() => debtLink.value !== null)
  const onNewDebt = computed(() => debtLink.value === NEW_DEBT)

  /**
   * Label of the payee field: payer or payee, depending on the direction of the money
   */
  const payeeLabel = computed(() => {
    const debt = props.debts.find((one) => one.id === debtLink.value)
    const sign = debt ? moneySign(debt.balance) : 0
    // on a debt, the person who owes me is the payer. a negative balance is money I lent
    // at a zero balance, the entry decides who will owe whom
    const payer = !onDebt.value
      ? state.kind === 'income'
      : sign !== 0
        ? sign < 0
        : state.kind === 'expense'
    return t(payer ? 'general.payer' : 'general.payee')
  })

  function chooseDebt(id: string | null) {
    state.debtId = id
    const debt = props.debts.find((one) => one.id === id)
    if (debt) {
      // the debt sets the payee. a description the user typed stays
      state.payee = debt.payee
      state.description ||= debt.description ?? ''
    }
  }

  /**
   * Whether the Settle tab is chosen. The kind and amount then follow the balance of the debt
   */
  const settlingDebt = ref(false)

  /**
   * Get the kind and amount of an entry that brings the balance of `debt` back to zero. Null when it is already zero
   */
  function settling(debt: DebtWithBalance) {
    const sign = moneySign(debt.balance)
    if (sign === 0) {
      return null
    }
    return {
      // a negative balance is money I lent. Settling it brings money in
      kind: sign < 0 ? ('income' as const) : ('expense' as const),
      amount: moneyText(debt.balance).replace(/^-/, ''),
    }
  }

  /**
   * Debt a new entry settles on the Settle tab. Null when the form doesn't offer it
   */
  const settleable = computed(() => {
    const debt = props.debts.find((one) => one.id === debtLink.value)
    return !props.record && !schedule.schedule && debt && settling(debt)
      ? debt
      : null
  })

  watchEffect(() => {
    if (!settlingDebt.value) {
      return
    }
    const amount = settleable.value ? settling(settleable.value) : null
    if (!amount) {
      settlingDebt.value = false
      return
    }
    state.kind = amount.kind
    state.amount = amount.amount
    amounts.filled.amount = amount.amount
  })

  const fields = computed(() => ({
    // transfers and debts set the category, so the field is hidden
    categoryId:
      amounts.transfer || onDebt.value
        ? z.string().nullable()
        : coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          ),
    payee: onNewDebt.value
      ? coercedString.pipe(
          z.string().nonempty({ error: t('validation.nonempty') }),
        )
      : coercedString,
  }))

  return reactive({
    debtLink,
    onDebt,
    onNewDebt,
    payeeLabel,
    chooseDebt,
    settlingDebt,
    settleable,
    fields,
  })
}

export type FormDebtLink = ReturnType<typeof useDebtLink>
