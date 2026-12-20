<script setup lang="ts">
import type { BudgetWithRules } from '~/lib/budgets'
import {
  isDebtClosed,
  type DebtWithBalance,
} from '~/composables/useWalletDebts'
import { DateTime } from 'luxon'
import * as z from 'zod'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { statusBarBackground } from '~/lib/systemBars'
import {
  isTransfer,
  recordCategories,
  recordCategory,
  TRANSFERS,
} from '~/lib/categories'
import { db } from '~/db/database'
import {
  type DebtRecordInput,
  insertDebtWithRecord,
  insertRecordOnDebt,
  insertDebt,
  linkDebt,
  myPart,
  shareTotal,
  sharesError,
} from '~/lib/debts'
import { insertLabels, type NewLabel } from '~/lib/labels'
import {
  isZeroMoney,
  type Money,
  moneyText,
  moneySign,
  moneyToNumber,
  negateMoney,
  plainDecimal,
  readDecimal,
  toMoney,
} from '~/lib/money'
import {
  editTransfer,
  rateBetween,
  rateInMain,
  rateText,
  type TransferField,
} from '~/lib/rates'
import {
  deletePlanned,
  insertPlanned,
  loadPlannedShares,
  type PlannedInput,
  plannedZone,
  StartDateError,
  updatePlannedSchedule,
  validateOccurrence,
  writePlanned,
  writeRecordAndMakeRecurring,
} from '~/lib/planned'
import {
  deleteRecord,
  insertRecord,
  insertTransfer,
  loadRecordPair,
  loadRecordShares,
  matchPeer,
  peerMismatch,
  recordPeer,
  removeRecord,
  type RecordShare,
  moveSamePayee,
  renameSamePayee,
  samePayeeNames,
  samePayeeRecords,
  type SamePayeeSource,
  writeRecord,
} from '~/lib/records'
import {
  deviceZone,
  normaliseRule,
  occurrenceId,
  parseRecurrence,
  type Recurrence,
  recurrenceRule,
} from '~/lib/recurrence'
import {
  adjustBackgroundColor,
  coercedString,
  isPositive,
  getControlColors,
  noOpenAutoFocus,
  nameColor,
  runAfterRedraw,
  toSRGB,
  useBlackText,
} from '~/utils'
import type { LocalTx } from '~/sync/store'
import { and, eq, not } from 'drizzle-orm'
import { closeTip, triggerTip } from '~/lib/tips'
import type { PaymentReview } from '~/lib/payments'
import type { NewShareDebt, ShareRow } from './Shares.vue'

const props = defineProps<{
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
}>()

const emit = defineEmits<{
  /**
   * The user deleted the record or planned payment, and the modal closed
   */
  deleted: []
  /**
   * The entry was stored, and the modal closed
   */
  saved: []
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()
const { $sync } = useNuxtApp()
const suggestPayments = usePaymentsTip()

/**
 * Account id standing for outside the wallet, in a transfer. Never stored
 *
 * A transfer with outside on one side is a single record or planned payment on the other account
 */
const OUTSIDE = 'outside'

/**
 * Debt id standing for a debt not created yet
 */
const NEW_DEBT = 'new'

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

/**
 * Other side, in another wallet, of the edited record when it was loaded. Null when there is none, or none this device holds
 */
const peer = ref<schema.Record | null>(null)

/**
 * True when the edited record links to a record in another wallet that this device may not hold yet. Saving the record then keeps the link
 */
const peerUnknown = ref(false)

/**
 * Stops waiting for the other wallet of the edited record when the form closes
 */
let peerLoading = new AbortController()

/**
 * Planned payment being edited, or the one of the occurrence
 */
const schedule = computed(
  () => props.planned ?? props.occurrence?.planned ?? null,
)

/**
 * Whether the form validates an occurrence into a record
 */
const validating = computed(() => Boolean(props.occurrence))

const editingPlanned = computed(() => Boolean(props.planned))

interface FormState {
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

const state = reactive<FormState>(blank())

/**
 * Debts the user created in a share's person picker
 */
const newShareDebts = ref<NewShareDebt[]>([])

/**
 * Amounts of the edited record as we filled them in. An amount the user leaves as it is keeps all its decimals
 */
const filled = ref<{ amount: string | null; toAmount: string | null }>({
  amount: null,
  toAmount: null,
})

const transfer = computed(() => state.kind === 'transfer')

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

/**
 * Fields of a transfer between currencies, from the one the user changed longest ago to the latest. See `editTransfer`
 */
const edited = ref<TransferField[]>([])

/**
 * Whether the form writes a transfer between accounts of different currencies. Such a transfer stores an amount on each side
 *
 * A planned payment stores one amount. Its occurrences get the other amount from the rates when they are validated
 */
const exchanging = computed(() => {
  const from = sideAccount(state.accountId)
  const to = sideAccount(state.toAccountId)
  return (
    transfer.value &&
    Boolean(from && to) &&
    from!.currency !== to!.currency &&
    !editingPlanned.value &&
    (Boolean(props.record) || !planning.value)
  )
})

/**
 * The amount field that shows the other side of a transfer to another wallet, or null. The user can only change that amount in the other wallet, so the field and the rate are read-only
 */
const lockedAmount = computed<'amount' | 'toAmount' | null>(() => {
  const held = peer.value?.accountId
  if (!held || !exchanging.value) {
    return null
  }
  if (state.toAccountId === held) {
    return 'toAmount'
  }
  return state.accountId === held ? 'amount' : null
})

/**
 * The amount field the user last clicked, until it loses focus. The tooltip shows when that field is `lockedAmount`
 */
const clickedAmount = ref<'amount' | 'toAmount' | null>(null)

/**
 * Tooltip of `lockedAmount`, with the wallet where the user can change that amount
 */
const lockedHintText = computed(() =>
  t('components.recordFormModal.peerAmount', {
    wallet: otherById.value.get(peer.value?.accountId ?? '')?.walletName,
  }),
)

const main = useMainCurrency()

/**
 * Get the rate this wallet holds for `currency`: its main currency's, or one of its accounts'. Null if it holds none
 *
 * An account of another wallet has a rate relative to that wallet's own unit, so a transfer converts with the rates of this wallet only
 */
function walletRate(currency: string): string | null {
  if (!main.value) {
    return null
  }
  const account = props.accounts.find((one) => one.currency === currency)
  if (main.value.currency === currency || !account) {
    return main.value.currency === currency ? main.value.rate : null
  }
  return rateInMain(account, main.value)
}

/**
 * Get the stored rate between the two accounts of the transfer, rounded to 2 decimals. The form starts from it
 */
function storedRate(): number | null {
  const from = sideAccount(state.accountId)
  const to = sideAccount(state.toAccountId)
  if (!from || !to || !main.value) {
    return null
  }
  const fromRate = walletRate(from.currency)
  const toRate = walletRate(to.currency)
  return fromRate === null || toRate === null
    ? null
    : rateBetween(fromRate, toRate)
}

/**
 * Read a number field the user typed in. Null if it's empty or not a number
 */
function typedNumber(value: string | null): number | null {
  const text = readDecimal(value ?? '')
  return text === null ? null : Number(text)
}

/**
 * Apply what the user typed in one field of a transfer between currencies, and compute the field that follows
 *
 * The field the user typed in keeps its text, so typing `12.` isn't rewritten to `12`
 */
function editExchange(field: TransferField, value: string | null) {
  const next = editTransfer(
    {
      amount: typedNumber(state.amount),
      toAmount: typedNumber(state.toAmount),
      rate: typedNumber(state.rate),
      edited: edited.value,
    },
    field,
    typedNumber(value),
    {
      amount: sideAccount(state.accountId)?.decimals ?? 2,
      toAmount: sideAccount(state.toAccountId)?.decimals ?? 2,
    },
  )
  edited.value = next.edited
  // an amount we didn't recompute keeps its text, so a filled amount keeps all its decimals
  for (const key of ['amount', 'toAmount'] as const) {
    const computed = next[key]
    if (key !== field && computed !== typedNumber(state[key])) {
      state[key] = computed === null ? null : plainDecimal(computed)
    }
  }
  // round a rate we computed, so the field shows no float noise
  if (field !== 'rate') {
    state.rate = next.rate === null ? null : rateText(next.rate)
  }
}

/**
 * Start a transfer between currencies again from the stored rate, after the user picked an account or the form opened
 */
function resetExchange() {
  // the stored rate and the amount the form holds give the received amount
  edited.value = ['toAmount', 'amount', 'rate']
  const rate = storedRate()
  state.rate = rate === null ? null : rateText(rate)
  editExchange('rate', state.rate)
  // the amount is the user's, the rate only a default, so editing the received amount changes the rate
  edited.value = ['toAmount', 'rate', 'amount']
  // the stored amount of the other side counts as the latest edit, so we never compute it
  const locked = lockedAmount.value
  if (locked) {
    state[locked] = moneyText(peer.value!.value).replace(/^-/, '')
    editExchange(locked, state[locked])
  }
}

/**
 * Debt the entry is booked on. Sets its category and payee
 */
const debtLink = computed(() =>
  transfer.value ? null : (state.debtId ?? null),
)
const onDebt = computed(() => debtLink.value !== null)
const onNewDebt = computed(() => debtLink.value === NEW_DEBT)

/**
 * Whether the entry is a planned payment. A future date makes it one, even without recurrence
 */
const planning = computed(() => {
  if (editingPlanned.value) {
    return true
  }
  if (validating.value) {
    return false
  }
  return state.recurring || future.value
})

const future = computed(() => {
  if (!state.datetime) {
    return false
  }
  return DateTime.fromISO(state.datetime).toJSDate() > new Date()
})

const accountItems = computed(() =>
  props.accounts.map((account) => ({
    value: account.id,
    label: account.name,
  })),
)

/**
 * Accounts a transfer can use, plus outside the wallet
 *
 * Records can also use the accounts of other wallets the user can write to, grouped by wallet. The current account of the other side is always listed, so the picker can show it. Planned payments can't use other wallets
 */
const transferItems = computed(() => [
  ...accountItems.value,
  { value: OUTSIDE, label: t('general.outside'), group: '' },
  ...(editingPlanned.value || validating.value
    ? []
    : otherAccounts.value
        .filter(
          (account) => account.canWrite || account.id === peer.value?.accountId,
        )
        .map((account) => ({
          value: account.id,
          label: account.name,
          group: account.walletName,
        }))),
])
/**
 * Kinds the tabs offer. A transfer can't be on a debt or shared with one
 */
const kindItems = computed(() => [
  { value: 'income', label: t('components.recordFormModal.kinds.income') },
  { value: 'expense', label: t('components.recordFormModal.kinds.expense') },
  ...(onDebt.value || state.shares.length > 0
    ? []
    : [
        {
          value: 'transfer',
          label: t('components.recordFormModal.kinds.transfer'),
        },
      ]),
  ...(settleable.value
    ? [{ value: 'settle', label: t('components.recordFormModal.kinds.settle') }]
    : []),
])

/**
 * Whether the Settle tab is chosen. The kind and amount then follow the balance of the debt
 */
const settlingDebt = ref(false)

/**
 * Chosen tab of the kind tabs
 */
const kindTab = computed({
  get: () => (settlingDebt.value ? 'settle' : state.kind),
  set: (value: string) => {
    settlingDebt.value = value === 'settle'
    if (value !== 'settle') {
      state.kind = value as FormState['kind']
    }
  },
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
  filled.value.amount = amount.amount
})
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

const formSchema = computed(() =>
  z
    .object({
      accountId: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      toAccountId: transfer.value
        ? coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          )
        : coercedString,
      // transfers and debts set the category, so the field is hidden
      categoryId:
        transfer.value || onDebt.value
          ? z.string().nullable()
          : coercedString.pipe(
              z.string().nonempty({ error: t('validation.nonempty') }),
            ),
      // blank is zero
      amount: coercedString.pipe(
        z.string().refine((text) => text === '' || readDecimal(text) !== null, {
          error: t('validation.number'),
        }),
      ),
      toAmount: exchanging.value
        ? coercedString.pipe(
            z.string().refine((text) => readDecimal(text) !== null, {
              error: t('validation.number'),
            }),
          )
        : z.unknown(),
      rate: exchanging.value
        ? coercedString.pipe(
            z.string().refine(isPositive, { error: t('validation.positive') }),
          )
        : z.unknown(),
      payee: onNewDebt.value
        ? coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          )
        : coercedString,
      description: coercedString,
      // empty keeps the start date of an edited planned payment. A record can't be in the future, only a new entry becomes a planned payment
      datetime: editingPlanned.value
        ? coercedString
        : coercedString.pipe(
            z
              .string()
              .nonempty({ error: t('validation.nonempty') })
              .refine(() => !recordOnly.value || !future.value, {
                error: t('validation.notFuture'),
              }),
          ),
      labelIds: z.array(z.string()),
      autoValidate: z.boolean(),
      recurring: z.boolean(),
      kind: z.enum(['income', 'expense', 'transfer']),
      debtId: z.string().nullable(),
    })
    // moving the start date after choosing the recurrence can put it past the last payment
    .refine(
      () =>
        !choosingRecurrence.value ||
        state.recurrence?.ending !== 'until' ||
        state.recurrence.until! >=
          DateTime.fromJSDate(startDate.value, {
            zone: zone.value,
          }).toISODate()!,
      {
        error: t('components.recordRecurrenceModal.untilBeforeStart'),
        path: ['recurrence'],
      },
    )
    // refuse the same account on both sides, outside included
    .refine(
      (fields) => !transfer.value || fields.accountId !== fields.toAccountId,
      {
        error: t('components.recordFormModal.sameSide'),
        path: ['toAccountId'],
      },
    )
    // the entry is stored in this wallet, so one side has to be in it
    .refine(
      (fields) =>
        !transfer.value ||
        accountsById.value.has(fields.accountId) ||
        accountsById.value.has(fields.toAccountId),
      {
        error: t('components.recordFormModal.noWalletSide'),
        path: ['toAccountId'],
      },
    )
    // a new other side next to one we don't hold yet would count the transfer twice there
    .refine(
      (fields) =>
        !transfer.value ||
        !peerUnknown.value ||
        ![fields.accountId, fields.toAccountId].some(
          (id) =>
            otherById.value.get(id)?.walletId === props.record?.peerWalletId,
        ),
      {
        error: t('components.recordFormModal.peerNotLoaded'),
        path: ['toAccountId'],
      },
    )
    .refine(
      (fields) =>
        !transfer.value ||
        !planning.value ||
        ![fields.accountId, fields.toAccountId].some((id) =>
          otherById.value.has(id),
        ),
      {
        error: t('components.recordFormModal.plannedOtherWallet'),
        path: ['toAccountId'],
      },
    )
    .superRefine((_, context) => {
      const error = sharesProblem()
      if (error) {
        context.addIssue({ code: 'custom', message: error, path: ['shares'] })
      }
    }),
)

