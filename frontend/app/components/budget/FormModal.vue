<script setup lang="ts">
import { DateTime } from 'luxon'
import * as z from 'zod'
import type * as schema from '~/db/schema'
import type { ProjectedItem } from '~/composables/useBudgetItems'
import {
  averageAmount,
  budgetPeriods,
  createBudget,
  shownPeriod,
  updateBudget,
  type BudgetInput,
  type BudgetMatcher,
  type BudgetWithRules,
} from '~/lib/budgets'
import { ADJUSTMENTS, TRANSFERS } from '~/lib/categories'
import { type NewLabel } from '~/lib/labels'
import { moneyText, readDecimal, toMoney } from '~/lib/money'
import { plannedZone } from '~/lib/planned'
import {
  deviceZone,
  parseRecurrence,
  recurrenceRule,
  startingRecurrence,
  type Recurrence,
} from '~/lib/recurrence'
import type { Range } from '~/lib/spans'
import {
  coercedString,
  nameColor,
  noOpenAutoFocus,
  runAfterRedraw,
} from '~/utils'

const props = defineProps<{
  walletId: string
  /**
   * Budget being edited, or null for a new one
   */
  budget: BudgetWithRules | null
  categories: schema.Category[]
  labels: schema.Label[]
  /**
   * Records of the last 12 months at least, for the average
   */
  records: ProjectedItem[]
  matcher: BudgetMatcher
  /**
   * Main currency of the wallet, which every amount is in
   */
  currency: string
  decimals: number
  /**
   * Period the page shows. A new amount starts from it by default
   */
  period?: Range
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t, locale } = useI18n()
const failed = useErrorToast()
const form = useTemplateRef('form')

type Frequency = 'once' | Recurrence['frequency']

const FREQUENCIES = ['monthly', 'weekly', 'daily', 'yearly', 'once'] as const

/**
 * Categories a budget can count. Transfers and adjustments are neither income nor expenses
 */
const pickable = computed(() =>
  props.categories.filter(
    (category) => category.key !== TRANSFERS && category.key !== ADJUSTMENTS,
  ),
)

const zone = computed(() =>
  props.budget ? plannedZone(props.budget) : deviceZone(),
)

const positive = coercedString.pipe(
  z.string().refine((text) => Number(readDecimal(text)) > 0, {
    error: t('validation.positive'),
  }),
)

const formSchema = computed(() =>
  z.object({
    start: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    interval: z.coerce
      .number({ error: t('validation.number') })
      .int({ error: t('validation.count') })
      .min(1, { error: t('validation.count') }),
    end: coercedString
      .refine((end) => state.frequency !== 'once' || end !== '', {
        error: t('validation.nonempty'),
      })
      .refine((end) => end === '' || end > state.start, {
        error: t('components.budgetFormModal.endBeforeStart'),
      }),
    amounts: z.array(
      z.object({
        from: z
          .number()
          .optional()
          .refine((from) => from !== undefined, {
            error: t('validation.nonempty'),
          }),
        amount: positive,
      }),
    ),
    recordValue: z.union([z.literal(''), positive]),
  }),
)

/**
 * One amount of the form
 */
interface AmountRow {
  /**
   * Stable key for the list, since `from` changes while the user picks a period
   */
  key: number
  /**
   * Timestamp of the period the amount starts from. Undefined until the user picks one. The first row starts from the budget's start, whatever it holds
   */
  from: number | undefined
  /**
   * Period the user last picked, or the stored one. Kept while it isn't one of the budget's, so the amount sorts by it and gets it back once the user undoes the change to the start or the period
   */
  picked: number | undefined
  /**
   * Period of an amount the budget already has. While the amount still starts from it, it can't be changed, only the value
   */
  storedFrom: number | undefined
  amount: string
}

interface FormState {
  kind: 'expense' | 'income'
  name: string
  categoryId: string | null
  labelIds: string[]
  /**
   * ISO date
   */
  start: string
  frequency: Frequency
  interval: number
  /**
   * ISO date, or empty for none
   */
  end: string
  amounts: AmountRow[]
  rollover: boolean
  recordValue: string
}

let nextKey = 0

const state = reactive<FormState>(blank())

function isoDate(date: Date) {
  return DateTime.fromJSDate(date, { zone: zone.value }).toISODate()!
}

