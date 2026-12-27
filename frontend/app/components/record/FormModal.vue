<script setup lang="ts">
import type { BudgetWithRules } from '~/lib/budgets'
import { DateTime } from 'luxon'
import * as z from 'zod'
import * as schema from '~/db/schema'
import { isTransfer, recordCategory } from '~/lib/categories'
import { db } from '~/db/database'
import {
  type DebtRecordInput,
  insertDebtWithRecord,
  insertRecordOnDebt,
  insertDebt,
  linkDebt,
} from '~/lib/debts'
import { type Money, moneyText, moneyToNumber, readAmount } from '~/lib/money'
import {
  deletePlanned,
  insertPlanned,
  loadPlannedShares,
  type PlannedInput,
  StartDateError,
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
  type RecordShare,
  writeRecord,
} from '~/lib/records'
import { occurrenceId } from '~/lib/recurrence'
import { coercedString, runAfterRedraw, toSRGB } from '~/utils'
import type { LocalTx } from '~/sync/store'
import { closeTip, triggerTip } from '~/lib/tips'
import type { PaymentReview } from '~/lib/payments'
import {
  type FormState,
  localInput,
  NEW_DEBT,
  OUTSIDE,
  type RecordFormProps,
} from '~/composables/recordForm/state'
import { useAccounts } from '~/composables/recordForm/useAccounts'
import { usePeer } from '~/composables/recordForm/usePeer'
import { useSchedule } from '~/composables/recordForm/useSchedule'
import { useAmounts } from '~/composables/recordForm/useAmounts'
import { useDebtLink } from '~/composables/recordForm/useDebtLink'
import { emptyShare, useShares } from '~/composables/recordForm/useShares'
import { useLabels } from '~/composables/recordForm/useLabels'
import { unsigned } from '~/composables/recordForm/movedParts'
import { useMovedParts } from '~/composables/recordForm/useMovedParts'
import { useSamePayeeOffer } from '~/composables/recordForm/useSamePayeeOffer'
import { useFormColors } from '~/composables/recordForm/useFormColors'

const props = defineProps<RecordFormProps>()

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
// true while we ask the user to confirm closing without saving
const discarding = ref(false)
/**
 * `open`, for every way the user can close the form. Once they moved a part of the record, we ask first, because the move is only stored on save
 */
const shown = computed({
  get: () => open.value,
  set: (value) => {
    if (value || moved.parts.length === 0) {
      open.value = value
    } else if (!busy.value) {
      discarding.value = true
    }
  },
})
useModalHistory(shown)
useModalHistory(discarding)

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()
const suggestPayments = usePaymentsTip()
const route = useRoute()
const md = useBreakpoint('md')

const state = reactive<FormState>(blank())

const accounts = useAccounts(props)
const peer = usePeer(accounts)
const schedule = useSchedule(props, state, open)
const amounts = useAmounts(props, state, { accounts, peer, schedule })
const debt = useDebtLink(props, state, { amounts, schedule })
const shares = useShares(props, state, { accounts, amounts, debt })
const moved = useMovedParts(props, state, { accounts, amounts, debt, shares })
const labels = useLabels(props, state)
const offerSamePayee = useSamePayeeOffer(props, state, { accounts, debt })
const colors = useFormColors(
  open,
  computed(() => !md.value),
  state,
  accounts,
)

const form = useRevalidatedForm(state)

const formSchema = computed(() =>
  [
    ...schedule.refinements,
    ...amounts.refinements,
    ...shares.refinements,
  ].reduce(
    (rules, { check, error, path }) =>
      rules.refine((fields) => check(fields as unknown as FormState), {
        error,
        path,
      }),
    z.object({
      accountId: coercedString.pipe(
        z.string().nonempty({ error: t('validation.nonempty') }),
      ),
      // blank is zero
      amount: coercedString.pipe(
        z.string().refine((text) => text === '' || readAmount(text) !== null, {
          error: t('validation.number'),
        }),
      ),
      ...amounts.fields,
      ...debt.fields,
      ...schedule.fields,
      description: coercedString,
      labelIds: z.array(z.string()),
      autoValidate: z.boolean(),
      recurring: z.boolean(),
      kind: z.enum(['income', 'expense', 'transfer']),
      debtId: z.string().nullable(),
    }),
  ),
)

/**
 * Get the validation error of a field set through a picker. The pickers aren't `UFormField`s, so they show it in a tooltip
 */
function pickerError(
  name: 'accountId' | 'toAccountId' | 'categoryId' | 'rate',
): string | undefined {
  return form.value?.getErrors(name)[0]?.message
}

function clearErrors(...names: string[]) {
  for (const name of names) {
    form.value?.clear(name)
  }
}