/**
 * Debt shares to store with the entry. An entry on a debt or a transfer has none
 */
const shareRows = computed(() =>
  transfer.value || onDebt.value ? [] : state.shares,
)

/**
 * Signed amounts of the shares, negative when the person owes me. Null while a row has no person or no amount
 */
const shares = computed((): RecordShare[] | null => {
  const decimals = accountsById.value.get(state.accountId)?.decimals
  const read: RecordShare[] = []
  for (const row of shareRows.value) {
    const text = row.amount ? readDecimal(row.amount) : null
    if (!row.debtId || text === null || !isPositive(text)) {
      return null
    }
    const amount = toMoney(text, decimals)
    read.push({
      debtId: row.debtId,
      value: row.owesMe ? negateMoney(amount) : amount,
    })
  }
  return read
})

/**
 * Whether the user tried to save since the form opened. Missing shares fields are only pointed out from then on
 */
const triedSaving = ref(false)

/**
 * Message shown beside the shares. A missing person or amount waits for a save attempt, so a row being filled in isn't flagged
 */
const sharesMessage = computed(() => {
  if (shareRows.value.length === 0) {
    return undefined
  }
  if (shares.value === null && !triedSaving.value) {
    return undefined
  }
  return sharesProblem() ?? undefined
})

/**
 * Message of what is wrong with the shares, or null when they can be stored
 */
function sharesProblem() {
  if (shares.value === null) {
    return t('components.recordShares.incomplete')
  }
  const debtIds = shares.value.map((share) => share.debtId)
  if (new Set(debtIds).size < debtIds.length) {
    return t('components.recordShares.twice')
  }
  if (shares.value.length === 0) {
    return null
  }
  const error = sharesError(
    value.value,
    shares.value.map((share) => share.value),
  )
  return error ? t(`components.recordShares.${error}`) : null
}

/**
 * My part of the entry, the amount stored on it once the shares are taken out. Null while an amount can't be read
 */
const part = computed(() => {
  if (shares.value === null || readDecimal(state.amount || '0') === null) {
    return null
  }
  return myPart(
    value.value,
    shares.value.map((share) => share.value),
  )
})

/**
 * Format a moment for a `datetime-local` input, without zone or seconds
 */
function localInput(moment: DateTime) {
  return moment
    .set({ second: 0, millisecond: 0 })
    .toISO({ includeOffset: false, suppressSeconds: true })!
}

function blank(): FormState {
  const debt = props.debts.find((one) => one.id === props.debtId)
  const accountId = props.accountId ?? props.accounts[0]?.id ?? ''
  return {
    kind: props.createTransfer ? 'transfer' : 'expense',
    amount: null,
    toAmount: null,
    rate: null,
    accountId,
    toAccountId:
      props.accounts.find((account) => account.id !== accountId)?.id ?? OUTSIDE,
    categoryId: null,
    recurring: false,
    recurrence: null,
    keptRule: null,
    autoValidate: false,
    payee: debt?.payee ?? '',
    description: debt?.description ?? '',
    datetime: localInput(
      props.planRepayment ? DateTime.now().plus({ months: 1 }) : DateTime.now(),
    ),
    labelIds: [],
    debtId: props.newDebt ? NEW_DEBT : (props.debtId ?? null),
    shares: props.withShare ? [emptyShare()] : [],
  }
}

