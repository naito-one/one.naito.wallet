<script setup lang="ts">
import { DateTime } from 'luxon'
import * as schema from '~/db/schema'
import { samePayee, type CategorisedRow } from '~/lib/import/categorise'
import type { PickedCategory, ReviewedRow } from '~/lib/import/review'

const { rows, accounts, categories, scroller, recurring } = defineProps<{
  rows: ReviewedRow[]
  /**
   * Name, currency and decimals of every account a row can go into, created ones included
   */
  accounts: Map<string, { name: string; currency: string; decimals: number }>
  /**
   * Categories a row can be booked under, created ones included
   */
  categories: schema.Category[]
  /**
   * Element whose scrolling moves the list. Null until it is mounted
   */
  scroller: HTMLElement | null
  /**
   * Keys of the recurring payments the import writes, see `ReviewedRow.series`
   */
  recurring: Set<string>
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

const TABS = ['toImport', 'warnings', 'skipped'] as const
type Tab = (typeof TABS)[number]

function categoryOf(row: ReviewedRow) {
  return picked.value.get(row.key)?.categoryId ?? row.categoryId
}

/**
 * Returns true if `tab` lists `row`. Only the skipped tab lists rows left out of the import
 */
function inTab(row: ReviewedRow, tab: Tab) {
  const on = checked.value.has(row.key)
  if (tab === 'skipped') {
    return !on
  }
  if (!on) {
    return false
  }
  if (tab === 'warnings') {
    return row.currencyMismatch || row.status === 'duplicate'
  }
  return true
}

const counts = computed(
  () =>
    new Map(
      TABS.map((tab) => [tab, rows.filter((row) => inTab(row, tab)).length]),
    ),
)

const tab = ref<Tab>('toImport')

const tabs = computed(() =>
  TABS.map((value) => {
    const count = counts.value.get(value)!
    return {
      value,
      label: t(`components.importRows.tabs.${value}`),
      badge: {
        label: String(count),
        variant: 'subtle',
        color: 'neutral',
        size: 'md',
      },
    } as const
  }),
)

const shown = computed(() => rows.filter((row) => inTab(row, tab.value)))

// rows the bulk button can add or remove. An unreadable row can't be imported
const toggleable = computed(() =>
  shown.value.filter((row) => row.status !== 'unreadable'),
)

// a long list ends with a note telling the user they went through all of it
const END = 'end'
const items = computed<(ReviewedRow | typeof END)[]>(() =>
  shown.value.length > 20 ? [...shown.value, END] : shown.value,
)

// a single account doesn't need repeating on every row
const manyAccounts = computed(
  () => new Set(rows.map((row) => row.shown.accountId)).size > 1,
)

function toggle(keys: number[], on: boolean) {
  const next = new Set(checked.value)
  for (const key of keys) {
    if (on) {
      next.add(key)
    } else {
      next.delete(key)
    }
  }
  checked.value = next
}

// the row the user last picked a category for. We offer its category to the other rows of its payee
const offered = shallowRef<ReviewedRow | null>(null)

function pick(row: ReviewedRow, id: string | null) {
  // the payments of a recurring payment share its category
  const together =
    row.series && recurring.has(row.series)
      ? rows.filter((one) => one.series === row.series)
      : [row]
  const next = new Map(picked.value)
  for (const { key } of together) {
    next.set(key, { categoryId: id, byHand: true })
  }
  picked.value = next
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

function date(datetime: Date | null) {
  return datetime
    ? DateTime.fromJSDate(datetime)
        .setLocale(locale.value)
        .toLocaleString(DateTime.DATE_MED)
    : t('general.noDate')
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
  <div class="relative flex grow flex-col gap-3">
    <UAlert
      v-if="samePayeeRows.length > 0"
      color="warning"
      variant="soft"
      orientation="horizontal"
      icon="material-symbols:category-outline-rounded"
      :title="samePayeeOffer"
      class="fixed inset-x-0 top-[calc(5rem+var(--safe-top))] z-10 mx-auto w-5/6"
      :actions="[
        {
          label: $t('general.acceptSamePayee'),
          onClick: applyToSamePayee,
          size: 'md',
          color: 'warning',
        },
        {
          label: $t('general.declineSamePayee'),
          onClick: () => (offered = null),
          size: 'md',
          color: 'warning',
          variant: 'outline',
        },
      ]"
    />

    <ScrollTabs v-model="tab" :items="tabs" color="secondary" class="w-full" />

    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p class="grow basis-64">
        {{ $t(`components.importRows.hints.${tab}`) }}
      </p>
      <UButton
        v-if="toggleable.length > 0"
        color="neutral"
        variant="subtle"
        :icon="
          tab === 'skipped'
            ? 'material-symbols:add-rounded'
            : 'material-symbols:remove-rounded'
        "
        @click="
          toggle(
            toggleable.map((row) => row.key),
            tab === 'skipped',
          )
        "
      >
        {{
          tab === 'skipped'
            ? $t('components.importRows.addAll')
            : $t('components.importRows.removeAll')
        }}
      </UButton>
    </div>

    <div
      v-if="shown.length === 0"
      class="text-muted flex grow flex-col items-center justify-center gap-2 p-6 text-center"
    >
      <UIcon
        name="material-symbols:celebration-outline-rounded"
        class="text-highlighted size-8"
        v-if="tab !== 'toImport'"
      />
      {{ $t(`components.importRows.empty.${tab}`) }}
    </div>

    <!-- 112 is the height of a row with a category picker -->
    <VirtualList
      v-else
      v-slot="{ item }"
      :items="items"
      :key-of="(item) => (item === END ? END : item.key)"
      :scroller="scroller"
      :estimate-size="112"
      :gap="8"
    >
      <div
        v-if="item === END"
        class="text-muted flex flex-col items-center gap-2 p-6 text-center"
      >
        <UIcon
          name="material-symbols:celebration-outline-rounded"
          class="text-highlighted size-8"
        />
        {{ $t('components.importRows.end') }}
      </div>
      <!-- the first line runs under the amount, since the text and badges can be long. The amount stays centred on the whole row -->
      <div
        v-else
        class="bg-elevated grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 rounded-md p-3"
      >
        <!-- the default ring of an unchecked box is barely visible on the elevated row -->
        <UCheckbox
          :model-value="checked.has(item.key)"
          :disabled="item.status === 'unreadable'"
          :aria-label="$t('components.importRows.check')"
          :ui="{ base: 'ring-(--ui-text-dimmed)' }"
          class="row-span-2 row-start-1"
          @update:model-value="toggle([item.key], $event === true)"
        />
        <div
          class="col-span-2 col-start-2 row-start-1 flex min-w-0 items-center gap-2"
        >
          <span class="truncate font-medium">
            {{ item.shown.payee ?? item.shown.description ?? '' }}
          </span>
          <UBadge
            v-if="statusBadge(item)"
            size="md"
            variant="subtle"
            :color="statusBadge(item)!.color"
            :label="statusBadge(item)!.label"
            class="shrink-0"
          />
          <UBadge
            v-if="item.validates && item.status === 'new'"
            size="md"
            variant="subtle"
            color="info"
            :label="
              $t('components.importRows.validates', {
                planned:
                  item.validates.description ?? item.validates.payee ?? '',
              })
            "
            class="min-w-0 truncate"
          />
          <UBadge
            v-if="item.series && recurring.has(item.series)"
            size="md"
            variant="subtle"
            color="info"
            :label="$t('components.importRows.recurring')"
            class="shrink-0"
          />
          <UBadge
            v-if="item.planned && item.status === 'new'"
            size="md"
            variant="subtle"
            color="info"
            :label="
              item.pending
                ? $t('components.importRows.pending')
                : $t('components.importRows.planned')
            "
            class="shrink-0"
          />
          <TapTooltip
            v-if="item.currencyMismatch"
            :text="$t('components.importRows.currencyMismatch')"
          >
            <UBadge
              size="md"
              variant="subtle"
              color="warning"
              :label="$t('components.importRows.otherCurrency')"
              class="shrink-0"
            />
          </TapTooltip>
        </div>
        <div class="col-start-2 row-start-2 flex min-w-0 flex-col gap-1">
          <span class="text-muted truncate text-sm">
            {{ date(item.shown.datetime) }}
            <template v-if="manyAccounts">
              · {{ accounts.get(item.shown.accountId)?.name }}
            </template>
            <template v-if="item.shown.payee && item.shown.description">
              · {{ item.shown.description }}
            </template>
          </span>
          <p
            v-if="item.status === 'duplicate' && item.duplicateOf"
            class="text-muted flex items-center gap-1 text-sm"
          >
            <span class="truncate">
              {{
                $t('components.importRows.duplicateOf', {
                  date: date(item.duplicateOf.datetime),
                  text:
                    item.duplicateOf.payee ??
                    item.duplicateOf.description ??
                    '',
                })
              }}
            </span>
            <Money
              :amount="item.duplicateOf.value"
              :currency="
                accounts.get(item.duplicateOf.accountId)?.currency ?? ''
              "
              :decimals="
                accounts.get(item.duplicateOf.accountId)?.decimals ?? 2
              "
              class="shrink-0"
            />
          </p>
          <p
            v-if="item.changedFrom && item.status === 'new'"
            class="text-warning flex items-center gap-1 text-sm"
          >
            <span class="truncate">
              {{ $t('components.importRows.changedFrom') }}
            </span>
            <Money
              :amount="item.changedFrom"
              :currency="accounts.get(item.shown.accountId)?.currency ?? ''"
              :decimals="accounts.get(item.shown.accountId)?.decimals ?? 2"
              class="shrink-0"
            />
          </p>
          <div v-if="item.status !== 'unreadable'" class="w-full sm:w-64">
            <CategoryPicker
              :categories="categories"
              :model-value="categoryOf(item)"
              @update:model-value="pick(item, $event)"
            />
          </div>
        </div>
        <Money
          v-if="item.shown.value !== null"
          :amount="item.shown.value"
          :currency="accounts.get(item.shown.accountId)?.currency ?? ''"
          :decimals="accounts.get(item.shown.accountId)?.decimals ?? 2"
          class="col-start-3 row-span-2 row-start-1"
        />
      </div>
    </VirtualList>
  </div>
</template>