function blank(): FormState {
  const budget = props.budget
  if (!budget) {
    return {
      kind: 'expense',
      name: '',
      categoryId: null,
      labelIds: [],
      start: DateTime.now().startOf('month').toISODate()!,
      frequency: 'monthly',
      interval: 1,
      end: '',
      amounts: [
        {
          key: nextKey++,
          from: 0,
          picked: 0,
          storedFrom: undefined,
          amount: '',
        },
      ],
      rollover: false,
      recordValue: '',
    }
  }
  const recurrence = budget.recurrenceRule
    ? parseRecurrence(budget.recurrenceRule, budget.startDate, zone.value)
    : null
  return {
    kind: budget.income ? 'income' : 'expense',
    name: budget.name ?? '',
    categoryId: budget.categoryId,
    labelIds: [...budget.labelIds],
    start: isoDate(budget.startDate),
    frequency: recurrence?.frequency ?? 'once',
    interval: recurrence?.interval ?? 1,
    end: budget.endDate ? isoDate(budget.endDate) : '',
    amounts: [...budget.amounts]
      .sort((a, b) => a.from.getTime() - b.from.getTime())
      .map((amount) => ({
        key: nextKey++,
        from: amount.from.getTime(),
        picked: amount.from.getTime(),
        storedFrom: amount.from.getTime(),
        amount: moneyText(amount.value),
      })),
    rollover: budget.rollover,
    recordValue: budget.recordValue ? moneyText(budget.recordValue) : '',
  }
}

/**
 * Labels the user created in the labels field. Stored with the budget, if still selected
 */
const newLabels = ref<NewLabel[]>([])

const pickableLabels = computed(() => [...props.labels, ...newLabels.value])

function addLabel(name: string) {
  const id = crypto.randomUUID()
  newLabels.value.push({ id, name, color: nameColor(name) })
  return id
}

watch(open, () => {
  Object.assign(state, blank())
  newLabels.value = []
})

const kindItems = computed(() =>
  (['expense', 'income'] as const).map((value) => ({
    value,
    label: t(`components.budgetFormModal.kinds.${value}`),
  })),
)

const frequencyItems = computed(() =>
  FREQUENCIES.map((value) => ({
    value,
    label:
      value === 'once'
        ? t('components.budgetFormModal.once')
        : t(
            `components.budgetFormModal.periods.${value}`,
            Number(state.interval) || 1,
          ),
  })),
)

function day(iso: string): Date {
  return DateTime.fromISO(iso, { zone: zone.value }).toJSDate()
}

/**
 * What the form describes, ready to store. Only read once the form is valid, or through `draft`
 */
function input(): BudgetInput {
  const startDate = day(state.start)
  const recurrence: Recurrence | null =
    state.frequency === 'once'
      ? null
      : {
          ...startingRecurrence(startDate, zone.value),
          frequency: state.frequency,
          interval: Number(state.interval),
          weekdays: [],
        }
  const recordValue = readDecimal(state.recordValue)
  return {
    categoryId: state.categoryId,
    labelIds: state.labelIds,
    name: state.name.trim() || null,
    income: state.kind === 'income',
    recordValue: recordValue ? toMoney(recordValue) : null,
    startDate,
    recurrenceRule:
      recurrence && recurrenceRule(recurrence, startDate, zone.value),
    rollover: recurrence !== null && state.rollover,
    endDate: state.end ? day(state.end) : null,
  }
}

/**
 * The budget as the form describes it, for its periods and averages. Undefined while the fields its periods need can't be read
 */
const draft = computed<BudgetWithRules | undefined>(() => {
  const ready =
    state.start !== '' &&
    (state.frequency !== 'once' ||
      (state.end !== '' && state.end > state.start)) &&
    Number(state.interval) >= 1
  if (!ready) {
    return undefined
  }
  return {
    ...(props.budget ?? {
      id: '',
      walletId: props.walletId,
      timezone: zone.value,
      idKey: new Uint8Array(),
      created: new Date(),
      opTime: new Date(),
      deleted: false,
    }),
    ...input(),
    amounts: [],
  }
})

function fromLabel(from: number) {
  return t('components.budgetFormModal.from', {
    date: DateTime.fromMillis(from)
      .reconfigure({ locale: locale.value })
      .toLocaleString(DateTime.DATE_MED),
  })
}

/**
 * Periods a later amount can start from, with their labels: after the first period, from 2 years ago up to the budget's end or a year after the period it shows
 */
// the window keeps the list short. A daily budget started years ago would otherwise offer thousands of periods
const periodOptions = computed(() => {
  const budget = draft.value
  if (!budget) {
    return []
  }
  const now = DateTime.now()
  const shown = shownPeriod(budget, now.toJSDate())
  const until =
    budget.endDate ??
    DateTime.fromJSDate(shown?.to ?? budget.startDate)
      .plus({ years: 1 })
      .toJSDate()
  return budgetPeriods(budget, now.minus({ years: 2 }).toJSDate(), until)
    .filter((period) => period.from > budget.startDate)
    .map((period) => ({
      value: period.from.getTime(),
      label: fromLabel(period.from.getTime()),
    }))
})

