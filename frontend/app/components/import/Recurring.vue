<script setup lang="ts">
import * as schema from '~/db/schema'
import type { DetectedSeries } from '~/lib/import/recurring'
import type { ReviewedRow } from '~/lib/import/review'

const { series, rows, accounts, categories } = defineProps<{
  /**
   * Every recurring payment found, at least one
   */
  series: DetectedSeries[]
  rows: ReviewedRow[]
  /**
   * Currency and decimals of every account, created ones included
   */
  accounts: Map<string, { name: string; currency: string; decimals: number }>
  /**
   * Categories a row can be booked under, created ones included
   */
  categories: schema.Category[]
}>()

/**
 * False when the user turned the option off
 */
const findRecurring = defineModel<boolean>('findRecurring', { required: true })
/**
 * Keys of the recurring payments the user left out
 */
const skipped = defineModel<Set<string>>('skipped', { required: true })

const { describePlanned } = useRecurrenceText()

const kept = (one: DetectedSeries) =>
  findRecurring.value && !skipped.value.has(one.key)

const keptCount = computed(() => series.filter(kept).length)

const on = computed({
  get: () => keptCount.value > 0,
  set: (value: boolean) => {
    findRecurring.value = value
    skipped.value = new Set()
  },
})

// leaving out every recurring payment turns the option off
const keptKeys = computed({
  get: () => series.filter(kept).map((one) => one.key),
  set: (keys: string[]) => {
    skipped.value = new Set(
      series.map((one) => one.key).filter((key) => !keys.includes(key)),
    )
    findRecurring.value = keys.length > 0
  },
})

const categoriesById = computed(
  () => new Map(categories.map((category) => [category.id, category])),
)

/**
 * Name, category and currency of a recurring payment, from its latest row
 */
function shown(one: DetectedSeries) {
  const account = accounts.get(one.planned.accountId)
  const payment = one.payments.findLast((p) => p.row !== null)!
  const row = rows[payment.row!]!
  const category = categoriesById.value.get(row.categoryId ?? '')
  return {
    name: row.shown.payee ?? row.shown.description ?? '',
    icon: category?.icon ?? 'material-symbols:question-mark-rounded',
    color: category?.color ?? '#333',
    currency: account?.currency ?? '',
    decimals: account?.decimals ?? 2,
  }
}

// the kept one with the most payments shows best what the option does. When the option is off, every series counts
const example = computed(() => {
  const shown = keptCount.value > 0 ? series.filter(kept) : series
  return shown.reduce((best, one) =>
    one.payments.length > best.payments.length ? one : best,
  )
})

// the search matches the name and the recurrence
const items = computed(() =>
  series.map((one) => ({
    value: one.key,
    label: shown(one).name,
    description: describePlanned(one.planned),
    series: one,
  })),
)
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-start justify-between gap-3">
      <USwitch v-model="on" :label="$t('components.importRecurring.label')" />
      <ItemPicker
        v-model="keptKeys"
        :items="items"
        :title="$t('components.importRecurring.title')"
        multiple
        width="w-lg"
      >
        <UButton
          color="neutral"
          variant="outline"
          trailing-icon="material-symbols:keyboard-arrow-down-rounded"
          :class="{ invisible: !on }"
          class="shrink-0"
        >
          {{
            keptCount === series.length
              ? $t('components.importRecurring.detected', series.length)
              : $t(
                  'components.importRecurring.selected',
                  { selected: keptCount, n: series.length },
                  series.length,
                )
          }}
        </UButton>
        <template #item="{ item: { series: one } }">
          <ImportRecurringRow :series="one" v-bind="shown(one)" />
        </template>
      </ItemPicker>
    </div>
    <ImportRecurringRow
      :series="example"
      v-bind="shown(example)"
      :planned="on"
      class="bg-elevated rounded-md p-3"
    />
  </div>
</template>