const amountsSection = useTemplateRef('amountsSection')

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
    shares: props.withShare ? [emptyShare(props.withShare)] : [],
  }
}

/**
 * Whether the form still waits for the values of the edited record
 */
const filling = ref(false)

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
    accounts.categoriesById.get(source.categoryId),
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
  amounts.filled = { amount: state.amount, toAmount: null }
  // the picker doesn't offer the transfers category, so a transfer switched to income or expense starts without one
  state.categoryId =
    source.categoryId === accounts.transfersCategory ? null : source.categoryId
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
    amounts.filled = { amount: state.amount, toAmount: null }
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
    amounts.filled = { amount: state.amount, toAmount: null }
  }
}

function fillRecord(record: schema.Record, pair: schema.Record | null) {
  fill({
    ...record,
    toAccountId: pair?.accountId ?? null,
    labels: props.recordLabels,
  })
  state.recurring = record.plannedId !== null
  state.datetime = localInput(DateTime.fromJSDate(record.datetime))
  amounts.fillPair(pair)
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
    .then((stored) => {
      if (props.record === owner || schedule.schedule === owner) {
        shares.fill(part, stored)
      }
    })
    .finally(() => {
      if (props.record === owner || schedule.schedule === owner) {
        filling.value = false
      }
    })
}

