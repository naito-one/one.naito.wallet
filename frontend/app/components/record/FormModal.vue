<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { statusBarBackground } from '~/lib/systemBars'
import {
  type CategoryNode,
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
  linkDebt,
} from '~/lib/debts'
import { insertLabels, type NewLabel } from '~/lib/labels'
import {
  isZeroMoney,
  type Money,
  moneyText,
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
  moveSamePayee,
  samePayeeRecords,
  writeRecord,
} from '~/lib/records'
import {
  deviceZone,
  normaliseRule,
  parseRecurrence,
  type Recurrence,
  recurrenceRule,
} from '~/lib/recurrence'
import {
  adjustBackgroundColor,
  coercedString,
  isPositive,
  getControlColors,
  matchesSearch,
  nameColor,
  runAfterRedraw,
  toSRGB,
  useBlackText,
} from '~/utils'
import { type TabsItem } from '@nuxt/ui'
import type { LocalTx } from '~/sync/store'

const props = defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  /**
   * Debts the entry can be booked on
   */
  debts: schema.Debt[]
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
   * Debt a new entry is booked on
   */
  debtId?: string | null
  /**
   * Whether to confirm an entry dated in the past, because it becomes a record instead of a planned payment
   */
  warnIfPast?: boolean
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()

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
}

const state = reactive<FormState>(blank())

/**
 * Amounts of the edited record as we filled them in. An amount the user leaves as it is keeps all its decimals
 */
const filled = ref<{ amount: string | null; toAmount: string | null }>({
  amount: null,
  toAmount: null,
})

const transfer = computed(() => state.kind === 'transfer')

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
  const from = accountsById.value.get(state.accountId)
  const to = accountsById.value.get(state.toAccountId)
  return (
    transfer.value &&
    Boolean(from && to) &&
    from!.currency !== to!.currency &&
    !editingPlanned.value &&
    (Boolean(props.record) || !planning.value)
  )
})

const main = useMainCurrency(() => props.walletId)

/**
 * Get the stored rate between the two accounts of the transfer, rounded to 2 decimals. The form starts from it
 */
function storedRate(): number | null {
  const from = accountsById.value.get(state.accountId)
  const to = accountsById.value.get(state.toAccountId)
  if (!from || !to || !main.value) {
    return null
  }
  return rateBetween(rateInMain(from, main.value), rateInMain(to, main.value))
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
      amount: accountsById.value.get(state.accountId)?.decimals ?? 2,
      toAmount: accountsById.value.get(state.toAccountId)?.decimals ?? 2,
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
 */
const transferItems = computed(() => [
  ...accountItems.value,
  { value: OUTSIDE, label: t('general.outside') },
])
const recurringItems = computed(
  () =>
    [
      {
        value: 'off',
        label: t('components.recordFormModal.oneTime'),
        disabled: lockedRecurring.value && state.recurring,
      },
      {
        value: 'on',
        label: t('components.recordFormModal.recurring'),
        disabled: lockedRecurring.value && !state.recurring,
      },
    ] satisfies TabsItem[],
)
const kindItems = computed(() =>
  onDebt.value
    ? ([
        {
          value: 'income',
          label: t('pages.wallets-walletId-debts.borrowed'),
        },
        {
          value: 'expense',
          label: t('pages.wallets-walletId-debts.lent'),
        },
      ] as const)
    : ([
        {
          value: 'income',
          label: t('components.recordFormModal.kinds.income'),
        },
        {
          value: 'expense',
          label: t('components.recordFormModal.kinds.expense'),
        },
        {
          value: 'transfer',
          label: t('components.recordFormModal.kinds.transfer'),
        },
      ] as const),
)
const isRecurring = computed({
  get: () => (state.recurring ? 'on' : 'off'),
  set: (v) => {
    state.recurring = v === 'on'
  },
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
      // a recurring payment needs a description, its name in the list
      payee: onNewDebt.value
        ? coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          )
        : coercedString,
      description: state.recurring
        ? coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          )
        : coercedString,
      // empty keeps the start date of an edited planned payment
      datetime: editingPlanned.value
        ? coercedString
        : coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          ),
      labelIds: z.array(z.string()),
      autoValidate: z.boolean(),
      recurring: z.boolean(),
      kind: z.enum(['income', 'expense', 'transfer']),
      debtId: z.string().nullable(),
    })
    .refine(() => !choosingRecurrence.value || rule.value !== null, {
      error: t('validation.nonempty'),
      path: ['recurrence'],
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
    ),
)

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
  return {
    kind: props.createTransfer ? 'transfer' : 'expense',
    amount: null,
    toAmount: null,
    rate: null,
    accountId: props.accounts[0]?.id ?? '',
    toAccountId: props.accounts[1]?.id ?? OUTSIDE,
    categoryId: null,
    recurring: false,
    recurrence: null,
    keptRule: null,
    autoValidate: false,
    payee: debt?.payee ?? '',
    description: debt?.description ?? '',
    datetime: localInput(DateTime.now()),
    labelIds: [],
    debtId: props.newDebt ? NEW_DEBT : (props.debtId ?? null),
  }
}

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
  state.categoryId = source.categoryId
  state.payee = source.payee ?? ''
  state.description = source.description ?? ''
  state.labelIds = source.labels.map((label) => label.id)
  state.debtId = source.debtId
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
  state.labelIds.push(id)
}

