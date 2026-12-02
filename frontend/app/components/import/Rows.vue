<script setup lang="ts">
import { DateTime } from 'luxon'
import * as schema from '~/db/schema'
import { samePayee, type CategorisedRow } from '~/lib/import/categorise'
import type {
  PickedCategory,
  ReviewedRow,
  RowStatus,
} from '~/lib/import/review'

const { rows, accounts, categories } = defineProps<{
  rows: ReviewedRow[]
  /**
   * Name and currency of every account a row can go into, created ones included
   */
  accounts: Map<string, { name: string; currency: string }>
  /**
   * Categories a row can be booked under, created ones included
   */
  categories: schema.Category[]
}>()

/**
 * Keys of the rows to import
 */
const checked = defineModel<Set<number>>('checked', { required: true })

/**
 * Category the user gave each row, by key
 */
const picked = defineModel<Map<number, PickedCategory>>('picked', {
  required: true,
})

const { t, locale } = useI18n()

type Filter = 'all' | RowStatus

const filter = ref<Filter>('all')

const counts = computed(() => {
  const byStatus = new Map<Filter, number>([['all', rows.length]])
  for (const row of rows) {
    byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + 1)
  }
  return byStatus
})

const filters = computed(() =>
  (['all', 'new', 'duplicate', 'imported', 'deleted', 'unreadable'] as const)
    .filter((value) => value === 'all' || counts.value.has(value))
    .map((value) => ({
      value,
      label: t(`components.importRows.filters.${value}`, {
        count: counts.value.get(value) ?? 0,
      }),
    })),
)

const shown = computed(() =>
  filter.value === 'all'
    ? rows
    : rows.filter((row) => row.status === filter.value),
)

// a single account doesn't need repeating on every row
const manyAccounts = computed(
  () => new Set(rows.map((row) => row.shown.accountId)).size > 1,
)

function toggle(row: ReviewedRow, on: boolean) {
  const next = new Set(checked.value)
  if (on) {
    next.add(row.key)
  } else {
    next.delete(row.key)
  }
  checked.value = next
}

/**
 * Check or uncheck every row the filter shows, except unreadable ones
 */
function checkShown(on: boolean) {
  const next = new Set(checked.value)
  for (const row of shown.value) {
    if (row.status === 'unreadable') {
      continue
    }
    if (on) {
      next.add(row.key)
    } else {
      next.delete(row.key)
    }
  }
  checked.value = next
}

function categoryOf(row: ReviewedRow) {
  return picked.value.get(row.key)?.categoryId ?? row.categoryId
}

// the row the user last picked a category for. We offer its category to the other rows of its payee
const offered = shallowRef<ReviewedRow | null>(null)

function pick(row: ReviewedRow, id: string | null) {
  picked.value = new Map(picked.value).set(row.key, {
    categoryId: id,
    byHand: true,
  })
  offered.value = id ? row : null
}

// only readable rows have a picker, so only they have a value
const categorised = (row: ReviewedRow): CategorisedRow => ({
  ...row.shown,
  value: row.shown.value!,
})

/**
 * Rows of the offered row's payee whose category the offer would change. Rows the user picked a category for by hand keep theirs
 */
const samePayeeRows = computed(() => {
  const source = offered.value
  if (!source) {
    return []
  }
  const categoryId = categoryOf(source)
  return rows.filter(
    (row) =>
      row.key !== source.key &&
      row.status !== 'unreadable' &&
      !picked.value.get(row.key)?.byHand &&
      categoryOf(row) !== categoryId &&
      samePayee(categorised(row), categorised(source)),
  )
})

const samePayeeOffer = computed(() => {
  const count = samePayeeRows.value.length
  const source = offered.value
  return source
    ? t(
        'general.samePayee',
        {
          count,
          payee: source.shown.payee ?? source.shown.description,
          category: categories.find((one) => one.id === categoryOf(source))
            ?.name,
        },
        count,
      )
    : ''
})

function applyToSamePayee() {
  const categoryId = categoryOf(offered.value!)
  const next = new Map(picked.value)
  for (const row of samePayeeRows.value) {
    next.set(row.key, { categoryId, byHand: false })
  }
  picked.value = next
  offered.value = null
}

