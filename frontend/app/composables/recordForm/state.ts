import { DateTime } from 'luxon'
import type { BudgetWithRules } from '~/lib/budgets'
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import type { AccountWithBalance } from '~/lib/accounts'
import type * as schema from '~/db/schema'
import type { PaymentReview } from '~/lib/payments'
import type { Recurrence } from '~/lib/recurrence'
import type { ShareRow } from '~/components/record/Shares.vue'

export interface RecordFormProps {
  walletId: string
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  /**
   * Debts the entry can be booked on
   */
  debts: DebtWithBalance[]
  /**
   * Record being edited, or null
   */
  record: schema.Record | null
  /**
   * Labels of the edited record
   */
  recordLabels: schema.Label[]
  /**
   * Planned payment being edited, or null
   */
  planned?: schema.Planned | null
  /**
   * Labels of the edited planned payment
   */
  plannedLabels?: schema.Label[]
  /**
   * Occurrence being validated into a record, with its planned payment. Prefills the form
   */
  occurrence?: { planned: schema.Planned; date: Date } | null
  /**
   * Whether a new entry is a transfer
   */
  createTransfer?: boolean
  /**
   * Whether a new entry creates a debt
   */
  newDebt?: boolean
  /**
   * Account a new entry is booked on, or null for the first one
   */
  accountId?: string | null
  /**
   * Debt a new entry is booked on
   */
  debtId?: string | null
  /**
   * Whether a new entry starts as a planned payment settling the debt of `debtId`, a month from now
   */
  planRepayment?: boolean
  /**
   * Whether a new entry on the debt of `debtId` starts on the Settle tab, with the amount bringing the debt back to zero
   */
  settle?: boolean
  /**
   * Start the form with an empty debt share in this direction. An "I owe" share gets the whole amount, for a payment someone made for the user
   */
  withShare?: 'owesMe' | 'iOwe'
  /**
   * Whether to confirm an entry dated in the past, because it becomes a record instead of a planned payment
   */
  warnIfPast?: boolean
  /**
   * Budget a new entry counts in. Prefills its kind, category, labels and amount
   */
  budget?: BudgetWithRules | null
  /**
   * Apple Pay payment to prefill a new entry with, as an expense
   */
  payment?: PaymentReview['input'] | null
}

export interface FormState {
  kind: 'income' | 'expense' | 'transfer'
  amount: string | null
  /**
   * Amount the receiving account gets, in a transfer between currencies
   */
  toAmount: string | null
  /**
   * `toAmount` for one unit of `amount`
   */
  rate: string | null
  accountId: string
  toAccountId: string
  categoryId: string | null
  recurring: boolean
  /**
   * Recurrence chosen in the recurrence picker. Null before the user chooses one, or while `keptRule` holds a rule the picker can't edit
   */
  recurrence: Recurrence | null
  /**
   * Stored rule the picker can't edit. We save it unchanged until the user replaces it
   */
  keptRule: string | null
  autoValidate: boolean
  payee: string
  description: string
  datetime: string
  labelIds: string[]
  debtId: string | null
  /**
   * Debt shares of the entry. Its amount is then the total, see `myPart`
   */
  shares: ShareRow[]
}

/**
 * Rule the form checks across fields, with the field that shows its error
 */
export interface Refinement {
  check: (fields: FormState) => boolean
  /**
   * Error message. A function computes it when the check fails
   */
  error: string | (() => string | undefined)
  path: string[]
}

/**
 * Account id standing for outside the wallet, in a transfer. Never stored
 *
 * A transfer with outside on one side is a single record or planned payment on the other account
 */
export const OUTSIDE = 'outside'

/**
 * Debt id standing for a debt not created yet
 */
export const NEW_DEBT = 'new'

/**
 * Style of the tooltip showing the validation error of a field that isn't a `UFormField`, such as a picker
 */
export const errorTooltipUi = {
  content: 'bg-error',
  text: 'text-inverted',
  arrow: 'fill-error',
}

/**
 * Format a moment for a `datetime-local` input, without zone or seconds
 */
export function localInput(moment: DateTime) {
  return moment
    .set({ second: 0, millisecond: 0 })
    .toISO({ includeOffset: false, suppressSeconds: true })!
}