// the period of an amount can disappear when the user changes the start or the period. The amount then waits for another pick, and gets its period back if the user undoes the change
watch(draft, (budget) => {
  if (!budget) {
    return
  }
  for (const row of state.amounts.slice(1)) {
    const taken = state.amounts.some(
      (other) => other !== row && other.from === row.picked,
    )
    if (row.picked !== undefined) {
      row.from =
        startsPeriod(budget, row.picked) && !taken ? row.picked : undefined
    }
  }
})

// keep the amounts in the order of their periods, since a picked one can fall between two others. One waiting for a pick keeps the place of the period it had
watch(
  () => state.amounts.map((row) => row.from),
  () => {
    for (const row of state.amounts) {
      row.picked = row.from ?? row.picked
    }
    const [first, ...rest] = state.amounts
    const sorted = [...rest].sort(
      (a, b) => (a.picked ?? Infinity) - (b.picked ?? Infinity),
    )
    if (sorted.some((row, index) => row !== rest[index])) {
      state.amounts = [first!, ...sorted]
    }
  },
)

function startsPeriod(budget: BudgetWithRules, from: number) {
  const date = new Date(from)
  return (
    date > budget.startDate &&
    budgetPeriods(budget, date, new Date(from + 1)).some(
      (period) => period.from.getTime() === from,
    )
  )
}

/**
 * Label of the first amount, which starts with the budget
 */
const startLabel = computed(() =>
  state.start ? fromLabel(day(state.start).getTime()) : '',
)

/**
 * Get when each amount other than `except` starts
 */
function takenStarts(except?: AmountRow) {
  const startDate = draft.value?.startDate
  return new Set(
    state.amounts.flatMap((row) => {
      const from = startDate && startOf(row, startDate)
      return row !== except && from !== undefined ? [from] : []
    }),
  )
}

/**
 * Periods `row` can start from: those no other amount starts from
 */
function periodItems(row: AmountRow) {
  const taken = takenStarts(row)
  return periodOptions.value.filter((option) => !taken.has(option.value))
}

/**
 * Starts of the periods no amount starts from yet
 */
const free = computed(() => {
  const taken = takenStarts()
  return periodOptions.value
    .map((option) => option.value)
    .filter((from) => !taken.has(from))
})

// a new amount starts from the period the page shows, else from the first free one
function addAmount() {
  const shown = props.period?.from.getTime()
  const from = free.value.find((from) => from === shown) ?? free.value[0]
  state.amounts.push({
    key: nextKey++,
    from,
    picked: from,
    storedFrom: undefined,
    amount: '',
  })
}

/**
 * Get when the amount of `row` starts. The first row starts with the budget
 */
function startOf(row: AmountRow, startDate: Date): number | undefined {
  return row === state.amounts[0] ? startDate.getTime() : row.from
}

/**
 * Fill the amount of `row` with what the matching records came to over the last 12 months, scaled to one period
 */
async function fillAverage(row: AmountRow, index: number) {
  if (!draft.value) {
    return
  }
  const average = averageAmount(
    draft.value,
    props.matcher,
    props.records,
    new Date(),
  )
  row.amount = moneyText(toMoney(average, props.decimals))
  // the form's types only know the top fields, but it matches the name of a nested field too
  const name = `amounts.${index}.amount` as 'amounts'
  // the form only validates on input events, so we validate the filled amount ourselves
  await form.value?.validate({ name, silent: true })
}

const busy = ref(false)