watch(open, () => {
  Object.assign(state, blank())
  filled.value = { amount: null, toAmount: null }
  newLabels.value = []
  filling.value = false
  startDateError.value = undefined

  const planned = props.planned
  if (planned) {
    fill({ ...planned, labels: props.plannedLabels ?? [] })
    state.recurring = planned.recurrenceRule !== null
    keepRule(planned)
    state.autoValidate = planned.autoValidate
    // empty keeps the start date. the current one shows as placeholder
    state.datetime = ''
    resetExchange()
    return
  }

  const occurrence = props.occurrence
  if (occurrence) {
    fill({ ...occurrence.planned, labels: props.plannedLabels ?? [] })
    state.recurring = occurrence.planned.recurrenceRule !== null
    keepRule(occurrence.planned)
    state.autoValidate = occurrence.planned.autoValidate
    state.datetime = localInput(DateTime.fromJSDate(occurrence.date))
    resetExchange()
    return
  }

  const record = props.record
  if (!record) {
    resetExchange()
    return
  }
  if (!record.transferId) {
    fillRecord(record, null)
    return
  }
  // the other account of a transfer record is on its other half
  filling.value = true
  // a record with a transferId is always a transfer. we show the transfer layout while the pair loads
  state.kind = 'transfer'
  void loadRecordPair(record)
    .then((pair) => {
      if (props.record === record) {
        fillRecord(record, pair)
      }
    })
    .finally(() => {
      if (props.record === record) {
        filling.value = false
      }
    })
})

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

function recurrenceText() {
  if (!state.recurring) {
    return t('components.recordFormModal.oneTime')
  }
  if (state.recurrence) {
    return describeRecurrence(state.recurrence, startDate.value, zone.value)
  }
  if (state.keptRule) {
    return state.keptRule
  }
  return t('components.recordFormModal.chooseRecurrence')
}

function chooseRecurrence(recurrence: Recurrence) {
  state.recurrence = recurrence
  state.keptRule = null
}

const busy = ref(false)
const confirmingDelete = ref(false)
const confirmingPast = ref(false)
const confirmingCounted = ref(false)
const pickingDebt = ref(false)
const pickingFrom = ref(false)
const pickingTo = ref(false)
const pickingRecurrence = ref(false)
useModalHistory(confirmingDelete)
useModalHistory(confirmingPast)
useModalHistory(confirmingCounted)
useModalHistory(pickingDebt)
const debtSearch = ref('')
const startDateError = ref<string | undefined>()
const form = useTemplateRef('form')