function emptyShare(): ShareRow {
  return {
    key: crypto.randomUUID(),
    debtId: null,
    amount: '',
    owesMe: props.withShare !== 'iOwe',
  }
}

/**
 * Give the whole amount to the only share, if it is an "I owe" share without an amount. We only fill an empty share, so we never overwrite what the user typed
 */
function fillOwedShare() {
  const [row, ...others] = state.shares
  if (
    row &&
    others.length === 0 &&
    !row.owesMe &&
    !row.amount &&
    state.amount
  ) {
    row.amount = state.amount
  }
}

function onAmountBlur() {
  clickedAmount.value = null
  fillOwedShare()
}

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
  return !props.record && !schedule.value && debt && settling(debt)
    ? debt
    : null
})

/**
 * Fill the form from a planned payment, an occurrence or a record
 *
 * A transfer's direction is in its account fields, so incoming money from outside the wallet has `OUTSIDE` as source
 */
function fill(source: {
  accountId: string
  toAccountId: string | null
  categoryId: string
  debtId: string | null
  value: string
  payee: string | null
  description: string | null
  labels: schema.Label[]
}) {
  const amount = moneyToNumber(source.value)
  const isTransferSource = isTransfer(
    categoriesById.value.get(source.categoryId),
    source.toAccountId,
  )

  if (isTransferSource) {
    state.kind = 'transfer'
    // positive without a receiving account means the money came from outside
    if (!source.toAccountId && amount > 0) {
      state.accountId = OUTSIDE
      state.toAccountId = source.accountId
    } else {
      state.accountId = source.accountId
      state.toAccountId = source.toAccountId ?? OUTSIDE
    }
  } else {
    state.kind = amount < 0 ? 'expense' : 'income'
    state.accountId = source.accountId
  }

  state.amount = moneyText(source.value).replace(/^-/, '')
  filled.value = { amount: state.amount, toAmount: null }
  // the picker doesn't offer the transfers category, so a transfer switched to income or expense starts without one
  state.categoryId =
    source.categoryId === transfersCategory.value ? null : source.categoryId
  state.payee = source.payee ?? ''
  state.description = source.description ?? ''
  state.labelIds = source.labels.map((label) => label.id)
  state.debtId = source.debtId
}

/**
 * Fill a new entry with what a budget counts
 */
function fillBudget(budget: BudgetWithRules) {
  state.kind = budget.income ? 'income' : 'expense'
  state.categoryId = budget.categoryId
  state.labelIds = [...budget.labelIds]
  if (budget.recordValue) {
    state.amount = moneyText(budget.recordValue)
    filled.value = { amount: state.amount, toAmount: null }
  }
}

/**
 * Fill a new entry with an Apple Pay payment
 */
function fillPayment(payment: PaymentReview['input']) {
  state.kind = 'expense'
  state.accountId = payment.accountId
  state.categoryId = payment.categoryId
  state.payee = payment.payee ?? ''
  state.datetime = localInput(DateTime.fromJSDate(payment.datetime))
  if (payment.value) {
    state.amount = moneyText(payment.value).replace(/^-/, '')
    filled.value = { amount: state.amount, toAmount: null }
  }
}

/**
 * Show the stored shares of the entry, with the total in the amount field
 *
 * @param part My part, the stored value of the entry
 */
function fillShares(part: Money, shares: RecordShare[]) {
  if (shares.length === 0) {
    state.shares = props.withShare ? [emptyShare()] : []
    fillOwedShare()
    return
  }
  state.shares = shares.map((share) => ({
    key: crypto.randomUUID(),
    debtId: share.debtId,
    amount: moneyText(share.value).replace(/^-/, ''),
    owesMe: moneySign(share.value) < 0,
  }))
  state.amount = moneyText(
    shareTotal(
      part,
      shares.map((share) => share.value),
    ),
  ).replace(/^-/, '')
  filled.value.amount = state.amount
}

/**
 * Load the shares of an entry and show them. The form shows as filling until they arrive
 */
function loadShares(
  owner: object,
  part: Money,
  load: () => Promise<RecordShare[]>,
) {
  filling.value = true
  void load()
    .then((shares) => {
      if (props.record === owner || schedule.value === owner) {
        fillShares(part, shares)
      }
    })
    .finally(() => {
      if (props.record === owner || schedule.value === owner) {
        filling.value = false
      }
    })
}

/**
 * Whether the form still waits for the values of the edited record
 */
const filling = ref(false)

/**
 * Labels the user created in the labels field. Stored with the record, if still selected
 */
const newLabels = ref<NewLabel[]>([])

const pickableLabels = computed(() => [...props.labels, ...newLabels.value])

function addLabel(name: string) {
  const id = crypto.randomUUID()
  newLabels.value.push({ id, name, color: nameColor(name) })
  return id
}

watch(open, () => {
  peerLoading.abort()
  peerLoading = new AbortController()
  peer.value = null
  peerUnknown.value = false
  triedSaving.value = false
  Object.assign(state, blank())
  filled.value = { amount: null, toAmount: null }
  newLabels.value = []
  newShareDebts.value = []
  filling.value = false
  startDateError.value = undefined
  settlingDebt.value = Boolean(props.settle || props.planRepayment)

  const planned = props.planned
  if (planned) {
    fill({ ...planned, labels: props.plannedLabels ?? [] })
    state.recurring = planned.recurrenceRule !== null
    keepRule(planned)
    state.autoValidate = planned.autoValidate
    // empty keeps the start date. the current one shows as placeholder
    state.datetime = ''
    resetExchange()
    loadShares(planned, planned.value, () => loadPlannedShares(planned.id))
    return
  }

  const occurrence = props.occurrence
  if (occurrence) {
    fill({ ...occurrence.planned, labels: props.plannedLabels ?? [] })
    state.recurring = occurrence.planned.recurrenceRule !== null
    keepRule(occurrence.planned)
    state.autoValidate = occurrence.planned.autoValidate
    // validating early records the payment now, since a record can't be in the future
    const now = new Date()
    state.datetime = localInput(
      DateTime.fromJSDate(occurrence.date < now ? occurrence.date : now),
    )
    resetExchange()
    loadShares(occurrence.planned, occurrence.planned.value, () =>
      loadPlannedShares(occurrence.planned.id),
    )
    return
  }

  const record = props.record
  if (!record) {
    if (props.budget) {
      fillBudget(props.budget)
    }
    if (props.payment) {
      fillPayment(props.payment)
    }
    resetExchange()
    return
  }
  if (!record.transferId && !record.peerId) {
    fillRecord(record, null)
    if (!record.debtId) {
      loadShares(record, record.value, () => loadRecordShares(record))
    }
    return
  }
  // the other account of a transfer record is on its other half
  filling.value = true
  // a record with a transferId is always a transfer. we show the transfer layout while the pair loads
  state.kind = 'transfer'
  void (record.transferId ? loadRecordPair(record) : loadPeer(record))
    .then((pair) => {
      if (props.record === record) {
        peer.value = record.transferId ? null : pair
        fillRecord(record, pair)
      }
    })
    .finally(() => {
      if (props.record === record) {
        filling.value = false
      }
    })
})

/**
 * Get the other side of a record transferred to another wallet. We first wait until this device downloaded what it can of that wallet. Also sets `peerUnknown`
 */
async function loadPeer(record: schema.Record): Promise<schema.Record | null> {
  const walletId = record.peerWalletId
  const signal = peerLoading.signal
  let settled = false
  if (walletId && !$sync.status.offline && (await holdsWallet(walletId))) {
    settled = await $sync
      .settle(['accounts', 'records'], [walletId], {
        everyRowOpened: true,
        signal,
      })
      .then(
        () => true,
        () => false,
      )
  }
  const pair = await recordPeer(db, record)
  if (!signal.aborted) {
    peerUnknown.value = !pair && !settled
  }
  return pair
}

async function holdsWallet(walletId: string): Promise<boolean> {
  const [wallet] = await db
    .select({ id: schema.wallets.id })
    .from(schema.wallets)
    .where(and(eq(schema.wallets.id, walletId), not(schema.wallets.deleted)))
  return Boolean(wallet)
}

function fillRecord(record: schema.Record, pair: schema.Record | null) {
  fill({
    ...record,
    toAccountId: pair?.accountId ?? null,
    labels: props.recordLabels,
  })
  state.recurring = record.plannedId !== null
  state.datetime = localInput(DateTime.fromJSDate(record.datetime))
  // the halves of a stored transfer hold both amounts, so the rate follows from them
  resetExchange()
  if (pair && exchanging.value) {
    edited.value = ['rate', 'amount', 'toAmount']
    state.toAmount = moneyText(pair.value).replace(/^-/, '')
    filled.value.toAmount = state.toAmount
    editExchange('toAmount', state.toAmount)
  }
}