function date(row: ReviewedRow) {
  return row.shown.datetime
    ? DateTime.fromJSDate(row.shown.datetime)
        .setLocale(locale.value)
        .toLocaleString(DateTime.DATE_MED)
    : t('components.importRows.noDate')
}

function statusBadge(row: ReviewedRow) {
  if (row.status === 'duplicate') {
    return {
      color: 'warning',
      label: t('components.importRows.statuses.duplicate'),
    } as const
  }
  if (row.status === 'imported') {
    return {
      color: 'neutral',
      label: t('components.importRows.statuses.imported'),
    } as const
  }
  if (row.status === 'deleted') {
    return {
      color: 'neutral',
      label: t('components.importRows.statuses.deleted'),
    } as const
  }
  if (row.status === 'unreadable') {
    return {
      color: 'error',
      label: t('components.importRows.statuses.unreadable'),
    } as const
  }
  return null
}
</script>

<template>
  <div class="relative flex min-h-0 grow flex-col gap-3">
    <UAlert
      v-if="samePayeeRows.length > 0"
      color="warning"
      variant="soft"
      orientation="horizontal"
      icon="material-symbols:category-outline-rounded"
      :title="samePayeeOffer"
      class="fixed inset-x-0 z-10 mx-auto w-5/6"
      :actions="[
        {
          label: $t('general.setSamePayee'),
          onClick: applyToSamePayee,
          size: 'md',
          color: 'warning',
        },
      ]"
      close
      @update:open="offered = null"
    />
    <div class="flex flex-wrap gap-2">
      <UButton
        v-for="item in filters"
        :key="item.value"
        size="sm"
        :color="filter === item.value ? 'primary' : 'neutral'"
        :variant="filter === item.value ? 'solid' : 'soft'"
        @click="filter = item.value"
      >
        {{ item.label }}
      </UButton>
    </div>
    <div class="flex gap-2">
      <UButton
        size="sm"
        color="neutral"
        variant="ghost"
        @click="checkShown(true)"
      >
        {{ $t('components.importRows.checkAll') }}
      </UButton>
      <UButton
        size="sm"
        color="neutral"
        variant="ghost"
        @click="checkShown(false)"
      >
        {{ $t('components.importRows.checkNone') }}
      </UButton>
    </div>

    <UScrollArea
      v-slot="{ item: row }"
      :items="shown"
      :virtualize="{ estimateSize: 88, gap: 8 }"
      class="min-h-64 grow"
    >
      <div
        class="bg-elevated flex items-center gap-3 rounded-md p-3"
        :class="{ 'opacity-60': !checked.has(row.key) }"
      >
        <UCheckbox
          :model-value="checked.has(row.key)"
          :disabled="row.status === 'unreadable'"
          :aria-label="$t('components.importRows.check')"
          @update:model-value="toggle(row, $event === true)"
        />
        <div class="flex w-0 grow flex-col gap-1">
          <div class="flex items-center gap-2">
            <span class="truncate font-medium">
              {{ row.shown.payee ?? row.shown.description ?? '' }}
            </span>
            <UBadge
              v-if="statusBadge(row)"
              size="sm"
              variant="subtle"
              :color="statusBadge(row)!.color"
              :label="statusBadge(row)!.label"
              class="shrink-0"
            />
            <UTooltip
              v-if="row.currencyMismatch"
              :text="$t('components.importRows.currencyMismatch')"
            >
              <UIcon
                name="material-symbols:warning-outline-rounded"
                class="text-warning shrink-0"
              />
            </UTooltip>
          </div>
          <span class="text-muted truncate text-sm">
            {{ date(row) }}
            <template v-if="manyAccounts">
              · {{ accounts.get(row.shown.accountId)?.name }}
            </template>
            <template v-if="row.shown.payee && row.shown.description">
              · {{ row.shown.description }}
            </template>
          </span>
          <div v-if="row.status !== 'unreadable'" class="w-full sm:w-64">
            <CategoryPicker
              :categories="categories"
              :model-value="categoryOf(row)"
              @update:model-value="pick(row, $event)"
            />
          </div>
        </div>
        <Money
          v-if="row.shown.value !== null"
          :amount="row.shown.value"
          :currency="accounts.get(row.shown.accountId)?.currency ?? ''"
          class="shrink-0"
        />
      </div>
    </UScrollArea>
  </div>
</template>