/**
 * Get the validation error of a field set through a picker. The pickers aren't `UFormField`s, so they show it in a tooltip
 */
function pickerError(
  name: 'accountId' | 'toAccountId' | 'categoryId' | 'rate',
): string | undefined {
  return form.value?.getErrors(name)[0]?.message
}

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

function chooseDebt(id: string) {
  state.debtId = id
  pickingDebt.value = false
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
  return accountsById.value.get(id)?.name ?? t('general.choose')
}

function chooseFrom(id: string) {
  state.accountId = id
  resetExchange()
  pickingFrom.value = false
  form.value?.clear('accountId')
  // a new source account may fix the same-account error
  form.value?.clear('toAccountId')
}

function chooseTo(id: string) {
  state.toAccountId = id
  resetExchange()
  pickingTo.value = false
  form.value?.clear('toAccountId')
}

function chooseCategory(category: CategoryNode) {
  state.categoryId = category.id
  pickingTo.value = false
  form.value?.clear('categoryId')
}

const shownDebts = computed(() =>
  props.debts.filter((debt) =>
    matchesSearch(debtSearch.value, [debt.payee, debt.description]),
  ),
)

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
      : toMoney(text, accountsById.value.get(accountId)?.decimals)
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

const sides = computed(() => {
  if (!transfer.value) {
    return { accountId: state.accountId, toAccountId: null, value: value.value }
  }
  if (state.accountId === OUTSIDE) {
    return {
      accountId: state.toAccountId,
      toAccountId: null,
      value: negateMoney(value.value),
    }
  }
  if (state.toAccountId === OUTSIDE) {
    return { accountId: state.accountId, toAccountId: null, value: value.value }
  }
  return {
    accountId: state.accountId,
    toAccountId: state.toAccountId,
    value: value.value,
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
    value: sides.value.value,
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
    // a one-time planned payment may have no description
    name: state.description || t('components.plannedItem.unnamed'),
    value: sides.value.value,
    payee: state.payee || null,
    description: state.description || null,
    startDate: startDate.value,
    recurrenceRule: state.recurring ? rule.value : null,
    autoValidate: state.recurring && state.autoValidate,
  }
}

/**
 * Whether saving asks the user if the account's balance already counts the new debt. Only asked on the debts page
 */
const askingCounted = computed(
  () => Boolean(props.newDebt) && onNewDebt.value && !planning.value,
)

async function onSubmit() {
  // a past date stores a record instead of the planned payment
  if (props.warnIfPast && !planning.value) {
    confirmingPast.value = true
    return
  }
  if (askingCounted.value) {
    confirmingCounted.value = true
    return
  }
  await save(false)
}

async function save(alreadyCounted: boolean) {
  if (busy.value) {
    return
  }
  busy.value = true
  startDateError.value = undefined
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await store(alreadyCounted)
    confirmingPast.value = false
    confirmingCounted.value = false
    open.value = false
  } catch (e) {
    if (e instanceof StartDateError) {
      // the toast explains, because the explanation is too long for the field
      startDateError.value = t('components.recordFormModal.badStartDate')
      toast.add({
        title: t('components.recordFormModal.badStartDateTitle'),
        description: t('components.recordFormModal.badStartDateHelp'),
        color: 'error',
      })
      return
    }
    failed(t('components.recordFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}

async function store(alreadyCounted: boolean) {
  const record = props.record
  await db.transaction(async (tx) => {
    await insertLabels(
      tx,
      props.walletId,
      newLabels.value.filter((label) => state.labelIds.includes(label.id)),
    )
    await write(tx, alreadyCounted)
  })
  if (props.occurrence || record?.plannedId) {
    await syncSchedule()
  }
  if (record) {
    await offerSamePayee(record)
  }
}

async function write(tx: LocalTx, alreadyCounted: boolean) {
  const link = onNewDebt.value
    ? { payee: state.payee, description: state.description || null }
    : debtLink.value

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
      toValue: toValue.value,
    })
    return
  }

  if (props.record) {
    const record = props.record
    const fields = recordFields()
    const links = {
      debtId: await linkDebt(tx, props.walletId, link),
      toAccountId: sides.value.toAccountId,
      toValue: toValue.value,
    }
    // the record becomes the first occurrence of a new planned payment
    if (!record.plannedId && state.recurring) {
      await writeRecordAndMakeRecurring(tx, record, fields, links, {
        name: state.description || t('components.plannedItem.unnamed'),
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
      alreadyCounted,
    )
    return
  }
  const fields = recordFields()
  if (transfer.value && sides.value.toAccountId) {
    await insertTransfer(tx, fields, sides.value.toAccountId, {
      toValue: toValue.value,
    })
    return
  }
  await insertRecord(tx, fields)
}

/**
 * Offer to move the other records of the payee of `before` to the category the edit gave it
 */
async function offerSamePayee(before: schema.Record) {
  const { record, ids } = await samePayeeRecords(db, props.walletId, before.id)
  const count = ids.length
  if (!record || record.categoryId === before.categoryId || count === 0) {
    return
  }
  toast.add({
    title: t(
      'general.samePayee',
      {
        count,
        payee: record.payee ?? record.description,
        category: categoriesById.value.get(record.categoryId!)?.name,
      },
      count,
    ),
    close: false,
    actions: [
      {
        label: t('general.acceptSamePayee'),
        onClick: () =>
          db
            .transaction((tx) =>
              moveSamePayee(tx, props.walletId, record.id, record.categoryId!),
            )
            .catch((e) => failed(t('components.recordFormModal.failed'), e)),
      },
      {
        label: t('general.declineSamePayee'),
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
    name: planned.name,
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
    }
    confirmingDelete.value = false
    open.value = false
  } catch (e) {
    failed(t('components.recordFormModal.deleteFailed'), e)
  } finally {
    busy.value = false
  }
}

const title = computed(() => {
  if (props.planned) {
    return t('components.recordFormModal.editPlanned')
  }
  if (props.occurrence) {
    return t('components.recordFormModal.validate')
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

// a media query can't read a `var()`, so we resolve the `md` breakpoint from the root element, where `main.css` exposes it
const md = useMediaQuery(
  () =>
    `(min-width: ${getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-md')})`,
)

const currency = computed(
  () =>
    accountsById.value.get(
      state.accountId === OUTSIDE ? state.toAccountId : state.accountId,
    )?.currency,
)

const toCurrency = computed(
  () => accountsById.value.get(state.toAccountId)?.currency,
)

// defaults to the same color as the transfers category
const accentColor = computed(
  () => accountsById.value.get(state.accountId)?.color || '#206270',
)

const safeBg = computed(() =>
  adjustBackgroundColor(accentColor.value, 0.15, 0.25),
)

const controlsColor = computed(() => getControlColors(safeBg.value, 0.05, 2))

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
    if (kind !== 'transfer' && state.accountId === OUTSIDE) {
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
    :ui="{ content: 'pt-0', body: 'p-0! pb-[env(safe-area-inset-bottom)]!' }"
  >
    <template #body>
      <UForm
        ref="form"
        :schema="formSchema"
        :state="state"
        class="relative flex min-h-full flex-col"
        @submit="onSubmit"
      >
        <div
          class="transition"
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
            class="h-[env(safe-area-inset-top)]"
            :style="{ backgroundColor: controlsColor.darker }"
          />
          <!-- kind -->
          <ul class="flex w-full font-medium">
            <li
              v-for="kind in kindItems"
              :key="kind.value"
              class="flex grow basis-0 first:md:[&>label]:rounded-tl-lg last:md:[&>label]:rounded-tr-lg"
            >
              <UTooltip
                arrow
                :content="{ side: 'bottom' }"
                :text="$t('components.recordFormModal.kind')"
              >
                <!-- focus the amount on pointer press only, so keyboard users can keep using the arrow keys -->
                <label
                  class="flex h-12 grow cursor-pointer items-center justify-center outline-current/50 transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2"
                  :style="{
                    backgroundColor:
                      state.kind !== kind.value
                        ? controlsColor.darker
                        : undefined,
                  }"
                  @pointerup="focusAmount"
                >
                  <input
                    class="sr-only"
                    v-model="state.kind"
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
              <input
                ref="amountInput"
                class="min-w-0 grow [appearance:textfield] border-0 border-b-2 border-transparent bg-transparent text-end focus:border-current/50 focus:ring-0 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                :class="exchanging ? 'px-1' : 'ps-2 pe-[15%]'"
                :style="{ fontSize: `${fontSize}px` }"
                :aria-label="$t('general.amount')"
                id="amount"
                name="amount"
                v-model="state.amount"
                type="text"
                @input="
                  editExchange(
                    'amount',
                    ($event.target as HTMLInputElement).value,
                  )
                "
                inputmode="decimal"
                placeholder="0"
              />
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
                    :aria-label="$t('components.recordFormModal.transferRate')"
                    class="w-26 border-0 border-b-2 border-transparent bg-transparent p-0 text-center text-base focus:border-current/50 focus:ring-0 focus:outline-none"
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
                <input
                  ref="toAmountInput"
                  id="toAmount"
                  name="toAmount"
                  v-model="state.toAmount"
                  type="text"
                  inputmode="numeric"
                  placeholder="0"
                  :aria-label="$t('components.recordFormModal.toAmount')"
                  class="min-w-0 grow [appearance:textfield] border-0 border-b-2 border-transparent bg-transparent px-1 text-end focus:border-current/50 focus:ring-0 focus:outline-none"
                  :style="{ fontSize: `${toFontSize}px` }"
                  @input="
                    editExchange(
                      'toAmount',
                      ($event.target as HTMLInputElement).value,
                    )
                  "
                />
              </div>
            </template>
          </div>

          <ul class="flex w-full">
            <!-- account / from account -->
            <li class="flex grow basis-0">
              <UPopover
                v-model:open="pickingFrom"
                arrow
                :content="{ align: 'center' }"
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
                    class="flex h-14 w-full cursor-pointer flex-col items-center justify-center text-center outline-current/50 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
                    :style="{
                      backgroundColor: controlsColor.lighter,
                    }"
                  >
                    <span class="text-sm opacity-75">{{
                      transfer
                        ? $t(
                            `components.recordFormModal.${leftPays ? 'fromAccount' : 'toAccount'}`,
                          )
                        : $t('general.account')
                    }}</span>
                    <span class="text-medium">{{
                      sideName(state.accountId)
                    }}</span>
                  </button>
                </UTooltip>
                <template #content>
                  <ul class="max-h-[50vh] w-56 overflow-y-auto p-1">
                    <li
                      v-for="item of transfer ? transferItems : accountItems"
                      :key="item.value"
                    >
                      <button
                        type="button"
                        class="hover:bg-elevated w-full rounded-md p-2 text-start"
                        :class="{
                          'bg-elevated font-medium':
                            item.value === state.accountId,
                        }"
                        @click="chooseFrom(item.value)"
                      >
                        {{ item.label }}
                      </button>
                    </li>
                  </ul>
                </template>
              </UPopover>
            </li>
            <!-- category / to account -->
            <li class="flex grow basis-0" v-if="!onDebt">
              <UPopover
                v-model:open="pickingTo"
                arrow
                :content="{ align: 'center' }"
              >
                <UTooltip
                  :open="!pickingTo && Boolean(toError)"
                  :text="toError"
                  arrow
                  :ui="errorTooltipUi"
                  :content="{ side: 'top' }"
                >
                  <button
                    type="button"
                    class="flex h-14 w-full cursor-pointer flex-col items-center justify-center text-center outline-current/50 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2"
                    :style="{
                      backgroundColor: controlsColor.lighter,
                    }"
                  >
                    <span class="text-sm opacity-75">{{
                      transfer
                        ? $t(
                            `components.recordFormModal.${leftPays ? 'toAccount' : 'fromAccount'}`,
                          )
                        : $t('components.recordFormModal.category')
                    }}</span>
                    <span class="text-medium">{{
                      transfer
                        ? sideName(state.toAccountId)
                        : (categoriesById.get(state.categoryId ?? '')?.name ??
                          $t('general.choose'))
                    }}</span>
                  </button>
                </UTooltip>
                <template #content>
                  <ul
                    v-if="transfer"
                    class="max-h-[50vh] w-56 overflow-y-auto p-1"
                  >
                    <li v-for="item of transferItems" :key="item.value">
                      <button
                        type="button"
                        class="hover:bg-elevated w-full rounded-md p-2 text-start"
                        :class="{
                          'bg-elevated font-medium':
                            item.value === state.toAccountId,
                        }"
                        @click="chooseTo(item.value)"
                      >
                        {{ item.label }}
                      </button>
                    </li>
                  </ul>
                  <div v-else class="max-h-[50vh] w-72 overflow-y-auto p-2">
                    <CategoryTree
                      selectable
                      :categories="chosenCategories"
                      @select="chooseCategory"
                    />
                  </div>
                </template>
              </UPopover>
            </li>
          </ul>
        </div>

        <!-- elements that have standard padding -->
        <div class="flex grow flex-col p-4 sm:p-6">
          <!-- UTabs has no disabled prop, so lockedRecurring disables the other tab in recurringItems -->
          <UTabs
            color="secondary"
            :content="false"
            v-model="isRecurring"
            :items="recurringItems"
            class="w-full"
          />

          <UFormField
            :label="$t('general.description')"
            :required="state.recurring"
            name="description"
            class="mt-2"
          >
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
            :label="$t('general.payee')"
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

          <UFormField
            :required="!editingPlanned"
            :label="
              planning && !recordOfPlanned
                ? $t('components.recordFormModal.startDate')
                : $t('components.recordFormModal.datetime')
            "
            :description="
              editingPlanned
                ? $t('components.recordFormModal.startDateHelp')
                : undefined
            "
            :error="startDateError"
            name="datetime"
            class="mt-2"
          >
            <UInput
              v-model="state.datetime"
              type="datetime-local"
              :placeholder="
                planned
                  ? localInput(DateTime.fromJSDate(planned.startDate))
                  : ''
              "
            />
          </UFormField>

          <UFormField
            :required="choosingRecurrence"
            :label="$t('components.recordFormModal.recurrence')"
            name="recurrence"
            class="mt-2"
          >
            <template v-if="recordOfPlanned" #description>
              <i18n-t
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
            <div v-if="!recordOfPlanned" class="flex items-center gap-4">
              <!-- no colour transition: the disabled opacity switches at once, so a fading colour would flash -->
              <UButton
                type="button"
                color="neutral"
                variant="outline"
                trailing-icon="i-material-symbols-keyboard-arrow-down-rounded"
                :disabled="!choosingRecurrence"
                class="min-w-0 flex-1 transition-none"
                :ui="{ label: 'truncate', trailingIcon: 'ms-auto' }"
                @click="pickingRecurrence = true"
              >
                {{ recurrenceText() }}
              </UButton>
              <RecordRecurrenceModal
                v-model:open="pickingRecurrence"
                :recurrence="state.recurrence"
                :start="startDate"
                :zone="zone"
                @choose="chooseRecurrence"
              />
              <UCheckbox
                :disabled="!state.recurring"
                v-model="state.autoValidate"
                size="xl"
                :label="$t('components.recordFormModal.autoValidate')"
                class="shrink-0"
              />
            </div>
          </UFormField>

          <UFormField
            :label="$t('general.labels')"
            name="labelIds"
            class="mt-2"
          >
            <LabelPicker
              v-model="state.labelIds"
              :labels="pickableLabels"
              @create="addLabel"
              class="w-full"
              :placeholder="$t('general.choose')"
            />
          </UFormField>

          <!-- debt controls -->
          <div class="mt-4 flex gap-2">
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
                @click="pickingDebt = true"
                :disabled="transfer"
              >
                {{ debtLabel }}
              </UButton>
            </UTooltip>

            <IconButton
              v-if="onDebt"
              type="button"
              :label="$t('components.recordFormModal.unlinkDebt')"
              square
              icon="material-symbols:close-rounded"
              color="neutral"
              variant="soft"
              @click="state.debtId = null"
              :disabled="transfer"
            />
          </div>

          <!-- modal actions -->
          <div
            class="sticky bottom-4 mt-auto flex justify-between gap-2 pt-6 sm:bottom-6"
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
              :label="$t('components.recordFormModal.delete')"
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
    v-model:open="pickingDebt"
    :title="$t('components.recordFormModal.linkDebt')"
  >
    <template #body>
      <UInput
        v-model="debtSearch"
        icon="material-symbols:search-rounded"
        :placeholder="$t('general.search')"
        class="w-full"
      />
      <ul class="mt-2 max-h-80 w-full overflow-y-auto">
        <li v-for="debt of shownDebts" :key="debt.id">
          <button
            class="hover:bg-elevated w-full rounded-md p-2 text-start"
            @click="chooseDebt(debt.id)"
          >
            <span class="font-medium">{{ debt.payee }}</span>
            <span v-if="debt.description" class="text-muted italic">
              "{{ debt.description }}"</span
            >
          </button>
        </li>
      </ul>
      <!-- no matter if editing a record, planned payment or occurence, you can always link it to a new debt -->
      <UTooltip arrow :text="$t('components.recordFormModal.newDebtTooltip')">
        <UButton
          block
          variant="soft"
          class="mt-2"
          @click="chooseDebt(NEW_DEBT)"
        >
          {{ $t('components.recordFormModal.newDebt') }}
        </UButton>
      </UTooltip>
    </template>
  </UModal>

  <UModal
    v-model:open="confirmingPast"
    :title="$t('components.recordFormModal.pastTitle')"
  >
    <template #body>
      <p>{{ $t('components.recordFormModal.pastWarning') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          block
          variant="soft"
          @click="confirmingPast = false"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton block :loading="busy" @click="save(false)">
          {{ $t('general.confirm') }}
        </UButton>
      </div>
    </template>
  </UModal>

  <UModal
    v-model:open="confirmingCounted"
    :title="$t('components.recordFormModal.countedTitle')"
  >
    <template #body>
      <p>{{ $t('components.recordFormModal.countedQuestion') }}</p>
      <div class="mt-6 flex flex-col gap-2">
        <UTooltip
          arrow
          :text="$t('components.recordFormModal.changeBalanceTooltip')"
        >
          <UButton block :loading="busy" color="secondary" @click="save(false)">
            {{ $t('components.recordFormModal.changeBalance') }}
          </UButton>
        </UTooltip>
        <UTooltip
          arrow
          :text="$t('components.recordFormModal.alreadyCountedTooltip')"
        >
          <UButton block :loading="busy" color="secondary" @click="save(true)">
            {{ $t('components.recordFormModal.alreadyCounted') }}
          </UButton>
        </UTooltip>
        <UButton
          color="neutral"
          block
          variant="soft"
          @click="confirmingCounted = false"
        >
          {{ $t('general.cancel') }}
        </UButton>
      </div>
    </template>
  </UModal>

  <UModal
    v-model:open="confirmingDelete"
    :title="$t('components.recordFormModal.delete')"
  >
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
          {{ $t('components.recordFormModal.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
