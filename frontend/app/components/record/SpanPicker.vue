<script setup lang="ts">
import { DateTime } from 'luxon'
import { chooseDates, chooseSpan, type RecordFilter } from '~/lib/recordFilter'
import {
  ALL_TIME,
  CUSTOM,
  durationParts,
  DURATION_SPANS,
  FIRST_DAY,
  LAST_DAY,
  PERIOD_SPANS,
  SPANS,
  type Span,
} from '~/lib/spans'
import { type SelectItem } from '@nuxt/ui'

const emit = defineEmits<{
  /**
   * Span fields the user changed
   */
  update: [patch: Partial<RecordFilter>]
}>()

const props = withDefaults(
  defineProps<{
    filter: RecordFilter
    /**
     * Don't dock the page bar to the bottom of the screen, such as inside a form
     */
    inline?: boolean
    /**
     * Offer the all-time span. Only for the export, because a page would load the whole wallet
     */
    allTime?: boolean
  }>(),
  { inline: false, allTime: false },
)

const { t, locale } = useI18n()

const span = computed(() => SPANS[props.filter.spanIndex]!)

function name(span: Span) {
  if (span.type === 'all') return t('components.recordSpanPicker.allTime')
  if (span.type === 'custom') return t('components.recordSpanPicker.custom')
  if (span.type === 'period')
    return t(`components.recordSpanPicker.units.${span.unit}`)
  const { unit, count } = durationParts(span)
  return t(`components.recordSpanPicker.durations.${unit}`, count)
}

/**
 * Span kinds, separated by group. An item's value is its index in `SPANS`
 */
const items = computed<SelectItem[]>(() => [
  {
    type: 'label',
    label: t('components.recordSpanPicker.groups.durations'),
  },
  ...DURATION_SPANS.map((span, index) => ({
    type: 'item' as const,
    value: index,
    label: name(span),
  })),
  { type: 'separator' as const },
  {
    type: 'label',
    label: t('components.recordSpanPicker.groups.periods'),
  },
  ...PERIOD_SPANS.map((span, index) => ({
    type: 'item' as const,
    value: DURATION_SPANS.length + index,
    label: name(span),
  })),
  { type: 'separator' as const },
  { type: 'item' as const, value: CUSTOM, label: name(SPANS[CUSTOM]!) },
  ...(props.allTime
    ? [
        { type: 'separator' as const },
        {
          type: 'item' as const,
          value: ALL_TIME,
          label: name(SPANS[ALL_TIME]!),
        },
      ]
    : []),
])

// durations end now, custom days are picked directly and all time covers everything, so only periods have pages
const pageable = computed(() => span.value.type === 'period')

const custom = computed(() => span.value.type === 'custom')

// the menu opens against the whole bar, since a custom span's select is only a square
const bar = useTemplateRef('bar')

/**
 * Format an ISO date in the locale's short format
 */
function short(day: string) {
  return DateTime.fromISO(day)
    .reconfigure({ locale: locale.value })
    .toLocaleString(DateTime.DATE_SHORT)
}

/**
 * Open the date picker on a click, since desktop browsers only open it from their own icon
 */
function openPicker(event: MouseEvent) {
  try {
    ;(event.target as HTMLInputElement).showPicker()
  } catch {
    // a browser without showPicker still lets the user type the date
  }
}

/**
 * Change one day of the custom range. A start after the end swaps with it
 */
function pick(event: Event, end: 'from' | 'to') {
  const input = event.target as HTMLInputElement
  // the browser gives an empty value when the field is cleared, and keeps a day outside min and max
  if (!input.value || !input.validity.valid) {
    // the field is invisible, so it goes back to the day the label shows
    input.value = props.filter[end]
    return
  }
  emit(
    'update',
    end === 'from'
      ? chooseDates(input.value, props.filter.to)
      : chooseDates(props.filter.from, input.value),
  )
}

/**
 * Label of the selected period, such as "last month"
 */
const current = computed(() => {
  if (span.value.type !== 'period') return name(span.value)
  const page = props.filter.page
  const key = `components.recordSpanPicker.relative.${span.value.unit}`
  if (page === 0) return t(`${key}.current`)
  if (page === 1) return t(`${key}.previous`)
  // the count picks the language's plural form
  return t(`${key}.past`, page)
})
</script>

<template>
  <div
    class="flex justify-center"
    :class="
      props.inline
        ? ''
        : 'bg-elevated w-stretch fixed bottom-0 pb-[env(safe-area-inset-bottom)]'
    "
  >
    <div
      class="flex w-full items-center"
      :class="props.inline ? '' : 'lg:w-2/3 xl:w-1/2 2xl:w-1/3'"
    >
      <IconButton
        :label="$t('components.recordSpanPicker.older')"
        color="neutral"
        variant="ghost"
        square
        @click="emit('update', { page: props.filter.page + 1 })"
        class="p-3"
        :class="[!pageable ? 'pointer-events-none opacity-0' : '']"
        icon="material-symbols:chevron-left-rounded"
        :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
      />
      <!-- start, dropdown, end -->
      <div ref="bar" class="my-2 grid grow grid-cols-[1fr_auto_1fr] gap-2">
        <label
          v-for="(end, index) in custom ? ['from', 'to'] : []"
          :key="end"
          class="bg-default text-highlighted ring-accented outline-primary/25 has-focus-visible:ring-primary relative flex cursor-pointer items-center justify-center rounded-md px-2.5 py-1.5 text-base/5 ring transition-colors ring-inset has-focus-visible:outline-3 md:text-sm"
          :class="index === 0 ? 'col-start-1' : 'col-start-3'"
        >
          {{ short(props.filter[end]) }}
          <input
            type="date"
            required
            :min="FIRST_DAY"
            :max="LAST_DAY"
            :value="props.filter[end]"
            :aria-label="$t(`components.recordSpanPicker.${end}`)"
            class="absolute inset-0 cursor-pointer opacity-0"
            @click="openPicker"
            @change="pick($event, end)"
          />
        </label>
        <USelect
          :model-value="props.filter.spanIndex"
          @update:model-value="
            emit('update', chooseSpan(props.filter, $event as number))
          "
          :items="items"
          class="group row-start-1"
          :class="custom ? 'col-start-2 aspect-square h-full' : 'col-span-3'"
          :aria-label="$t('components.recordSpanPicker.span')"
          :content="{ reference: bar ?? undefined }"
          :ui="{
            // without the padding for the chevron, the select's height decides its width
            base: custom ? 'px-0!' : '',
            value: 'w-full text-center',
            // a custom span's select only shows the chevron, centered
            trailing: custom ? 'inset-x-0 justify-center pe-0' : '',
          }"
        >
          <template #default>
            <!-- the days are outside the select, so a screen reader only hears the span's name -->
            <span v-if="custom" class="sr-only">{{ name(span) }}</span>
            <template v-else>
              <span
                class="hidden group-hover:inline group-data-[state=open]:inline"
                >{{ name(span) }}</span
              >
              <span class="group-hover:hidden group-data-[state=open]:hidden">{{
                current
              }}</span>
            </template>
          </template>
        </USelect>
      </div>
      <IconButton
        :label="$t('components.recordSpanPicker.newer')"
        color="neutral"
        variant="ghost"
        square
        :disabled="pageable && props.filter.page === 0"
        @click="emit('update', { page: props.filter.page - 1 })"
        class="p-3"
        :class="[!pageable ? 'pointer-events-none opacity-0' : '']"
        icon="material-symbols:chevron-right-rounded"
        :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
      />
    </div>
  </div>
</template>
