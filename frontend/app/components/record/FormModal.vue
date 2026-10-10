<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import {
  type CategoryNode,
  isTransfer,
  recordCategories,
  recordCategory,
  TRANSFERS,
} from '~/lib/categories'
import { createDebt, createDebtRecord } from '~/lib/debts'
import { moneyToNumber, negateMoney, toMoney } from '~/lib/money'
import {
  createPlanned,
  createPlannedWithDebt,
  deletePlanned,
  StartDateError,
  updatePlanned,
  updatePlannedSchedule,
  updateRecordAndMakeRecurring,
  validatePlannedOccurrence,
} from '~/lib/planned'
import {
  createRecord,
  createTransfer,
  deleteRecord,
  loadRecordPair,
  updateRecord,
} from '~/lib/records'
import { RECURRENCES } from '~/lib/recurrence'
import {
  adjustBackgroundColor,
  coercedString,
  getControlColors,
  runAfterRedraw,
  toSRGB,
  useBlackText,
} from '~/utils'
import { type TabsItem } from '@nuxt/ui'

const props = defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
  /**
   * The debts the user can book this on
   */
  debts: schema.Debt[]
  /**
   * The record being edited, or null
   */
  record: schema.Record | null
  /**
   * The labels the edited record carries
   */
  recordLabels: schema.Label[]
  /**
   * The planned payment being edited, or null
   */
  planned?: schema.Planned | null
  /**
   * The labels the edited planned payment carries
   */
  plannedLabels?: schema.Label[]
  /**
   * The occurrence being validated into a record, with the planned payment it belongs to. The form opens filled in with what that planned payment says
   */
  occurrence?: { planned: schema.Planned; date: Date } | null
  /**
   * Whether a new entry is a transfer rather than an ordinary record
   */
  createTransfer?: boolean
  /**
   * Whether a new entry opens a debt, which is how the debts page creates one
   */
  newDebt?: boolean
  /**
   * The debt a new entry is booked on from the start, which is how a debt's own page adds one
   */
  debtId?: string | null
  /**
   * Whether an entry dated now or earlier is confirmed before it is stored, since it becomes an ordinary record rather than the planned payment the user came to create
   */
  warnIfPast?: boolean
}>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()

/**
 * Stands for the other side of a transfer to or from outside the wallet, in place of an account id
 *
 * Not an account and never stored: a transfer with it on one side is one record, or one planned payment, on the account on the other side (docs/decisions.md)
 */
const OUTSIDE = 'outside'

/**
 * Stands for a debt the user has not created yet, in place of a debt id
 */
const NEW_DEBT = 'new'

const categoriesById = computed(
  () => new Map(props.categories.map((category) => [category.id, category])),
)
const accountsById = computed(
  () => new Map(props.accounts.map((account) => [account.id, account])),
)

/**
 * The planned payment this form writes to, which is the one being edited or the one the occurrence belongs to
 */
const schedule = computed(
  () => props.planned ?? props.occurrence?.planned ?? null,
)

/**
 * Whether the form is filling in a record of a planned payment rather than editing the plan itself
 */
const validating = computed(() => Boolean(props.occurrence))

const editingPlanned = computed(() => Boolean(props.planned))

interface FormState {
  kind: 'income' | 'expense' | 'transfer'
  amount: number | null
  accountId: string
  toAccountId: string
  categoryId: string | null
  recurring: boolean
  recurrenceRule: string
  autoValidate: boolean
  payee: string
  description: string
  datetime: string
  labelIds: string[]
  debtId: string | null
}

const state = reactive<FormState>(blank())

const transfer = computed(() => state.kind === 'transfer')

/**
 * The debt this entry is booked on, which fixes its category and its payee
 */
const debtLink = computed(() =>
  transfer.value ? null : (state.debtId ?? null),
)
const onDebt = computed(() => debtLink.value !== null)
const onNewDebt = computed(() => debtLink.value === NEW_DEBT)