/**
 * Whether the form can only store a record, which can't be in the future
 */
const recordOnly = computed(() => validating.value || Boolean(props.record))

/**
 * Whether the user can't switch between one-time and recurring, because the form edits a planned payment or one of its records
 */
const lockedRecurring = computed(
  () => editingPlanned.value || Boolean(props.record?.plannedId),
)

/**
 * Fill the recurrence from a planned payment's rule. A rule the picker can't edit is kept as it is
 */
function keepRule(planned: schema.Planned) {
  if (!planned.recurrenceRule) {
    return
  }
  state.recurrence = parseRecurrence(
    planned.recurrenceRule,
    planned.startDate,
    plannedZone(planned),
  )
  state.keptRule = state.recurrence ? null : planned.recurrenceRule
}

/**
 * Whether the form edits a record created from a planned payment. The schedule isn't meant to be changed from this form
 */
useTip(
  'record-auto-validate',
  () => [
    {
      target: 'record-auto-validate',
      title: t('components.recordFormModal.autoValidateTip.title'),
      body: t('components.recordFormModal.autoValidateTip.body'),
    },
  ],
  () => open.value && state.recurring && !recordOfPlanned.value,
)

const recordOfPlanned = computed(
  () => Boolean(props.record?.plannedId) && !schedule.value,
)

/**
 * Whether the form stores a recurrence
 */
const choosingRecurrence = computed(
  () => state.recurring && !recordOfPlanned.value,
)

/**
 * Start date the recurrence rule follows
 */
const startDate = computed(() => {
  if (props.occurrence) {
    return props.occurrence.planned.startDate
  }
  const chosen = DateTime.fromISO(state.datetime)
  if (chosen.isValid) {
    return chosen.toJSDate()
  }
  return props.planned?.startDate ?? new Date()
})

/**
 * Time zone the recurrence rule is expanded in. A new planned payment stores the zone of this device
 */
const zone = computed(() =>
  schedule.value ? plannedZone(schedule.value) : deviceZone(),
)

/**
 * Rule we store for the recurrence, or null if there is none yet
 */
const rule = computed(() =>
  state.recurrence
    ? recurrenceRule(state.recurrence, startDate.value, zone.value)
    : state.keptRule,
)

const { describeRecurrence } = useRecurrenceText()

/**
 * Options of the recurrence dropdown. The second one opens the recurrence picker
 */
const recurrenceItems = computed(() => [
  {
    value: 'once',
    label: t('components.recordFormModal.oneTime'),
    disabled: lockedRecurring.value && state.recurring,
  },
  {
    value: 'pick',
    label: state.recurring
      ? t('components.recordFormModal.editRecurrence')
      : t('components.recordFormModal.chooseRecurrence'),
    disabled: lockedRecurring.value && !state.recurring,
  },
])

/**
 * Selected option of the recurrence dropdown. A recurring entry matches no option, and the dropdown shows its rule instead
 */
const recurrenceChoice = computed({
  get: () => (state.recurring ? 'recurring' : 'once'),
  set: (value: string) => {
    if (value === 'pick') {
      pickingRecurrence.value = true
      return
    }
    state.recurring = false
    state.recurrence = null
    state.keptRule = null
    state.autoValidate = false
  },
})

/**
 * Text of the recurrence dropdown for a recurring entry
 */
function recurrenceText() {
  if (state.recurrence) {
    return describeRecurrence(state.recurrence, startDate.value, zone.value)
  }
  return state.keptRule
}

function chooseRecurrence(recurrence: Recurrence) {
  state.recurrence = recurrence
  state.keptRule = null
  state.recurring = true
}

const busy = ref(false)
const confirmingDelete = ref(false)
/**
 * Which date the user confirms: a past one recording an entry meant to be planned, a future one planning a record, or one outside the budget the form was opened from
 */
const confirmingDate = ref<'past' | 'future' | 'outsideBudget' | null>(null)
const confirmingDateOpen = computed({
  get: () => confirmingDate.value !== null,
  set: (value) => {
    if (!value) {
      confirmingDate.value = null
    }
  },
})
const pickingFrom = ref(false)
const pickingTo = ref(false)
const pickingRecurrence = ref(false)
useModalHistory(confirmingDelete)
useModalHistory(confirmingDateOpen)
const startDateError = ref<string | undefined>()
const form = useRevalidatedForm(state)

/**
 * Get the validation error of a field set through a picker. The pickers aren't `UFormField`s, so they show it in a tooltip
 */
function pickerError(
  name: 'accountId' | 'toAccountId' | 'categoryId' | 'rate',
): string | undefined {
  return form.value?.getErrors(name)[0]?.message
}

/**
 * Label of the first picker. It picks the account, or one side of a transfer
 */
const fromLabel = computed(() =>
  transfer.value
    ? t(
        `components.recordFormModal.${leftPays.value ? 'fromAccount' : 'toAccount'}`,
      )
    : t('general.account'),
)

/**
 * Label of the second picker. It picks the other side of a transfer, or the category
 */
const toLabel = computed(() =>
  transfer.value
    ? t(
        `components.recordFormModal.${leftPays.value ? 'toAccount' : 'fromAccount'}`,
      )
    : t('general.category'),
)

/**
 * Validation error of the second picker. It picks the destination account of a transfer, or the category otherwise
 */
const toError = computed<string | undefined>(() =>
  pickerError(transfer.value ? 'toAccountId' : 'categoryId'),
)

const errorTooltipUi = {
  content: 'bg-error',
  text: 'text-inverted',
  arrow: 'fill-error',
}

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
 * Get the name of an account, or of outside the wallet
 */
function sideName(id: string) {
  if (id === OUTSIDE) {
    return t('general.outside')
  }
  return sideAccount(id)?.name ?? t('general.choose')
}

/**
 * Get the label above a side of a transfer on an account of another wallet, such as "To Shared". Null for any other side
 *
 * @param pays Whether money leaves that side
 */
function otherWalletLabel(id: string | null, pays: boolean): string | null {
  const other = id ? otherById.value.get(id) : undefined
  if (!transfer.value || !other) {
    return null
  }
  return t(`components.recordFormModal.${pays ? 'fromWallet' : 'toWallet'}`, {
    wallet: other.walletName,
  })
}

function chooseFrom(id: string | null) {
  state.accountId = id!
  resetExchange()
  form.value?.clear('accountId')
  // a new source account may fix the same-account error
  form.value?.clear('toAccountId')
}

function chooseTo(id: string | null) {
  state.toAccountId = id!
  resetExchange()
  form.value?.clear('toAccountId')
}

function chooseCategory(id: string | null) {
  state.categoryId = id
  form.value?.clear('categoryId')
}

const debtItems = computed(() => [
  // no matter if editing a record, planned payment or occurrence, you can always link it to a new debt
  {
    value: NEW_DEBT,
    label: t('components.recordFormModal.newDebt'),
    description: t('components.recordFormModal.newDebtTooltip'),
    amount: null,
    debt: null,
  },
  // a closed debt is only offered while the entry is on it
  ...props.debts
    .filter((debt) => !isDebtClosed(debt) || debt.id === state.debtId)
    .map((debt) => {
      const sign = moneySign(debt.balance)
      return {
        value: debt.id,
        label:
          sign === 0
            ? debt.payee
            : t(`general.debts.${sign > 0 ? 'borrowed' : 'lent'}`, {
                payee: debt.payee,
              }),
        description: debt.description,
        // the label says who owes whom, so the amount shows without its sign
        amount: sign < 0 ? negateMoney(debt.balance) : debt.balance,
        debt,
      }
    }),
])

const debtLabel = computed(() => {
  // the record is linked to a debt. show who's debt or the fact that it's a new debt
  if (debtLink.value) {
    const debt = props.debts.find((one) => one.id === debtLink.value)
    return t('components.recordFormModal.linkedTo', {
      name:
        debt?.payee || state.payee || t('components.recordFormModal.newDebt'),
    })
  }

  // the record is not yet linked to a debt. propose to link it
  return t('components.recordFormModal.linkDebt')
})

/**
 * Whether money leaves the account on the left of the form, or outside the wallet when the left side is outside
 *
 * A new transfer moves money from left to right. An edited transfer keeps the direction of its record
 */
const leftPays = computed(() => {
  if (!transfer.value) {
    return state.kind !== 'income'
  }
  const record = props.record
  if (!record) {
    return true
  }
  const recordPays = moneyToNumber(record.value) < 0
  // money from outside the wallet puts the record's account on the right
  return state.toAccountId === record.accountId ? !recordPays : recordPays
})

/**
 * Read an amount field to store, signed by the direction of the money
 *
 * An amount the user left as we filled it keeps all its decimals. Any other is rounded to the decimals of its account
 */
