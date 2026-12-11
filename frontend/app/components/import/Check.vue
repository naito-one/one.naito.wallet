<script setup lang="ts">
import { DateTime } from 'luxon'
import * as schema from '~/db/schema'
import type { Categoriser } from '~/lib/import/categorise'
import {
  askedRoles,
  readRows,
  withRole,
  type Cell,
  type DateOrder,
  type DecimalMark,
  type Layout,
  type ReadSettings,
  type Sheet,
  type SourceRow,
} from '~/lib/import/sheet'
import { parseAmount, parseDate } from '~/lib/import/sheet/values'
import { categoryExample, payeeExample } from '~/lib/import/examples'

const { sheet, layout, categorise, missingId, categories } = defineProps<{
  sheet: Sheet
  /**
   * How we read the sheet before the user changed anything. The questions come from it, so they stay shown once answered
   */
  layout: Layout
  /**
   * Picks the category of a row as the import would. Null while it loads
   */
  categorise: Categoriser | null
  missingId: string
  categories: schema.Category[]
  sheetItems: string[]
  sheetName: string
}>()

const settings = defineModel<ReadSettings>('settings', { required: true })
const autoCategorise = defineModel<boolean>('autoCategorise', {
  required: true,
})

const emit = defineEmits<{ sheet: [name: string] }>()

const { t, locale } = useI18n()

// enough rows to recognise the file, few enough to stay readable on a phone
const PREVIEW_ROWS = 5

// the text as the file writes it, so the preview doesn't follow the smart options. Unreadable rows stay, so the user sees what a wrong setting does
const preview = computed(() =>
  readRows(sheet, { ...settings.value, cleanText: false }).slice(
    0,
    PREVIEW_ROWS,
  ),
)

const header = computed(() =>
  settings.value.header === -1 ? [] : (sheet.rows[settings.value.header] ?? []),
)

const body = computed(() => sheet.rows.slice(settings.value.header + 1))

function columnName(c: number) {
  return (
    header.value[c] ?? t('components.importColumns.column', { position: c + 1 })
  )
}

/**
 * The first values of column `c`, so the user recognises it
 */
function samples(c: number) {
  return body.value
    .map((row) => row[c])
    .filter((cell) => cell !== null && cell !== undefined && cell !== '')
    .slice(0, 3)
    .join(', ')
}

const questions = computed(() =>
  askedRoles(layout).map((role) => {
    const fitting = layout.fitting[role]
    const columns =
      fitting.length > 0
        ? fitting
        : Array.from({ length: layout.roles.length }, (_, c) => c)
    const held =
      role === 'date' ? ['date'] : (['amount', 'credit', 'debit'] as const)
    return {
      role,
      column: settings.value.roles.findIndex((one) =>
        (held as readonly string[]).includes(one),
      ),
      items: columns.map((c) => ({
        value: c,
        label: `${columnName(c)}: ${samples(c)}`,
      })),
    }
  }),
)

function pickColumn(role: 'date' | 'amount', column: number) {
  settings.value = {
    ...settings.value,
    roles: withRole(settings.value.roles, column, role),
  }
}

/**
 * A cell of `role` that reads differently with each of `options`. Undefined if every cell reads the same
 */
function ambiguousCell<T extends string>(
  role: 'date' | 'amount',
  options: readonly T[],
  read: (cell: Cell, option: T) => unknown,
) {
  const columns = settings.value.roles.flatMap((one, c) =>
    role === 'date'
      ? one === 'date'
        ? [c]
        : []
      : ['amount', 'credit', 'debit'].includes(one)
        ? [c]
        : [],
  )
  for (const row of body.value) {
    for (const c of columns) {
      const cell = row[c] ?? null
      const read0 = String(read(cell, options[0]!))
      if (options.some((option) => String(read(cell, option)) !== read0)) {
        return cell
      }
    }
  }
  return undefined
}

const dateItems = computed(() => {
  if (layout.dateOrder !== null) {
    return []
  }
  const orders: DateOrder[] = ['dmy', 'mdy', 'ymd']
  const cell = ambiguousCell('date', orders, (one, order) =>
    parseDate(one, order)?.getTime(),
  )
  if (cell === undefined) {
    return []
  }
  // an order reading the cell as the same date as an earlier order would be a duplicate option
  const seen = new Set<number>()
  return orders.flatMap((order) => {
    const date = parseDate(cell, order)
    if (!date || seen.has(date.getTime())) {
      return []
    }
    seen.add(date.getTime())
    return [
      {
        value: order,
        label: `${cell} → ${DateTime.fromJSDate(date).setLocale(locale.value).toLocaleString(DateTime.DATE_FULL)}`,
        // the orders reading the cell as this date, so the option also shows as picked for an order left out as a duplicate
        orders: orders.filter(
          (other) => parseDate(cell, other)?.getTime() === date.getTime(),
        ),
      },
    ]
  })
})

const decimalItems = computed(() => {
  if (layout.decimal !== null) {
    return []
  }
  const marks: DecimalMark[] = ['.', ',']
  const cell = ambiguousCell('amount', marks, parseAmount)
  return cell === undefined
    ? []
    : marks.flatMap((mark) => {
        const value = parseAmount(cell, mark)
        return value === null
          ? []
          : [
              {
                value: mark,
                label: `${cell} → ${Number(value).toLocaleString(locale.value, { maximumFractionDigits: 20 })}`,
              },
            ]
      })
})

const payeeSample = computed(() => payeeExample(sheet, settings.value))

const categoriesById = computed(
  () => new Map(categories.map((category) => [category.id, category])),
)

const categorySample = computed(() => {
  const found =
    categorise && categoryExample(sheet, settings.value, categorise, missingId)
  const shown = found && categoriesById.value.get(found.categoryId)
  return shown ? { row: found.row, category: shown } : null
})