/**
 * Whether the entry is a planned payment rather than a record, which a date still to come makes it even when the user did not ask for a schedule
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
 * The accounts a transfer can name on either side, plus somewhere the wallet does not track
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
      },
      {
        value: 'on',
        label: t('components.recordFormModal.recurring'),
      },
    ] satisfies TabsItem[],
)
const labelItems = computed(() =>
  props.labels.map((label) => ({ value: label.id, label: label.name })),
)
const kindItems = computed(() =>
  (onDebt.value
    ? (['income', 'expense'] as const)
    : (['income', 'expense', 'transfer'] as const)
  ).map((kind) => ({
    value: kind,
    label: t(`components.recordFormModal.kinds.${kind}`),
  })),
)
const recurrenceItems = computed(() =>
  RECURRENCES.map((recurrence) => ({
    value: recurrence.rule as string,
    label: t(`components.recordFormModal.recurrences.${recurrence.key}`),
  })),
)

const isRecurring = computed({
  get: () => (state.recurring ? 'on' : 'off'),
  set: (v) => {
    state.recurring = v === 'on'
  },
})

/**
 * The categories the picker offers, which leaves out the one that would make the entry a transfer
 */
const chosenCategories = computed(() => recordCategories(props.categories))

/**
 * The category both halves of a transfer carry, which the user does not choose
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
      // a transfer's category is decided for the user, and so is a debt's, so neither field is shown and nothing is asked of it
      categoryId:
        transfer.value || onDebt.value
          ? z.string().nullable()
          : coercedString.pipe(
              z.string().nonempty({ error: t('validation.nonempty') }),
            ),
      amount: z.coerce.number({ error: t('validation.number') }),
      // the description of a recurring payment is what names it in the list, so it cannot be left out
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
      recurrenceRule: state.recurring
        ? coercedString.pipe(
            z.string().nonempty({ error: t('validation.nonempty') }),
          )
        : coercedString,
      // editing a planned payment leaves the start date empty to keep the one it has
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
    // one check covers both ways a transfer can go nowhere: the same account twice, and outside the wallet on both sides
    .refine(
      (fields) => !transfer.value || fields.accountId !== fields.toAccountId,
      {
        error: t('components.recordFormModal.sameSide'),
        path: ['toAccountId'],
      },
    ),
)

/**
 * A moment as a `datetime-local` input writes it: no zone, no seconds
 */
function localInput(moment: DateTime) {
  return moment
    .set({ second: 0, millisecond: 0 })
    .toISO({ includeOffset: false, suppressSeconds: true })!
}

function blank(): FormState {
  return {
    kind: props.createTransfer ? 'transfer' : 'expense',
    amount: null,
    accountId: props.accounts[0]?.id ?? '',
    toAccountId: props.accounts[1]?.id ?? OUTSIDE,
    categoryId: null,
    recurring: false,
    recurrenceRule: RECURRENCES[2].rule,
    autoValidate: false,
    payee: '',
    description: '',
    datetime: localInput(DateTime.now()),
    labelIds: [],
    debtId: props.newDebt ? NEW_DEBT : (props.debtId ?? null),
  }
}