async function onSubmit() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    const budget = input()
    // the first amount starts with the budget. A later one starting at or before it would never apply
    const amounts = state.amounts
      .map((row) => ({
        from: new Date(startOf(row, budget.startDate)!),
        value: toMoney(readDecimal(row.amount)!),
      }))
      .filter((amount, index) => index === 0 || amount.from > budget.startDate)
    const created = newLabels.value.filter((label) =>
      state.labelIds.includes(label.id),
    )
    if (props.budget) {
      await updateBudget(props.budget, budget, amounts, created)
    } else {
      await createBudget(props.walletId, budget, amounts, created)
    }
    open.value = false
  } catch (e) {
    failed(t('components.budgetFormModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :content="noOpenAutoFocus"
    :title="budget ? $t('general.editBudget') : $t('general.createBudget')"
  >
    <template #body>
      <UForm ref="form" :schema="formSchema" :state="state" @submit="onSubmit">
        <UTabs
          v-model="state.kind"
          color="secondary"
          :content="false"
          :items="kindItems"
          class="w-full"
        />

        <UFormField
          :label="$t('components.budgetFormModal.category')"
          name="categoryId"
          class="mt-2"
        >
          <CategoryPicker
            v-model="state.categoryId"
            :categories="pickable"
            :none-label="$t('components.budgetFormModal.anyCategory')"
            :title="$t('components.budgetFormModal.category')"
          />
        </UFormField>

        <UFormField
          :label="$t('general.labels')"
          :description="$t('components.budgetFormModal.labelsHelp')"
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

        <UFormField
          :label="$t('components.budgetFormModal.name')"
          :description="$t('components.budgetFormModal.nameHelp')"
          name="name"
          class="mt-2"
        >
          <UInput v-model="state.name" />
        </UFormField>

        <UFormField
          required
          :label="$t('components.budgetFormModal.start')"
          name="start"
          class="mt-2"
        >
          <DateInput v-model="state.start" type="date" />
        </UFormField>

        <!-- one field, so the length sits on the line of the period. The period can't be wrong, so its errors are the length's -->
        <UFormField
          required
          :label="$t('components.budgetFormModal.repeats')"
          name="interval"
          class="mt-2"
        >
          <div class="flex gap-2">
            <TouchSelect
              v-model="state.frequency"
              :items="frequencyItems"
              class="min-w-0 grow"
            />
            <NumberInput
              v-if="state.frequency !== 'once'"
              v-model="state.interval"
              :min="1"
              :aria-label="$t('components.budgetFormModal.interval')"
              class="w-28 shrink-0"
            />
          </div>
        </UFormField>

        <UFormField
          :required="state.frequency === 'once'"
          :label="$t('components.budgetFormModal.end')"
          name="end"
          class="mt-2"
        >
          <DateInput v-model="state.end" type="date" :min="state.start" />
        </UFormField>

        <UFormField
          required
          :label="$t('components.budgetFormModal.amount')"
          :description="$t('components.budgetFormModal.amountHelp')"
          class="mt-4"
        >
          <ul class="flex flex-col gap-2">
            <li
              v-for="(row, index) of state.amounts"
              :key="row.key"
              class="flex items-center gap-2"
            >
              <!-- the field is required, so its red outline is enough -->
              <UFormField
                :name="`amounts.${index}.from`"
                :ui="{ error: 'hidden' }"
                class="min-w-0 grow"
              >
                <span
                  v-if="
                    index === 0 ||
                    (row.from !== undefined && row.from === row.storedFrom)
                  "
                >
                  {{ index === 0 ? startLabel : fromLabel(row.from!) }}
                </span>
                <TouchSelect
                  v-else
                  v-model="row.from"
                  :items="periodItems(row)"
                  :aria-label="$t('components.budgetFormModal.period')"
                  :placeholder="$t('general.choose')"
                  class="w-full"
                />
              </UFormField>
              <UFormField
                :name="`amounts.${index}.amount`"
                :ui="{ error: 'hidden' }"
                class="w-36 shrink-0"
              >
                <UInput
                  v-model="row.amount"
                  inputmode="decimal"
                  :aria-label="$t('components.budgetFormModal.amount')"
                  :placeholder="currency"
                  class="w-full"
                  :ui="{ trailing: 'pe-1' }"
                >
                  <template #trailing>
                    <IconButton
                      :label="$t('components.budgetFormModal.average')"
                      color="neutral"
                      variant="ghost"
                      size="sm"
                      icon="material-symbols:functions-rounded"
                      :disabled="!draft"
                      @click="fillAverage(row, index)"
                    />
                  </template>
                </UInput>
              </UFormField>
              <IconButton
                :label="$t('components.budgetFormModal.deleteAmount')"
                color="neutral"
                variant="ghost"
                icon="material-symbols:delete-outline-rounded"
                :disabled="state.amounts.length === 1"
                @click="state.amounts.splice(index, 1)"
              />
            </li>
          </ul>
          <UButton
            type="button"
            color="neutral"
            variant="subtle"
            block
            icon="material-symbols:add-rounded"
            class="mt-2"
            :disabled="free.length === 0"
            @click="addAmount"
          >
            {{ $t('components.budgetFormModal.addAmount') }}
          </UButton>
        </UFormField>

        <!-- invisible rather than removed, so the fields below stay in place when the period changes -->
        <USwitch
          v-model="state.rollover"
          size="xl"
          :label="$t('components.budgetFormModal.rollover')"
          :description="$t('components.budgetFormModal.rolloverHelp')"
          class="mt-4"
          :class="{ invisible: state.frequency === 'once' }"
        />

        <UFormField
          :label="$t('components.budgetFormModal.recordValue')"
          :description="$t('components.budgetFormModal.recordValueHelp')"
          name="recordValue"
          class="mt-2"
        >
          <UInput
            v-model="state.recordValue"
            inputmode="decimal"
            :placeholder="currency"
          />
        </UFormField>

        <div class="mt-6 flex gap-2">
          <UButton
            type="button"
            color="neutral"
            block
            variant="subtle"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton type="submit" block :loading="busy">
            {{ budget ? $t('general.editBudget') : $t('general.createBudget') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