watch(open, () => {
  peer.reset()
  shares.reset()
  moved.reset()
  Object.assign(state, blank())
  amounts.filled = { amount: null, toAmount: null }
  labels.reset()
  filling.value = false
  schedule.startDateError = undefined
  debt.settlingDebt = Boolean(props.settle || props.planRepayment)

  const planned = props.planned
  if (planned) {
    fill({ ...planned, labels: props.plannedLabels ?? [] })
    schedule.keepRule(planned)
    // empty keeps the start date. the current one shows as placeholder
    state.datetime = ''
    amounts.resetExchange()
    loadShares(planned, planned.value, () => loadPlannedShares(planned.id))
    return
  }

  const occurrence = props.occurrence
  if (occurrence) {
    fill({ ...occurrence.planned, labels: props.plannedLabels ?? [] })
    schedule.keepRule(occurrence.planned)
    // validating early records the payment now, since a record can't be in the future
    const now = new Date()
    state.datetime = localInput(
      DateTime.fromJSDate(occurrence.date < now ? occurrence.date : now),
    )
    amounts.resetExchange()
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
    amounts.resetExchange()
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
  void (record.transferId ? loadRecordPair(record) : peer.load(record))
    .then((pair) => {
      if (props.record === record) {
        peer.peer = record.transferId ? null : pair
        fillRecord(record, pair)
      }
    })
    .finally(() => {
      if (props.record === record) {
        filling.value = false
      }
    })
})

function recordFields() {
  const categoryId = recordCategory({
    transfer: amounts.transfer,
    stored: props.record?.categoryId ?? null,
    transfers: accounts.transfersCategory,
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
    accountId: amounts.sides.accountId,
    labelIds: state.labelIds,
    value: shares.part ?? amounts.sides.value,
    description: state.description || null,
    datetime: DateTime.fromISO(state.datetime).toJSDate(),
  }
}

function plannedFields(): Omit<PlannedInput, 'debtId'> {
  // insertPlanned and writePlanned pick the category of a debt
  const categoryId = debt.onDebt
    ? null
    : recordCategory({
        transfer: amounts.transfer,
        stored: props.planned?.categoryId ?? null,
        transfers: accounts.transfersCategory,
        chosen: state.categoryId,
      })
  if (categoryId === undefined) {
    throw new Error('No category to store the planned payment under')
  }
  return {
    accountId: amounts.sides.accountId,
    toAccountId: amounts.sides.toAccountId,
    categoryId,
    labelIds: state.labelIds,
    value: shares.part ?? amounts.sides.value,
    payee: state.payee || null,
    shares: shares.shares!,
    description: state.description || null,
    startDate: schedule.startDate,
    recurrenceRule: state.recurring ? schedule.rule : null,
    autoValidate: state.recurring && state.autoValidate,
  }
}

/**
 * Follow the link to the planned payment of the record, unless moved parts would be lost
 */
function leave(event: Event) {
  if (moved.parts.length > 0) {
    event.preventDefault()
  }
  shown.value = false
}

function discard() {
  discarding.value = false
  open.value = false
}

const movingPart = ref(false)

/**
 * Whether no part of the record can move to another category. Transfers and records on a debt have no category of their own
 */
const moveBlocked = computed(
  () =>
    !filling.value &&
    (amounts.transfer || debt.onDebt || moved.movable === null),
)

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
useModalHistory(confirmingDelete)
useModalHistory(confirmingDateOpen)

async function onSubmit() {
  const fresh = !props.record && !schedule.schedule
  // a past date stores a record instead of the planned payment
  if (fresh && schedule.meantPlanned && !schedule.planning) {
    confirmingDate.value = 'past'
    return
  }
  // a future date plans the record. Choosing a recurrence already says so
  if (
    fresh &&
    !schedule.meantPlanned &&
    schedule.planning &&
    !state.recurring
  ) {
    confirmingDate.value = 'future'
    return
  }
  if (fresh && schedule.outsideBudget) {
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
  schedule.startDateError = undefined
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  // an expense typed by hand, which the Apple Pay actions could have recorded
  const byHand =
    !props.record &&
    !schedule.schedule &&
    !schedule.planning &&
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
      schedule.startDateError = t('components.recordFormSchedule.badStartDate')
      toast.add({
        title: t('components.recordFormModal.badStartDateTitle'),
        description: t('components.recordFormModal.badStartDateHelp'),
        color: 'error',
        icon: 'material-symbols:error-outline-rounded',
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
  const newPlanned = !planned && !occurrence && !record && schedule.planning
  await db.transaction(async (tx) => {
    await labels.store(tx)
    await write(tx)
  })
  if (occurrence || record?.plannedId) {
    await schedule.sync()
  }
  if (record) {
    await peer.offerChange(record.id)
    // a payee the user just spread over several categories has no single one to offer, and the offer would move the new records back
    if (moved.parts.length === 0) {
      await offerSamePayee({ table: 'records', id: record.id }, record)
    }
  }
  if (planned) {
    await offerSamePayee({ table: 'planned', id: planned.id }, planned)
  }
  // the validated record differs from its planned payment where the user changed it
  if (occurrence) {
    await offerSamePayee(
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
  const link = debt.onNewDebt
    ? { payee: state.payee, description: state.description || null }
    : debt.debtLink
  for (const one of shares.usedNewDebts()) {
    await insertDebt(
      tx,
      props.walletId,
      { payee: one.payee, description: state.description || null },
      one.id,
    )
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
      toAccountId: amounts.sides.toAccountId,
      toValue: amounts.sides.toValue,
      shares: shares.shares!,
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
        peer.peerUnknown && amounts.transfer && !amounts.sides.toAccountId
          ? undefined
          : amounts.sides.toAccountId,
      toValue: amounts.sides.toValue,
      shares: shares.shares!,
    }
    // the record becomes the first occurrence of a new planned payment
    if (!record.plannedId && state.recurring) {
      await writeRecordAndMakeRecurring(tx, record, fields, links, {
        recurrenceRule: schedule.rule,
        autoValidate: state.autoValidate,
      })
    } else {
      await writeRecord(tx, record, fields, links)
    }
    await moved.store(tx, record, debtRecordFields())
    return
  }

  if (schedule.planning) {
    await insertPlanned(tx, {
      ...plannedFields(),
      debtId: await linkDebt(tx, props.walletId, link),
    })
    return
  }

  const onDebt = props.debts.find((one) => one.id === debt.debtLink)
  if (onDebt) {
    await insertRecordOnDebt(tx, onDebt, debtRecordFields())
    return
  }
  if (debt.onNewDebt) {
    await insertDebtWithRecord(
      tx,
      props.walletId,
      { payee: state.payee, description: state.description || null },
      debtRecordFields(),
    )
    return
  }
  const fields = recordFields()
  if (amounts.transfer && amounts.sides.toAccountId) {
    await insertTransfer(tx, fields, amounts.sides.toAccountId, {
      toValue: amounts.sides.toValue,
    })
    return
  }
  await insertRecord(tx, fields, { shares: shares.shares! })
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
      peer.offerDelete()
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
  if (debt.onNewDebt && schedule.planning) {
    return t('components.recordFormModal.createDebtAndPlanned')
  }
  if (debt.onNewDebt) {
    return t('general.createDebt')
  }
  if (schedule.planning) {
    return t('general.createPlanned')
  }
  return t('general.createRecord')
})
</script>

<template>
  <UModal
    :fullscreen="!md"
    v-model:open="shown"
    :close="false"
    :content="colors.modalContent"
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
        @error="shares.triedSaving = true"
      >
        <div
          class="transition-[opacity,filter]"
          :class="[
            colors.blackText ? 'text-black' : 'text-white',
            { 'opacity-50 grayscale': filling },
          ]"
          :inert="filling"
          :style="{ backgroundColor: toSRGB(colors.background) }"
        >
          <!-- behind the status bar, the colour of the kind tabs below it -->
          <div
            v-if="!md"
            class="h-(--safe-top)"
            :style="{ backgroundColor: colors.controls.darker }"
          />
          <RecordFormKinds
            :state="state"
            :debt="debt"
            :background="colors.controls.darker"
            @pick="amountsSection?.focus()"
          />
          <RecordFormAmounts
            ref="amountsSection"
            :state="state"
            :accounts="accounts"
            :amounts="amounts"
            :peer="peer"
            :settling="debt.settlingDebt"
            :rate-error="pickerError('rate')"
            @amount-blur="shares.fillOwedShare"
          />
          <RecordFormSides
            :state="state"
            :accounts="accounts"
            :amounts="amounts"
            :peer="peer"
            :schedule="schedule"
            :on-debt="debt.onDebt"
            :background="colors.controls.lighter"
            :error="pickerError"
            :clear-errors="clearErrors"
          />
        </div>

        <!-- elements that have standard padding -->
        <div class="bg-default flex grow flex-col p-4 sm:p-6">
          <UFormField :label="$t('general.description')" name="description">
            <!-- the planned payment sets the description of its records -->
            <UInput
              v-model="state.description"
              :disabled="Boolean(record?.plannedId) || schedule.validating"
              :placeholder="
                $t('components.recordFormModal.descriptionPlaceholder')
              "
            />
          </UFormField>

          <UFormField
            :label="debt.payeeLabel"
            :required="debt.onDebt"
            name="payee"
            class="mt-2"
          >
            <!-- the debt sets the payee of its records -->
            <UInput
              v-model="state.payee"
              :disabled="debt.onDebt && !debt.onNewDebt"
              :placeholder="$t('components.recordFormModal.payeePlaceholder')"
            />
          </UFormField>

          <RecordFormSchedule
            :state="state"
            :schedule="schedule"
            :wallet-id="walletId"
            :record="record"
            :planned="planned"
            class="mt-2"
            @leave="leave"
          />

          <UFormField
            :label="$t('general.labels')"
            name="labelIds"
            class="mt-2"
          >
            <LabelPicker
              v-model="state.labelIds"
              multiple
              :labels="labels.pickable"
              :create="labels.add"
              :placeholder="$t('general.choose')"
            />
          </UFormField>

          <RecordFormDebt
            :state="state"
            :debts="debts"
            :accounts="accounts"
            :amounts="amounts"
            :debt="debt"
            :shares="shares"
            :with-share="withShare"
            class="mt-4"
          />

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
              :variant="moved.parts.length > 0 ? 'soft' : 'subtle'"
              @click="shown = false"
              icon="material-symbols:close-rounded"
              :ui="{ leadingIcon: 'size-5!' }"
            />

            <TapTooltip
              v-if="record"
              arrow
              :text="$t('components.recordFormModal.movePartBlocked')"
              :disabled="!moveBlocked"
              :content="{ side: 'top' }"
            >
              <span class="ms-auto">
                <IconButton
                  type="button"
                  :label="$t('components.recordMovePartModal.title')"
                  :tooltip="{ content: { side: 'top' } }"
                  square
                  class="rounded-full p-5 shadow-lg disabled:pointer-events-none"
                  color="neutral"
                  variant="soft"
                  :disabled="moveBlocked"
                  :loading="filling"
                  @click="movingPart = true"
                  icon="material-symbols:drive-file-move-outline-rounded"
                  :ui="{ leadingIcon: 'size-5!' }"
                />
              </span>
            </TapTooltip>

            <IconButton
              v-if="record || planned"
              type="button"
              :label="deleteLabel"
              :tooltip="{ content: { side: 'top' } }"
              square
              :class="{ 'ms-auto': !record }"
              class="rounded-full p-5 shadow-lg"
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

  <RecordMovePartModal
    v-model:open="movingPart"
    :categories="accounts.chosenCategories"
    :total="unsigned(amounts.value)"
    :movable="moved.movable ?? '0'"
    :currency="amounts.currency ?? ''"
    :decimals="accounts.accountsById.get(state.accountId)?.decimals ?? 2"
    @move="moved.move"
  />

  <UModal
    v-model:open="discarding"
    :title="$t('components.recordFormModal.discardTitle')"
  >
    <template #body>
      <p>{{ $t('components.recordFormModal.discardWarning') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          block
          variant="subtle"
          @click="discarding = false"
        >
          {{ $t('components.recordFormModal.keepEditing') }}
        </UButton>
        <UButton color="error" block @click="discard">
          {{ $t('general.discard') }}
        </UButton>
      </div>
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
          variant="subtle"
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
          variant="subtle"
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