/**
 * Fill the form from a planned payment, an occurrence of one, or a record
 *
 * A transfer's direction is carried by the two account fields rather than by the kind, so money arriving from outside the wallet opens with "outside" on the side it came from. Everything else takes its sign from the kind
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
    // an outside transfer hangs on the one account it touches, and the sign says which way the money went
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

  state.amount = Math.abs(amount)
  state.categoryId = source.categoryId
  state.payee = source.payee ?? ''
  state.description = source.description ?? ''
  state.labelIds = source.labels.map((label) => label.id)
  state.debtId = source.debtId
}

watch(open, () => {
  Object.assign(state, blank())
  startDateError.value = undefined

  const planned = props.planned
  if (planned) {
    fill({ ...planned, labels: props.plannedLabels ?? [] })
    state.recurring = planned.recurrenceRule !== null
    state.recurrenceRule = planned.recurrenceRule ?? RECURRENCES[2].rule
    state.autoValidate = planned.autoValidate
    // the field starts empty, and what it holds now is only its placeholder, so leaving it alone keeps the start date it has
    state.datetime = ''
    return
  }

  const occurrence = props.occurrence
  if (occurrence) {
    fill({ ...occurrence.planned, labels: props.plannedLabels ?? [] })
    state.recurring = occurrence.planned.recurrenceRule !== null
    state.recurrenceRule =
      occurrence.planned.recurrenceRule ?? RECURRENCES[2].rule
    state.autoValidate = occurrence.planned.autoValidate
    state.datetime = localInput(DateTime.fromJSDate(occurrence.date))
    return
  }

  const record = props.record
  if (record) {
    // a record names the other half of its transfer, where a planned payment names the account the money arrives on, so the half this device holds is what says which account that is
    void loadRecordPair(record).then((pair) => {
      if (props.record !== record) {
        return
      }
      fill({
        ...record,
        toAccountId: pair?.accountId ?? null,
        labels: props.recordLabels,
      })
      state.recurring = record.plannedId !== null
      state.datetime = localInput(DateTime.fromJSDate(record.datetime))
    })
  }
})

/**
 * A record already on a planned payment is recurring and cannot be made one-time again, and a half of a stored transfer pair is edited as the pair it is
 */
const lockedRecurring = computed(() => Boolean(props.record?.plannedId))

/**
 * Whether the planned payment carries a rule this form cannot offer, which it then leaves alone rather than replacing with one it can
 */
const unknownRule = computed(() => {
  const rule = props.planned?.recurrenceRule
  return Boolean(rule) && !RECURRENCES.some((one) => one.rule === rule)
})

const busy = ref(false)
const confirmingDelete = ref(false)
const confirmingPast = ref(false)
const pickingDebt = ref(false)
const pickingFrom = ref(false)
const pickingTo = ref(false)
const debtSearch = ref('')
const startDateError = ref<string | undefined>()

function chooseDebt(id: string) {
  state.debtId = id
  pickingDebt.value = false
}

/**
 * The name of one side of the entry, which is an account unless the money comes from or goes outside the wallet
 */
function sideName(id: string) {
  if (id === OUTSIDE) {
    return t('general.outside')
  }
  return accountsById.value.get(id)?.name ?? t('general.choose')
}

function chooseFrom(id: string) {
  state.accountId = id
  pickingFrom.value = false
}

function chooseTo(id: string) {
  state.toAccountId = id
  pickingTo.value = false
}

function chooseCategory(category: CategoryNode) {
  state.categoryId = category.id
  pickingTo.value = false
}

const shownDebts = computed(() => {
  const needle = debtSearch.value.trim().toLowerCase()
  if (!needle) {
    return props.debts
  }
  return props.debts.filter((debt) =>
    [debt.payee, debt.description]
      .filter(Boolean)
      .some((text) => text!.toLowerCase().includes(needle)),
  )
})

const debtLabel = computed(() => {
  if (onNewDebt.value) {
    return t('components.recordFormModal.newDebt')
  }
  const debt = props.debts.find((one) => one.id === debtLink.value)
  return debt?.payee ?? t('components.recordFormModal.linkDebt')
})

/**
 * The amount as it is stored, which the kind decides the sign of
 *
 * A transfer is stored as money leaving the account it names, so its sign is the same as an expense's
 */
const value = computed(() => {
  if (props.record && transfer.value) {
    // editing one half of a transfer keeps the direction it was stored with, since the sign is what says which half the user opened
    return toMoney(
      moneyToNumber(props.record.value) < 0
        ? -(state.amount ?? 0)
        : (state.amount ?? 0),
    )
  }
  return toMoney(
    state.kind === 'income' ? (state.amount ?? 0) : -(state.amount ?? 0),
  )
})

/**
 * What the record or the planned payment is stored with, once a side of the transfer outside the wallet has decided which account it hangs on
 *
 * Money arriving from somewhere the wallet does not track hangs on the account it lands in, and the sign flips to match
 */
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
    accountId: sides.value.accountId,
    categoryId,
    labelIds: state.labelIds,
    value: sides.value.value,
    payee: state.payee || null,
    description: state.description || null,
    datetime: DateTime.fromISO(state.datetime).toJSDate(),
  }
}