function amountToStore(
  typed: string | null,
  filledText: string | null,
  accountId: string,
  negative: boolean,
): Money {
  const text = typed || '0'
  const amount =
    text === filledText
      ? toMoney(text)
      : toMoney(text, sideAccount(accountId)?.decimals)
  return negative && !isZeroMoney(amount) ? negateMoney(amount) : amount
}

/**
 * Amount on the left side of the form, signed by the direction of the money
 */
const value = computed(() =>
  amountToStore(
    state.amount,
    filled.value.amount,
    // money from outside the wallet goes into the account on the right
    state.accountId === OUTSIDE ? state.toAccountId : state.accountId,
    leftPays.value,
  ),
)

/**
 * Accounts and amount to store
 *
 * Money coming from outside the wallet is stored on the receiving account, with the sign flipped
 */
/**
 * Amount the other account of a transfer between currencies gets, with the opposite sign of `value`
 *
 * Undefined when the form doesn't show it. The records code then converts at the stored rate
 */
const toValue = computed(() => {
  if (!exchanging.value || typedNumber(state.toAmount) === null) {
    return undefined
  }
  // the sign follows the direction of the money, whatever the user typed
  return amountToStore(
    state.toAmount!.replace(/^-/, ''),
    filled.value.toAmount,
    state.toAccountId,
    !leftPays.value,
  )
})

/**
 * Accounts and amounts to store: the record's account and value, and the other side's account and value
 *
 * The record is on the account of this wallet. Money coming from outside the wallet or from another wallet is stored on the receiving account, with the sign flipped. A `toValue` left undefined is converted at the accounts' rates
 */
const sides = computed(() => {
  if (!transfer.value) {
    return {
      accountId: state.accountId,
      toAccountId: null,
      value: value.value,
      toValue: undefined,
    }
  }
  if (!accountsById.value.has(state.accountId)) {
    return {
      accountId: state.toAccountId,
      toAccountId: state.accountId === OUTSIDE ? null : state.accountId,
      value: toValue.value ?? negateMoney(value.value),
      toValue: toValue.value === undefined ? undefined : value.value,
    }
  }
  if (state.toAccountId === OUTSIDE) {
    return {
      accountId: state.accountId,
      toAccountId: null,
      value: value.value,
      toValue: undefined,
    }
  }
  return {
    accountId: state.accountId,
    toAccountId: state.toAccountId,
    value: value.value,
    toValue: toValue.value,
  }
})

function recordFields() {
  const categoryId = recordCategory({
    transfer: transfer.value,
    stored: props.record?.categoryId ?? null,
    transfers: transfersCategory.value,
    chosen: state.categoryId,
  })
  if (!categoryId) {
    throw new Error('No category to store the record under')
  }
  return {
    ...debtRecordFields(),
    categoryId,
    payee: state.payee || null,
  }
}

/**
 * Form values of a record on a debt. The debt sets the category and the payee
 */
function debtRecordFields(): DebtRecordInput {
  return {
    accountId: sides.value.accountId,
    labelIds: state.labelIds,
    value: part.value ?? sides.value.value,
    description: state.description || null,
    datetime: DateTime.fromISO(state.datetime).toJSDate(),
  }
}

function plannedFields(): Omit<PlannedInput, 'debtId'> {
  // insertPlanned and writePlanned pick the category of a debt
  const categoryId = onDebt.value
    ? null
    : recordCategory({
        transfer: transfer.value,
        stored: props.planned?.categoryId ?? null,
        transfers: transfersCategory.value,
        chosen: state.categoryId,
      })
  if (categoryId === undefined) {
    throw new Error('No category to store the planned payment under')
  }
  return {
    accountId: sides.value.accountId,
    toAccountId: sides.value.toAccountId,
    categoryId,
    labelIds: state.labelIds,
    value: part.value ?? sides.value.value,
    payee: state.payee || null,
    shares: shares.value!,
    description: state.description || null,
    startDate: startDate.value,
    recurrenceRule: state.recurring ? rule.value : null,
    autoValidate: state.recurring && state.autoValidate,
  }
}

/**
 * Whether a new entry is meant to be a planned payment, so a past date needs confirming
 */
const meantPlanned = computed(() => props.warnIfPast || props.planRepayment)

/**
 * True when the budget the form was opened from doesn't count the entry, because of its date. A repeating entry is only checked against the budget's end, since its later dates may fall inside
 */
const outsideBudget = computed(() => {
  const budget = props.budget
  if (!budget) {
    return false
  }
  const date = startDate.value
  return (
    (budget.endDate !== null && date >= budget.endDate) ||
    (!state.recurring && date < budget.startDate)
  )
})

async function onSubmit() {
  const fresh = !props.record && !schedule.value
  // a past date stores a record instead of the planned payment
  if (fresh && meantPlanned.value && !planning.value) {
    confirmingDate.value = 'past'
    return
  }
  // a future date plans the record. Choosing a recurrence already says so
  if (fresh && !meantPlanned.value && planning.value && !state.recurring) {
    confirmingDate.value = 'future'
    return
  }
  if (fresh && outsideBudget.value) {
    confirmingDate.value = 'outsideBudget'
    return
  }
  await save()
}