const missing = computed(() => categoriesById.value.get(missingId))

// shown on a smart option's example, as the import would write the row
const shownCategory = computed(() =>
  autoCategorise.value ? categorySample.value?.category : missing.value,
)

function patch(fields: Partial<ReadSettings>) {
  settings.value = { ...settings.value, ...fields }
}

function date(row: SourceRow) {
  return row.datetime
    ? DateTime.fromJSDate(row.datetime)
        .setLocale(locale.value)
        .toLocaleString(DateTime.DATE_MED)
    : t('general.noDate')
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <section
      v-if="questions.length + dateItems.length + decimalItems.length > 0"
      class="flex flex-col gap-4"
    >
      <h3 class="text-highlighted font-medium">
        {{ $t('components.importCheck.questionsTitle') }}
      </h3>
      <UFormField
        v-for="question in questions"
        :key="question.role"
        :label="$t(`components.importCheck.which.${question.role}`)"
      >
        <TouchSelect
          :model-value="question.column === -1 ? undefined : question.column"
          :items="question.items"
          :placeholder="$t('components.importCheck.pickColumn')"
          class="w-full"
          @update:model-value="pickColumn(question.role, $event as number)"
        />
      </UFormField>
      <UFormField
        v-if="dateItems.length > 0"
        :label="$t('components.importCheck.dateOrder')"
      >
        <TouchSelect
          :model-value="
            dateItems.find((item) => item.orders.includes(settings.dateOrder))
              ?.value
          "
          :items="dateItems"
          class="w-full"
          @update:model-value="patch({ dateOrder: $event as DateOrder })"
        />
      </UFormField>
      <UFormField
        v-if="decimalItems.length > 0"
        :label="$t('components.importCheck.decimal')"
      >
        <TouchSelect
          :model-value="settings.decimal"
          :items="decimalItems"
          class="w-full"
          @update:model-value="patch({ decimal: $event as DecimalMark })"
        />
      </UFormField>
    </section>

    <section v-if="preview.length > 0">
      <h3 class="text-highlighted font-medium">
        {{ $t('components.importCheck.previewTitle') }}
      </h3>
      <p class="text-muted mb-2 text-sm">
        {{ $t('components.importCheck.previewDescription', PREVIEW_ROWS) }}
      </p>
      <ul class="flex flex-col gap-2 mask-b-from-[max(40%,calc(100%_-_20vh))]">
        <li
          v-for="row in preview"
          :key="row.index"
          class="bg-elevated flex items-center gap-3 rounded-md p-3"
        >
          <div class="flex w-0 grow flex-col">
            <span class="text-muted text-sm">{{ date(row) }}</span>
            <span class="truncate">{{ row.text }}</span>
          </div>
          <Money
            v-if="row.value !== null"
            :amount="row.value"
            :currency="row.currency ?? ''"
            :decimals="2"
            class="shrink-0"
          />
          <span v-else class="text-muted shrink-0">—</span>
        </li>
      </ul>
    </section>

    <section v-if="payeeSample || categorySample" class="flex flex-col gap-4">
      <h3 class="text-highlighted font-medium">
        {{ $t('components.importColumns.smartImportTitle') }}
      </h3>
      <div v-if="payeeSample" class="flex flex-col gap-2">
        <USwitch
          :model-value="settings.cleanText"
          :label="$t('components.importColumns.cleanText')"
          @update:model-value="patch({ cleanText: $event })"
        />
        <dl
          class="bg-elevated grid grid-cols-[auto_1fr] gap-x-3 rounded-md p-3 text-sm"
        >
          <dt class="text-muted">{{ $t('general.payee') }}</dt>
          <dd class="truncate font-medium">
            {{
              (settings.cleanText ? payeeSample.on : payeeSample.off).payee ??
              '—'
            }}
          </dd>
          <dt class="text-muted">{{ $t('general.description') }}</dt>
          <dd class="line-clamp-2 break-all">
            {{
              (settings.cleanText ? payeeSample.on : payeeSample.off)
                .description ?? '—'
            }}
          </dd>
        </dl>
      </div>
      <div v-if="categorySample" class="flex flex-col gap-2">
        <USwitch
          v-model="autoCategorise"
          :label="$t('components.importRowsModal.autoCategorise')"
        />
        <div class="bg-elevated flex items-center gap-3 rounded-md p-3">
          <CategoryIcon
            v-if="shownCategory"
            :icon="shownCategory.icon"
            :color="shownCategory.color"
            class="size-8"
          />
          <div class="flex w-0 grow flex-col">
            <span class="truncate font-medium">
              {{ shownCategory?.name }}
            </span>
            <span class="text-muted truncate text-sm">
              {{ categorySample.row.text }}
            </span>
          </div>
        </div>
      </div>
    </section>

    <UCollapsible :unmount-on-hide="false">
      <UButton
        color="neutral"
        variant="ghost"
        trailing-icon="material-symbols:keyboard-arrow-down-rounded"
        :ui="{
          trailingIcon:
            'group-data-[state=open]:rotate-180 transition-transform',
        }"
        class="group"
      >
        {{ $t('components.importCheck.advanced') }}
      </UButton>
      <template #content>
        <div class="flex flex-col gap-4 pt-2">
          <UFormField
            v-if="sheetItems.length > 1"
            :label="$t('components.importRowsModal.sheet')"
          >
            <USelect
              :model-value="sheetName"
              :items="sheetItems"
              class="w-full sm:w-64"
              @update:model-value="emit('sheet', $event)"
            />
          </UFormField>
          <ImportColumns v-model="settings" :sheet="sheet" />
        </div>
      </template>
    </UCollapsible>
  </div>
</template>