function plannedFields() {
  const categoryId = recordCategory({
    transfer: transfer.value,
    stored: props.planned?.categoryId ?? null,
    transfers: transfersCategory.value,
    chosen: state.categoryId,
  })
  if (!categoryId) {
    throw new Error('No category to store the planned payment under')
  }
  return {
    accountId: sides.value.accountId,
    toAccountId: sides.value.toAccountId,
    categoryId,
    debtId: onNewDebt.value ? null : debtLink.value,
    labelIds: state.labelIds,
    // a one-time planned payment needs no description, and the list names it for the user
    name: state.description || t('components.plannedItem.unnamed'),
    value: sides.value.value,
    payee: state.payee || null,
    description: state.description || null,
    startDate: state.datetime
      ? DateTime.fromISO(state.datetime).toJSDate()
      : (props.planned?.startDate ?? new Date()),
    recurrenceRule: state.recurring ? state.recurrenceRule : null,
    autoValidate: state.recurring && state.autoValidate,
  }
}

async function onSubmit() {
  // the user came to plan a payment and entered a date that has passed, so what they are about to store is an ordinary record
  if (props.warnIfPast && !planning.value && !confirmingPast.value) {
    confirmingPast.value = true
    return
  }
  if (busy.value) {
    return
  }
  busy.value = true
  startDateError.value = undefined
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await store()
    confirmingPast.value = false
    open.value = false
  } catch (e) {
    if (e instanceof StartDateError) {
      // the explanation is too long for the field, so the field says it is invalid and the toast says why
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

async function store() {
  if (props.planned) {
    await updatePlanned(props.planned, plannedFields())
    return
  }

  if (props.occurrence) {
    await validatePlannedOccurrence(
      props.occurrence.planned,
      props.occurrence.date,
      recordFields(),
      sides.value.toAccountId,
    )
    await syncSchedule()
    return
  }

  if (props.record) {
    const fields = recordFields()
    const links = {
      debtId: debtLink.value,
      toAccountId: sides.value.toAccountId,
    }
    // the record stays as it is and becomes the first thing a new planned payment produced
    if (!props.record.plannedId && state.recurring) {
      await updateRecordAndMakeRecurring(props.record, fields, links, {
        name: state.description || t('components.plannedItem.unnamed'),
        recurrenceRule: state.recurrenceRule,
        autoValidate: state.autoValidate,
      })
      return
    }
    await updateRecord(props.record, fields, links)
    if (props.record.plannedId) {
      await syncSchedule()
    }
    return
  }

  if (planning.value) {
    if (onNewDebt.value) {
      await createPlannedWithDebt(props.walletId, plannedFields(), {
        payee: state.payee,
        description: state.description || null,
      })
      return
    }
    await createPlanned(plannedFields())
    return
  }

  const fields = recordFields()
  const debt = props.debts.find((one) => one.id === debtLink.value)
  if (debt) {
    await createDebtRecord(debt, {
      accountId: fields.accountId,
      labelIds: fields.labelIds,
      value: fields.value,
      description: fields.description,
      datetime: fields.datetime,
    })
    return
  }
  if (onNewDebt.value) {
    await createDebt(
      props.walletId,
      { payee: state.payee, description: state.description || null },
      {
        accountId: fields.accountId,
        labelIds: fields.labelIds,
        value: fields.value,
        description: fields.description,
        datetime: fields.datetime,
      },
    )
    return
  }
  if (transfer.value && sides.value.toAccountId) {
    await createTransfer(fields, sides.value.toAccountId)
    return
  }
  await createRecord(fields)
}

/**
 * Write the schedule back to the planned payment behind this record, which is where a change to the recurrence or to auto-validation belongs
 */
async function syncSchedule() {
  const planned = schedule.value
  if (!planned) {
    return
  }
  const rule = state.recurring ? state.recurrenceRule : planned.recurrenceRule
  if (
    rule === planned.recurrenceRule &&
    state.autoValidate === planned.autoValidate
  ) {
    return
  }
  await updatePlannedSchedule(planned, {
    name: planned.name,
    recurrenceRule: rule,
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
    return t('general.editRecord')
  }
  if (props.newDebt) {
    return t('general.createDebt')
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

// defaults to the same color as the transfers category
const accentColor = computed(
  () => accountsById.value.get(state.accountId)?.color || '#206270',
)

const safeBg = computed(() =>
  adjustBackgroundColor(accentColor.value, 0.15, 0.25),
)

const controlsColor = computed(() => getControlColors(safeBg.value, 0.05, 2))

const blackText = computed(() => useBlackText(safeBg.value))

const amountInput = useTemplateRef('amountInput')

const amountText = computed(() => String(state.amount ?? ''))

const { fontSize } = useAutoFitFontSize({
  target: amountInput,
  text: amountText,
  max: 80,
  min: 20,
})

function focusAmount() {
  runAfterRedraw().then(() => amountInput.value?.focus())
}

// if switching back to income/expense but account is still outside, reuse default account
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
    :ui="{ body: 'p-0!' }"
  >
    <template #body>
      <UForm :schema="formSchema" :state="state" @submit="onSubmit">
        <div
          class="transition"
          :class="[blackText ? 'text-black' : 'text-white']"
          :style="{
            backgroundColor: toSRGB(safeBg),
          }"
        >
          <!--- kind -->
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
                <!-- we move focus to the amount on a pointer press only, since a keyboard user picks the kind with the arrow keys and has to keep the focus on the radio to carry on choosing -->
                <label
                  class="flex h-12 grow cursor-pointer items-center justify-center outline-current/50 transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2"
                  :style="{
                    backgroundColor:
                      state.kind === kind.value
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

          <div class="my-12 flex h-24 w-full items-center gap-2 px-8 font-bold">
            <label for="amount" :style="{ fontSize: `${fontSize}px` }">{{
              state.kind === 'income' ? '+' : '-'
            }}</label>
            <input
              ref="amountInput"
              class="min-w-0 grow [appearance:textfield] border-0 border-b-2 border-transparent pr-[15%] pl-2 text-right focus:border-current/50 focus:ring-0 focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              :style="{ fontSize: `${fontSize}px` }"
              :aria-label="$t('general.amount')"
              id="amount"
              name="amount"
              v-model="state.amount"
              type="number"
              step="0.01"
              placeholder="0"
              autofocus
            />
            <label for="amount" class="text-3xl">{{ currency }}</label>
          </div>

          <ul class="flex w-full">
            <!--- account / from account -->
            <li class="flex grow basis-0">
              <UPopover
                v-model:open="pickingFrom"
                arrow
                :content="{ align: 'center' }"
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
                      ? $t('components.recordFormModal.fromAccount')
                      : $t('general.account')
                  }}</span>
                  <span class="text-medium">{{
                    sideName(state.accountId)
                  }}</span>
                </button>
                <template #content>
                  <ul class="max-h-[50vh] w-56 overflow-y-auto p-1">
                    <li
                      v-for="item of transfer ? transferItems : accountItems"
                      :key="item.value"
                    >
                      <button
                        type="button"
                        class="hover:bg-elevated w-full rounded-md p-2 text-left"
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
            <!-- category / to account-->
            <li class="flex grow basis-0" v-if="!onDebt">
              <UPopover
                v-model:open="pickingTo"
                arrow
                :content="{ align: 'center' }"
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
                      ? $t('components.recordFormModal.toAccount')
                      : $t('components.recordFormModal.category')
                  }}</span>
                  <span class="text-medium">{{
                    transfer
                      ? sideName(state.toAccountId)
                      : (categoriesById.get(state.categoryId ?? '')?.name ??
                        $t('general.choose'))
                  }}</span>
                </button>
                <template #content>
                  <ul
                    v-if="transfer"
                    class="max-h-[50vh] w-56 overflow-y-auto p-1"
                  >
                    <li v-for="item of transferItems" :key="item.value">
                      <button
                        type="button"
                        class="hover:bg-elevated w-full rounded-md p-2 text-left"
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
        <div class="p-4 sm:p-6">
          <!-- a recurring payment cannot be made one-time again: the records it already produced belong to a schedule -->
          <UTabs
            color="secondary"
            :content="false"
            v-model="isRecurring"
            :items="recurringItems"
            :disabled="lockedRecurring"
            class="w-full"
          />

          <UFormField
            :label="$t('general.description')"
            :required="state.recurring"
            name="description"
            class="mt-2"
          >
            <UInput
              v-model="state.description"
              :placeholder="
                $t('components.recordFormModal.descriptionPlaceholder')
              "
            />
          </UFormField>

          <UFormField
            :label="$t('general.payee')"
            :required="onNewDebt"
            name="payee"
            class="mt-2"
          >
            <!-- the payee of every record of a debt is the debt's, so it is the debt that names it -->
            <UInput
              v-model="state.payee"
              :disabled="onDebt && !onNewDebt"
              :placeholder="$t('components.recordFormModal.payeePlaceholder')"
            />
          </UFormField>

          <UFormField
            :required="!editingPlanned"
            :label="
              planning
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

          <div class="flex gap-2">
            <UFormField
              required
              :label="$t('components.recordFormModal.recurrence')"
              name="recurrenceRule"
              class="mt-2"
            >
              <USelect
                v-model="state.recurrenceRule"
                :items="recurrenceItems"
                :disabled="unknownRule || !state.recurring"
              />
            </UFormField>

            <!-- TODO: make it a checkbox -->
            <UFormField
              :label="$t('components.recordFormModal.autoValidate')"
              name="autoValidate"
              class="mt-2"
            >
              <USwitch
                :disabled="!state.recurring"
                v-model="state.autoValidate"
              />
            </UFormField>
          </div>

          <!-- TODO: turn into a searchable multi-select -->
          <UFormField
            v-if="labels.length > 0"
            :label="$t('general.labels')"
            name="labelIds"
            class="mt-2"
          >
            <UCheckboxGroup v-model="state.labelIds" :items="labelItems" />
          </UFormField>

          <div v-if="!transfer" class="mt-4">
            <UButton
              type="button"
              color="neutral"
              variant="soft"
              block
              icon="material-symbols:handshake-outline-rounded"
              @click="pickingDebt = true"
            >
              {{ debtLabel }}
            </UButton>
            <UButton
              v-if="onDebt && !newDebt"
              type="button"
              color="neutral"
              variant="soft"
              block
              class="mt-1"
              @click="state.debtId = null"
            >
              {{ $t('components.recordFormModal.unlinkDebt') }}
            </UButton>
          </div>

          <div class="mt-6 flex gap-2">
            <UButton
              type="button"
              color="neutral"
              block
              variant="soft"
              @click="open = false"
            >
              {{ $t('general.cancel') }}
            </UButton>
            <UButton type="submit" block :loading="busy">
              {{ title }}
            </UButton>
          </div>

          <UButton
            v-if="record || planned"
            type="button"
            color="error"
            variant="soft"
            block
            icon="material-symbols:delete-outline-rounded"
            class="mt-2"
            @click="confirmingDelete = true"
          >
            {{ $t('components.recordFormModal.delete') }}
          </UButton>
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
            class="hover:bg-elevated w-full rounded-md p-2 text-left"
            @click="chooseDebt(debt.id)"
          >
            <span class="font-medium">{{ debt.payee }}</span>
            <span v-if="debt.description" class="text-muted italic">
              "{{ debt.description }}"</span
            >
          </button>
        </li>
      </ul>
      <UButton
        v-if="!record && !planned && !occurrence"
        block
        variant="soft"
        class="mt-2"
        icon="material-symbols:add-rounded"
        @click="chooseDebt(NEW_DEBT)"
      >
        {{ $t('components.recordFormModal.newDebt') }}
      </UButton>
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
        <UButton block :loading="busy" @click="onSubmit">
          {{ $t('general.confirm') }}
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