async function save() {
  if (busy.value) {
    return
  }
  busy.value = true
  startDateError.value = undefined
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  // an expense typed by hand, which the Apple Pay actions could have recorded
  const byHand =
    !props.record &&
    !schedule.value &&
    !planning.value &&
    !props.payment &&
    state.kind === 'expense'
  try {
    await store()
    confirmingDate.value = null
    open.value = false
    emit('saved')
    if (byHand) {
      suggestPayments().catch((e) =>
        console.error('Failed to suggest the Apple Pay actions', e),
      )
    }
  } catch (e) {
    if (e instanceof StartDateError) {
      // the toast explains, because the explanation is too long for the field
      startDateError.value = t('components.recordFormModal.badStartDate')
      toast.add({
        title: t('components.recordFormModal.badStartDateTitle'),
        description: t('components.recordFormModal.badStartDateHelp'),
        color: 'error',
        icon: 'i-material-symbols-error-outline-rounded',
      })
      return
    }
    failed(t('components.recordFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}

async function store() {
  const record = props.record
  const planned = props.planned
  const occurrence = props.occurrence
  const newPlanned = !planned && !occurrence && !record && planning.value
  await db.transaction(async (tx) => {
    await insertLabels(
      tx,
      props.walletId,
      newLabels.value.filter((label) => state.labelIds.includes(label.id)),
    )
    await write(tx)
  })
  if (occurrence || record?.plannedId) {
    await syncSchedule()
  }
  if (record) {
    await offerPeerChange(record.id)
    await offerSamePayeeRename({ table: 'records', id: record.id }, record)
  }
  if (planned) {
    await offerSamePayeeRename({ table: 'planned', id: planned.id }, planned)
  }
  // the validated record differs from its planned payment where the user changed it
  if (occurrence) {
    await offerSamePayeeRename(
      {
        table: 'records',
        id: occurrenceId(occurrence.planned.idKey, occurrence.date, 'records'),
      },
      occurrence.planned,
    )
  }
  if (newPlanned) {
    showWherePlannedGo()
  }
}

const route = useRoute()

/**
 * Tell the user where the planned payment they saved is listed. On that list, they already see it
 */
function showWherePlannedGo() {
  if (route.name === 'wallets-walletId-planned') {
    closeTip('planned-saved').catch(console.error)
  } else {
    triggerTip('planned-saved')
  }
}

async function write(tx: LocalTx) {
  const link = onNewDebt.value
    ? { payee: state.payee, description: state.description || null }
    : debtLink.value
  const used = new Set(shares.value!.map((share) => share.debtId))
  for (const debt of newShareDebts.value) {
    if (used.has(debt.id)) {
      await insertDebt(
        tx,
        props.walletId,
        { payee: debt.payee, description: state.description || null },
        debt.id,
      )
    }
  }

  if (props.planned) {
    await writePlanned(tx, props.planned, {
      ...plannedFields(),
      debtId: await linkDebt(tx, props.walletId, link),
    })
    return
  }

  if (props.occurrence) {
    const { planned, date } = props.occurrence
    await validateOccurrence(tx, planned, date, recordFields(), {
      debtId: await linkDebt(tx, props.walletId, link),
      toAccountId: sides.value.toAccountId,
      toValue: sides.value.toValue,
      shares: shares.value!,
    })
    return
  }

  if (props.record) {
    const record = props.record
    const fields = recordFields()
    const links = {
      debtId: await linkDebt(tx, props.walletId, link),
      // a transfer left as outside keeps a link we can't follow
      toAccountId:
        peerUnknown.value && transfer.value && !sides.value.toAccountId
          ? undefined
          : sides.value.toAccountId,
      toValue: sides.value.toValue,
      shares: shares.value!,
    }
    // the record becomes the first occurrence of a new planned payment
    if (!record.plannedId && state.recurring) {
      await writeRecordAndMakeRecurring(tx, record, fields, links, {
        recurrenceRule: rule.value,
        autoValidate: state.autoValidate,
      })
      return
    }
    await writeRecord(tx, record, fields, links)
    return
  }

  if (planning.value) {
    await insertPlanned(tx, {
      ...plannedFields(),
      debtId: await linkDebt(tx, props.walletId, link),
    })
    return
  }

  const debt = props.debts.find((one) => one.id === debtLink.value)
  if (debt) {
    await insertRecordOnDebt(tx, debt, debtRecordFields())
    return
  }
  if (onNewDebt.value) {
    await insertDebtWithRecord(
      tx,
      props.walletId,
      { payee: state.payee, description: state.description || null },
      debtRecordFields(),
    )
    return
  }
  const fields = recordFields()
  if (transfer.value && sides.value.toAccountId) {
    await insertTransfer(tx, fields, sides.value.toAccountId, {
      toValue: sides.value.toValue,
    })
    return
  }
  await insertRecord(tx, fields, { shares: shares.value! })
}

/**
 * After the user edited a record whose other side is in another wallet they can write to, offer to match that side to the edit, or to delete it if the record no longer goes there
 */
async function offerPeerChange(recordId: string) {
  const held = peer.value
  const other = held ? otherById.value.get(held.accountId) : undefined
  if (!held || !other?.canWrite) {
    return
  }
  const [stored] = await db
    .select({ peerId: schema.records.peerId })
    .from(schema.records)
    .where(eq(schema.records.id, recordId))
  if (stored?.peerId !== held.id) {
    offerPeerDelete(held, other.walletName)
    return
  }
  if (!(await db.transaction((tx) => peerMismatch(tx, recordId)))) {
    return
  }
  toast.add({
    title: t('components.recordFormModal.matchPeer', {
      wallet: other.walletName,
    }),
    color: 'info',
    icon: 'material-symbols:info-outline-rounded',
    close: false,
    actions: [
      {
        label: t('components.recordFormModal.acceptMatchPeer'),
        size: 'md',
        onClick: () =>
          db
            .transaction((tx) => matchPeer(tx, recordId))
            .catch((e) => failed(t('components.recordFormModal.failed'), e)),
      },
      {
        label: t('components.recordFormModal.declinePeer'),
        size: 'md',
        color: 'neutral',
        variant: 'outline',
      },
    ],
  })
}

/**
 * Offer to delete the other side of a transfer to another wallet, after the user deleted the record or sent it somewhere else
 */
function offerPeerDelete(held: schema.Record, walletName: string) {
  toast.add({
    title: t('components.recordFormModal.deletePeer', { wallet: walletName }),
    color: 'info',
    icon: 'material-symbols:info-outline-rounded',
    close: false,
    actions: [
      {
        label: t('components.recordFormModal.acceptDeletePeer'),
        size: 'md',
        onClick: () =>
          db
            .transaction((tx) => removeRecord(tx, held))
            .catch((e) =>
              failed(t('components.recordFormModal.deleteFailed'), e),
            ),
      },
      {
        label: t('components.recordFormModal.declinePeer'),
        size: 'md',
        color: 'neutral',
        variant: 'outline',
      },
    ],
  })
}

/**
 * Offer to rename the payee on the other records, planned payments and debts that carry its old spelling. Once the user answered, offer the category of `source` to the other records of the payee
 *
 * A debt sets the payee of its entries, so we make no rename offer when `source` is on a debt before or after the edit
 *
 * @param before `source` before the edit
 */
async function offerSamePayeeRename(
  source: SamePayeeSource,
  before: {
    payee: string | null
    debtId: string | null
    categoryId: string | null
  },
) {
  const offerCategory = () => offerSamePayee(source, before.categoryId)
  const oldPayee = before.payee
  const newPayee = state.payee || null
  if (
    !oldPayee ||
    !newPayee ||
    oldPayee === newPayee ||
    before.debtId ||
    onDebt.value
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
async function offerSamePayee(source: SamePayeeSource, before: string | null) {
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
    category: categoriesById.value.get(categoryId)?.name,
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

/**
 * Store changes to the recurrence or auto-validation on the record's planned payment
 */
async function syncSchedule() {
  const planned = schedule.value
  if (!planned) {
    return
  }
  const stored = state.recurring ? rule.value : planned.recurrenceRule
  // a rule imported before we normalised rules reads back normalised. That is not a change
  const sameRule =
    stored === planned.recurrenceRule ||
    (stored !== null &&
      planned.recurrenceRule !== null &&
      stored ===
        normaliseRule(
          planned.recurrenceRule,
          planned.startDate,
          plannedZone(planned),
        ))
  if (sameRule && state.autoValidate === planned.autoValidate) {
    return
  }
  await updatePlannedSchedule(planned, {
    recurrenceRule: stored,
    autoValidate: state.autoValidate,
  })
}

async function onDelete() {
  if (busy.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    if (props.planned) {
      await deletePlanned(props.planned)
    } else if (props.record) {
      await deleteRecord(props.record)
      const held = peer.value
      const other = held ? otherById.value.get(held.accountId) : undefined
      if (held && other?.canWrite) {
        offerPeerDelete(held, other.walletName)
      }
    }
    confirmingDelete.value = false
    open.value = false
    emit('deleted')
  } catch (e) {
    failed(
      props.planned
        ? t('components.recordFormModal.deletePlannedFailed')
        : t('components.recordFormModal.deleteFailed'),
      e,
    )
  } finally {
    busy.value = false
  }
}

const deleteLabel = computed(() =>
  props.planned
    ? t('components.recordFormModal.deletePlanned')
    : t('components.recordFormModal.delete'),
)

const title = computed(() => {
  if (props.planned) {
    return t('components.recordFormModal.editPlanned')
  }
  if (props.occurrence) {
    return props.occurrence.planned.autoValidate &&
      props.occurrence.date > new Date()
      ? t('components.recordFormModal.validateEarly')
      : t('components.recordFormModal.validate')
  }
  if (props.record) {
    return t('general.saveRecord')
  }
  if (onNewDebt.value && planning.value) {
    return t('components.recordFormModal.createDebtAndPlanned')
  }
  if (onNewDebt.value) {
    return t('general.createDebt')
  }
  if (planning.value) {
    return t('general.createPlanned')
  }
  return t('general.createRecord')
})

const md = useBreakpoint('md')

/**
 * Label of the date field. A new entry in the future becomes a planned payment
 */
const dateLabel = computed(() => {
  if (!planning.value || recordOfPlanned.value) {
    return t('components.recordFormModal.datetime')
  }
  return state.recurring
    ? t('components.recordFormModal.startDate')
    : t('components.recordFormModal.futureDate')
})

const [DefineDebtPicker, ReuseDebtPicker] = createReusableTemplate()
// the button of the category or destination account picker, whichever the kind uses
const [DefineToButton, ReuseToButton] = createReusableTemplate()

const currency = computed(
  () =>
    sideAccount(
      state.accountId === OUTSIDE ? state.toAccountId : state.accountId,
    )?.currency,
)

const toCurrency = computed(() => sideAccount(state.toAccountId)?.currency)

// defaults to the same color as the transfers category
const accentColor = computed(
  () => accountsById.value.get(state.accountId)?.color || '#206270',
)

const safeBg = computed(() =>
  adjustBackgroundColor(accentColor.value, 0.15, 0.25),
)

const controlsColor = computed(() => getControlColors(safeBg.value, 0.05, 2))

// the background of the modal body reads --overscroll-top from the content element. The type of the content prop has no `style`, but Vue still sets it on that element
const modalContent = computed(
  () =>
    ({
      ...noOpenAutoFocus,
      style: { '--overscroll-top': controlsColor.value.darker },
    }) as typeof noOpenAutoFocus,
)

const blackText = computed(() => useBlackText(safeBg.value))

// fullscreen, the coloured top of the form runs under the status bar
watchEffect(() => {
  statusBarBackground.value =
    open.value && !md.value ? (blackText.value ? 'light' : 'dark') : null
})
onScopeDispose(() => {
  statusBarBackground.value = null
})

const amountInput = useTemplateRef('amountInput')

// a transfer between currencies shows two amounts side by side, so each one is smaller
const { fontSize } = useAutoFitFontSize({
  target: amountInput,
  text: computed(() => String(state.amount ?? 0)),
  max: () => (exchanging.value ? 48 : 80),
  min: 20,
})

const toAmountInput = useTemplateRef('toAmountInput')

const { fontSize: toFontSize } = useAutoFitFontSize({
  target: toAmountInput,
  text: computed(() => String(state.toAmount ?? 0)),
  max: 48,
  min: 20,
})

function focusAmount() {
  runAfterRedraw().then(() => amountInput.value?.focus())
}

// leaving a transfer, replace outside with the default account
watch(
  () => state.kind,
  (kind) => {
    if (
      kind !== 'transfer' &&
      (state.accountId === OUTSIDE || otherById.value.has(state.accountId))
    ) {
      state.accountId = accountItems.value[0]?.value ?? ''
    }
  },
)
</script>

<template>
  <UModal
    :fullscreen="!md"
    v-model:open="open"
    :close="false"
    :content="modalContent"
    :ui="{
      content: 'pt-0',
      // Safari on iOS shows this background when the user pulls past the top or bottom. The top half is the account's dark colour, the bottom half the page background
      body: 'p-0! pb-(--safe-bottom)! bg-[linear-gradient(var(--overscroll-top)_50%,var(--ui-bg)_50%)]',
    }"
  >
    <template #body>
      <UForm
        ref="form"
        :schema="formSchema"
        :state="state"
        class="relative flex min-h-full flex-col"
        @submit="onSubmit"
        @error="triedSaving = true"
      >
        <div
          class="transition-[opacity,filter]"
          :class="[
            blackText ? 'text-black' : 'text-white',
            { 'opacity-50 grayscale': filling },
          ]"
          :inert="filling"
          :style="{
            backgroundColor: toSRGB(safeBg),
          }"
        >
          <!-- behind the status bar, the colour of the kind tabs below it -->
          <div
            v-if="!md"
            class="h-(--safe-top)"
            :style="{ backgroundColor: controlsColor.darker }"
          />
          <!-- kind -->
          <ul class="flex w-full font-medium" data-tip="record-kinds">
            <li
              v-for="kind in kindItems"
              :key="kind.value"
              class="flex grow basis-0"
            >
              <UTooltip
                arrow
                :content="{ side: 'bottom' }"
                :text="$t('components.recordFormModal.kind')"
              >
                <!-- focus the amount on pointer press only, so keyboard users can keep using the arrow keys -->
                <label
                  class="flex h-12 grow cursor-pointer items-center justify-center outline-current/50 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2"
                  :style="{
                    backgroundColor:
                      kindTab !== kind.value ? controlsColor.darker : undefined,
                  }"
                  @pointerup="focusAmount"
                >
                  <input
                    class="sr-only"
                    v-model="kindTab"
                    :value="kind.value"
                    type="radio"
                    name="kind"
                  />
                  <span class="text-center">{{ kind.label }}</span>
                </label>
              </UTooltip>
            </li>
          </ul>

          <!-- fixed height, so the form keeps its height when a transfer between currencies shows a second amount -->
          <div
            class="grid h-48 w-full content-center items-center gap-x-2 font-bold"
            :class="
              exchanging
                ? 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-y-1 px-4'
                : 'grid-cols-1 px-8'
            "
          >
            <template v-if="exchanging">
              <label for="amount" class="text-center text-xl">{{
                currency
              }}</label>
              <span class="text-center text-3xl select-none">{{
                leftPays ? '→' : '←'
              }}</span>
              <label for="toAmount" class="text-center text-xl">{{
                toCurrency
              }}</label>
            </template>
            <div class="flex min-w-0 items-center gap-2">
              <label
                for="amount"
                :style="{ fontSize: `${fontSize}px` }"
                class="shrink-0 text-end"
                :class="{ 'w-10': !exchanging }"
                >{{ leftPays ? '-' : '+' }}</label
              >
              <UTooltip
                :open="lockedAmount === 'amount' && clickedAmount === 'amount'"
                :text="lockedHintText"
                arrow
              >
                <input
                  ref="amountInput"
                  class="min-w-0 grow [appearance:textfield] border-0 border-b-2 border-current/25 bg-transparent text-end focus:border-current/60 focus:ring-0 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  :class="[
                    exchanging ? 'px-1' : 'ps-2 pe-[15%]',
                    // the Settle tab fixes the amount, so it doesn't look like a field
                    {
                      'border-transparent!':
                        settlingDebt || lockedAmount === 'amount',
                    },
                  ]"
                  :style="{ fontSize: `${fontSize}px` }"
                  :aria-label="$t('general.amount')"
                  id="amount"
                  name="amount"
                  v-model="state.amount"
                  :readonly="settlingDebt || lockedAmount === 'amount'"
                  type="text"
                  @input="
                    editExchange(
                      'amount',
                      ($event.target as HTMLInputElement).value,
                    )
                  "
                  @click="clickedAmount = 'amount'"
                  @blur="onAmountBlur"
                  inputmode="decimal"
                  placeholder="0"
                />
              </UTooltip>
              <label v-if="!exchanging" for="amount" class="text-3xl">{{
                currency
              }}</label>
            </div>
            <template v-if="exchanging">
              <!-- the spacer balances the search button, so the rate stays centred under the arrow -->
              <div class="flex flex-col items-center gap-1">
                <UTooltip
                  :open="Boolean(pickerError('rate'))"
                  :text="pickerError('rate')"
                  arrow
                  :ui="errorTooltipUi"
                  :content="{ side: 'bottom' }"
                >
                  <input
                    v-model="state.rate"
                    type="text"
                    inputmode="decimal"
                    name="rate"
                    :readonly="lockedAmount !== null"
                    :aria-label="$t('components.recordFormModal.transferRate')"
                    class="w-26 border-0 border-b-2 border-current/25 bg-transparent p-0 text-center text-base focus:border-current/60 focus:ring-0 focus:outline-none"
                    :class="{ 'border-transparent!': lockedAmount !== null }"
                    @input="
                      editExchange(
                        'rate',
                        ($event.target as HTMLInputElement).value,
                      )
                    "
                  />
                </UTooltip>
                <RateSearchButton
                  :from="currency ?? ''"
                  :to="toCurrency ?? ''"
                  size="xs"
                  variant="ghost"
                  class="text-current hover:bg-current/10"
                />
              </div>
              <div class="flex min-w-0 items-center gap-2">
                <label
                  for="toAmount"
                  :style="{ fontSize: `${toFontSize}px` }"
                  class="shrink-0"
                  >{{ leftPays ? '+' : '-' }}</label
                >
                <UTooltip
                  :open="
                    lockedAmount === 'toAmount' && clickedAmount === 'toAmount'
                  "
                  :text="lockedHintText"
                  arrow
                >
                  <input
                    ref="toAmountInput"
                    id="toAmount"
                    name="toAmount"
                    v-model="state.toAmount"
                    :readonly="lockedAmount === 'toAmount'"
                    type="text"
                    inputmode="numeric"
                    placeholder="0"
                    :aria-label="$t('components.recordFormModal.toAmount')"
                    class="min-w-0 grow [appearance:textfield] border-0 border-b-2 border-current/25 bg-transparent px-1 text-end focus:border-current/60 focus:ring-0 focus:outline-none"
                    :class="{
                      'border-transparent!': lockedAmount === 'toAmount',
                    }"
                    :style="{ fontSize: `${toFontSize}px` }"
                    @input="
                      editExchange(
                        'toAmount',
                        ($event.target as HTMLInputElement).value,
                      )
                    "
                    @click="clickedAmount = 'toAmount'"
                    @blur="clickedAmount = null"
                  />
                </UTooltip>
              </div>
            </template>
          </div>

          <ul class="flex w-full">
            <!-- account / from account -->
            <li class="flex min-w-0 grow basis-0">
              <ItemPicker
                v-model:open="pickingFrom"
                :model-value="state.accountId"
                :items="transfer ? transferItems : accountItems"
                :title="fromLabel"
                @update:model-value="chooseFrom"
              >
                <UTooltip
                  :open="!pickingFrom && Boolean(pickerError('accountId'))"
                  :text="pickerError('accountId')"
                  arrow
                  :ui="errorTooltipUi"
                  :content="{ side: 'top' }"
                >
                  <button
                    type="button"
                    class="flex h-14 w-full min-w-0 cursor-pointer flex-col items-center justify-center px-2 text-center outline-current/50 focus-visible:outline-2 focus-visible:-outline-offset-2"
                    :style="{
                      backgroundColor: controlsColor.lighter,
                    }"
                  >
                    <span class="text-sm opacity-75">{{
                      otherWalletLabel(state.accountId, leftPays) ?? fromLabel
                    }}</span>
                    <span class="text-medium max-w-full truncate">{{
                      sideName(state.accountId)
                    }}</span>
                  </button>
                </UTooltip>
              </ItemPicker>
            </li>
            <!-- category / to account -->
            <li class="flex min-w-0 grow basis-0" v-if="!onDebt">
              <DefineToButton>
                <UTooltip
                  :open="!pickingTo && Boolean(toError)"
                  :text="toError"
                  arrow
                  :ui="errorTooltipUi"
                  :content="{ side: 'top' }"
                >
                  <button
                    type="button"
                    class="flex h-14 w-full min-w-0 cursor-pointer flex-col items-center justify-center px-2 text-center outline-current/50 focus-visible:outline-2 focus-visible:-outline-offset-2"
                    :style="{
                      backgroundColor: controlsColor.lighter,
                    }"
                  >
                    <span class="text-sm opacity-75">{{
                      otherWalletLabel(state.toAccountId, !leftPays) ?? toLabel
                    }}</span>
                    <span class="text-medium max-w-full truncate">{{
                      transfer
                        ? sideName(state.toAccountId)
                        : (categoriesById.get(state.categoryId ?? '')?.name ??
                          $t('general.choose'))
                    }}</span>
                  </button>
                </UTooltip>
              </DefineToButton>
              <ItemPicker
                v-if="transfer"
                v-model:open="pickingTo"
                :model-value="state.toAccountId"
                :items="transferItems"
                :title="toLabel"
                @update:model-value="chooseTo"
              >
                <ReuseToButton />
              </ItemPicker>
              <CategoryPicker
                v-else
                v-model:open="pickingTo"
                :model-value="state.categoryId"
                :categories="chosenCategories"
                :title="toLabel"
                @update:model-value="chooseCategory"
              >
                <ReuseToButton />
              </CategoryPicker>
            </li>
          </ul>
        </div>

        <!-- elements that have standard padding -->
        <div class="bg-default flex grow flex-col p-4 sm:p-6">
          <UFormField :label="$t('general.description')" name="description">
            <!-- the planned payment sets the description of its records -->
            <UInput
              v-model="state.description"
              :disabled="Boolean(record?.plannedId) || validating"
              :placeholder="
                $t('components.recordFormModal.descriptionPlaceholder')
              "
            />
          </UFormField>

          <UFormField
            :label="payeeLabel"
            :required="onDebt"
            name="payee"
            class="mt-2"
          >
            <!-- the debt sets the payee of its records -->
            <UInput
              v-model="state.payee"
              :disabled="onDebt && !onNewDebt"
              :placeholder="$t('components.recordFormModal.payeePlaceholder')"
            />
          </UFormField>

          <!-- one tip target for when the record happens -->
          <div class="mt-2 flex flex-col gap-2" data-tip="record-schedule">
            <UFormField
              :required="!editingPlanned"
              :label="dateLabel"
              :description="
                editingPlanned
                  ? $t('components.recordFormModal.startDateHelp')
                  : undefined
              "
              :error="startDateError"
              name="datetime"
            >
              <DateInput
                v-model="state.datetime"
                type="datetime-local"
                :max="recordOnly ? localInput(DateTime.now()) : undefined"
                :placeholder="
                  planned
                    ? localInput(DateTime.fromJSDate(planned.startDate))
                    : ''
                "
              />
            </UFormField>

            <UFormField
              required
              :label="$t('components.recordFormModal.recurrence')"
              name="recurrence"
            >
              <template v-if="recordOfPlanned" #description>
                <i18n-t
                  scope="global"
                  keypath="components.recordFormModal.recurrenceFromPlanned.base"
                  tag="span"
                >
                  <template v-slot:page>
                    <ULink
                      :to="`/wallets/${walletId}/planned/${record!.plannedId}`"
                      class="text-primary underline"
                      @click="open = false"
                      >{{
                        $t(
                          'components.recordFormModal.recurrenceFromPlanned.page',
                        )
                      }}</ULink
                    >
                  </template>
                </i18n-t>
              </template>
              <div v-if="!recordOfPlanned" class="flex flex-col gap-2">
                <TouchSelect
                  v-model="recurrenceChoice"
                  :items="recurrenceItems"
                  class="min-w-0 flex-1"
                >
                  <template v-if="state.recurring" #default>
                    <span class="pointer-events-none truncate">{{
                      recurrenceText()
                    }}</span>
                  </template>
                </TouchSelect>
                <RecordRecurrenceModal
                  v-model:open="pickingRecurrence"
                  :recurrence="state.recurrence"
                  :start="startDate"
                  :zone="zone"
                  @choose="chooseRecurrence"
                />
                <!-- invisible rather than removed, so the fields below don't shift when the record becomes recurring -->
                <UCheckbox
                  v-model="state.autoValidate"
                  data-tip="record-auto-validate"
                  size="xl"
                  :label="$t('components.recordFormModal.autoValidate')"
                  class="shrink-0"
                  :class="{ invisible: !state.recurring }"
                />
              </div>
            </UFormField>
          </div>

          <UFormField
            :label="$t('general.labels')"
            name="labelIds"
            class="mt-2"
          >
            <LabelPicker
              v-model="state.labelIds"
              multiple
              :labels="pickableLabels"
              :create="addLabel"
              :placeholder="$t('general.choose')"
            />
          </UFormField>

          <DefineDebtPicker>
            <ItemPicker
              :model-value="state.debtId"
              :items="debtItems"
              :title="$t('components.recordFormModal.linkDebt')"
              @update:model-value="chooseDebt"
            >
              <template #item="{ item }">
                <span class="flex items-center gap-2">
                  <span class="min-w-0 grow">
                    {{ item.label }}
                    <span
                      v-if="item.description"
                      class="text-muted block text-sm font-normal"
                    >
                      {{ item.description }}
                    </span>
                  </span>
                  <Money
                    v-if="item.debt"
                    :colored="false"
                    :amount="item.amount!"
                    :currency="item.debt.currency"
                    :decimals="item.debt.decimals"
                    class="shrink-0"
                  />
                </span>
              </template>
              <UTooltip
                arrow
                :text="
                  transfer
                    ? $t('components.recordFormModal.linkDebtTransfer')
                    : $t('components.recordFormModal.linkDebt')
                "
              >
                <UButton
                  type="button"
                  color="neutral"
                  variant="soft"
                  block
                  icon="material-symbols:handshake-outline-rounded"
                  :disabled="transfer"
                  class="min-w-0 grow basis-0"
                >
                  {{ debtLabel }}
                </UButton>
              </UTooltip>
            </ItemPicker>
          </DefineDebtPicker>

          <!-- an entry is either split or on a debt. Splitting needs every row, so the debt button moves aside -->
          <RecordShares
            v-if="!onDebt"
            v-model="state.shares"
            v-model:new-debts="newShareDebts"
            :debts="debts"
            :total="readDecimal(state.amount || '') === null ? null : value"
            :part="part"
            :currency="currency"
            :decimals="accountsById.get(state.accountId)?.decimals ?? 2"
            :error="sharesMessage"
            :show-missing="triedSaving"
            :disabled="transfer"
            :starts-split="Boolean(withShare)"
            class="mt-4"
          >
            <template #aside>
              <ReuseDebtPicker />
            </template>
          </RecordShares>
          <div v-else class="mt-4 flex gap-2">
            <ReuseDebtPicker />
            <IconButton
              type="button"
              :label="$t('components.recordFormModal.unlinkDebt')"
              square
              icon="material-symbols:close-rounded"
              color="neutral"
              variant="soft"
              @click="state.debtId = null"
            />
          </div>

          <!-- modal actions. Only the buttons take clicks, so the space around them never covers the fields behind -->
          <div
            class="pointer-events-none sticky bottom-4 mt-auto flex justify-between gap-2 pt-6 *:pointer-events-auto sm:bottom-6"
          >
            <IconButton
              type="button"
              :label="$t('general.cancel')"
              :tooltip="{ content: { side: 'top' } }"
              square
              class="rounded-full p-5 shadow-lg"
              color="neutral"
              variant="soft"
              @click="open = false"
              icon="material-symbols:close-rounded"
              :ui="{ leadingIcon: 'size-5!' }"
            />

            <IconButton
              v-if="record || planned"
              type="button"
              :label="deleteLabel"
              :tooltip="{ content: { side: 'top' } }"
              square
              class="ms-auto rounded-full p-5 shadow-lg"
              color="neutral"
              variant="soft"
              @click="confirmingDelete = true"
              icon="material-symbols:delete-outline-rounded"
              :ui="{ leadingIcon: 'size-5!' }"
            />

            <IconButton
              type="submit"
              :label="title"
              :tooltip="{ content: { side: 'top' } }"
              square
              class="rounded-full p-5 shadow-lg"
              icon="material-symbols:check-rounded"
              :loading="busy"
              :ui="{ leadingIcon: 'size-5!' }"
            />
          </div>
        </div>
      </UForm>
    </template>
  </UModal>

  <UModal
    v-model:open="confirmingDateOpen"
    :title="$t(`components.recordFormModal.${confirmingDate ?? 'past'}Title`)"
  >
    <template #body>
      <p>
        {{
          $t(`components.recordFormModal.${confirmingDate ?? 'past'}Warning`)
        }}
      </p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          block
          variant="soft"
          @click="confirmingDate = null"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton block :loading="busy" @click="save">
          {{ $t('general.confirm') }}
        </UButton>
      </div>
    </template>
  </UModal>

  <UModal v-model:open="confirmingDelete" :title="deleteLabel">
    <template #body>
      <p>
        {{
          planned
            ? $t('components.recordFormModal.deletePlannedWarning')
            : record?.transferId
              ? $t('components.recordFormModal.deleteTransferWarning')
              : $t('components.recordFormModal.deleteWarning')
        }}
      </p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          block
          variant="soft"
          @click="confirmingDelete = false"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton color="error" block :loading="busy" @click="onDelete">
          {{ deleteLabel }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
