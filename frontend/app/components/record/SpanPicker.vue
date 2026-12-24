<script setup lang="ts">
import { DateTime, Info } from 'luxon'
import {
  chooseDates,
  chooseSpan,
  pageable,
  type RecordFilter,
} from '~/lib/recordFilter'
import {
  ALL_TIME_SPAN,
  CUSTOM_SPAN,
  CYCLE_SPANS,
  cycleStarts,
  FIRST_DAY,
  LAST_DAY,
  PERIOD_SPANS,
  SPANS,
  type CycleUnit,
  type Span,
} from '~/lib/spans'
import type { SelectItem } from '@nuxt/ui'
import { openPicker } from '~/utils'

const emit = defineEmits<{
  /**
   * Span fields the user changed
   */
  update: [patch: Partial<RecordFilter>]
  /**
   * The user tapped the collapsed picker, to see it in full
   */
  expand: []
}>()

const props = withDefaults(
  defineProps<{
    filter: RecordFilter
    /**
     * Below sm, show only a calendar icon, which expands the picker when tapped
     */
    collapsed?: boolean
    /**
     * Offer the all-time span. Showing it loads the whole wallet, so only the records page offers it
     */
    allTime?: boolean
  }>(),
  { collapsed: false, allTime: false },
)

const { t, locale } = useI18n()

const span = computed(() => SPANS[props.filter.spanIndex]!)

function name(span: Span) {
  if (span.type === 'all') return t('components.recordSpanPicker.allTime')
  if (span.type === 'custom') return t('components.recordSpanPicker.custom')
  if (span.type === 'period')
    return t(`components.recordSpanPicker.units.${span.unit}`)
  return t(`components.recordSpanPicker.cycles.${span.unit}`)
}

function option(span: Span): SelectItem {
  return { type: 'item', value: SPANS.indexOf(span), label: name(span) }
}

function group(heading: string, spans: Span[]): SelectItem[] {
  return [
    {
      type: 'label',
      label: t(`components.recordSpanPicker.groups.${heading}`),
    },
    ...spans.map(option),
  ]
}

/**
 * Span kinds, separated by group. An item's value is its index in `SPANS`
 */
const items = computed<SelectItem[]>(() => [
  ...(props.allTime
    ? [option(ALL_TIME_SPAN), { type: 'separator' } as const]
    : []),
  ...group('periods', PERIOD_SPANS),
  { type: 'separator' },
  ...group('cycles', CYCLE_SPANS),
  { type: 'separator' },
  option(CUSTOM_SPAN),
])

const cycle = computed(() =>
  span.value.type === 'cycle' ? span.value.unit : null,
)

// the start select keeps the last cycle's value while it slides away
const shownCycle = ref<{ unit: CycleUnit; start: number } | null>(null)
watchEffect(() => {
  if (cycle.value) {
    shownCycle.value = { unit: cycle.value, start: props.filter.start }
  }
})

/**
 * Get the name of the day a cycle starts on: a weekday, a day of the month or a month
 *
 * @param length Short names fit the closed select, long ones its menu
 */
function startName(
  unit: CycleUnit,
  start: number,
  length: 'short' | 'long',
): string {
  const options = { locale: locale.value }
  if (unit === 'week') return Info.weekdays(length, options)[start - 1]!
  if (unit !== 'month') return Info.months(length, options)[start - 1]!
  return length === 'short'
    ? String(start)
    : t('components.recordSpanPicker.startDay', { day: start })
}

/**
 * Days a cycle can start on
 */
const starts = computed<SelectItem[]>(() => {
  const shown = shownCycle.value
  return shown
    ? cycleStarts(shown.unit).map((value) => ({
        value,
        label: startName(shown.unit, value, 'long'),
      }))
    : []
})

const custom = computed(() => span.value.type === 'custom')

// only periods and cycles have pages, so other spans hide their arrows. a custom span's days then get their room
const arrowClass = computed(() => [
  !pageable(span.value) && 'pointer-events-none w-0 px-0 opacity-0',
  props.collapsed && 'max-sm:w-0 max-sm:px-0 max-sm:opacity-0',
])

// the right arrow's own padding is room enough, so it covers the filter bar's gap after it, except on the widest screens. collapsed below sm, the arrow is hidden and the gap stays
const widthClass = computed(() => {
  if (!pageable(span.value)) return 'w-full'
  const wide = 'sm:w-[calc(100%+--spacing(2))] 2xl:w-full'
  return props.collapsed
    ? `w-full ${wide}`
    : `w-[calc(100%+--spacing(1))] ${wide}`
})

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
  if (span.value.type !== 'period' && span.value.type !== 'cycle')
    return name(span.value)
  const page = props.filter.page
  const key = `components.recordSpanPicker.relative.${span.value.unit}`
  if (page === 0) return t(`${key}.current`)
  if (page === 1) return t(`${key}.previous`)
  // the count picks the language's plural form
  return t(`${key}.past`, page)
})
</script>

<template>
  <div class="relative flex items-center overflow-hidden" :class="widthClass">
    <!-- the arrows slide out from behind the select when the picker expands -->
    <IconButton
      :label="$t('components.recordSpanPicker.older')"
      color="neutral"
      variant="ghost"
      square
      @click="emit('update', { page: props.filter.page + 1 })"
      class="shrink-0 p-1.5 transition-[width,padding,opacity] duration-300"
      :class="arrowClass"
      icon="material-symbols:chevron-left-rounded"
      :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
    />
    <!-- as tall as the collapsed picker and the bar's other buttons -->
    <!-- collapsed, the fields squeezed behind the icon would show at its rounded corners -->
    <div
      ref="bar"
      class="flex h-9 min-w-0 grow transition-opacity duration-300"
      :class="props.collapsed && 'max-sm:opacity-0'"
    >
      <!-- a custom span shows its first day, the dropdown and its last day -->
      <div
        class="grid min-w-0 grow grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-1"
      >
        <label
          v-for="(end, index) in custom ? ['from', 'to'] : []"
          :key="end"
          class="bg-default text-highlighted ring-accented outline-primary/25 has-focus-visible:ring-primary relative flex min-w-0 cursor-pointer items-center justify-center rounded-md px-2.5 py-1.5 text-base/5 ring transition-colors ring-inset has-focus-visible:outline-3"
          :class="index === 0 ? 'col-start-1' : 'col-start-3'"
        >
          <span class="truncate">{{ short(props.filter[end]) }}</span>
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
        <TouchSelect
          :model-value="props.filter.spanIndex"
          @update:model-value="
            emit('update', chooseSpan(props.filter, $event as number))
          "
          :items="items"
          class="group row-start-1 min-w-0"
          :class="custom ? 'col-start-2 aspect-square h-full' : 'col-span-3'"
          :aria-label="$t('components.recordSpanPicker.span')"
          :content="{ reference: bar ?? undefined }"
          :ui="{
            // without the padding for the chevron, the select's height decides its width
            base: custom ? 'px-0!' : '',
            value: 'w-full truncate whitespace-nowrap text-center',
            content: 'w-max min-w-(--reka-select-trigger-width)',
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
        </TouchSelect>
      </div>
      <!-- a cycle shows its start after the dropdown. the select slides out from no width at all, as wide as its label -->
      <div
        class="grid transition-[grid-template-columns,margin] duration-300"
        :class="cycle ? 'ms-1 grid-cols-[1fr]' : 'grid-cols-[0fr]'"
        :inert="!cycle"
      >
        <div class="min-w-0 overflow-hidden">
          <TouchSelect
            v-if="shownCycle"
            :model-value="shownCycle.start"
            @update:model-value="emit('update', { start: $event as number })"
            :items="starts"
            class="h-full"
            :aria-label="$t('components.recordSpanPicker.start')"
            :ui="{
              value: 'truncate whitespace-nowrap text-center',
              content: 'w-max min-w-(--reka-select-trigger-width)',
            }"
          >
            <template #default>{{
              startName(shownCycle.unit, shownCycle.start, 'short')
            }}</template>
          </TouchSelect>
        </div>
      </div>
    </div>
    <IconButton
      :label="$t('components.recordSpanPicker.newer')"
      color="neutral"
      variant="ghost"
      square
      :disabled="pageable(span) && props.filter.page === 0"
      @click="emit('update', { page: props.filter.page - 1 })"
      class="shrink-0 p-1.5 transition-[width,padding,opacity] duration-300"
      :class="arrowClass"
      icon="material-symbols:chevron-right-rounded"
      :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
    />
    <button
      v-if="props.collapsed"
      type="button"
      class="bg-default ring-accented absolute inset-0 flex cursor-pointer items-center justify-center rounded-md ring ring-inset sm:hidden"
      :aria-label="$t('components.recordSpanPicker.span')"
      @click="emit('expand')"
    >
      <UIcon
        name="material-symbols:calendar-today-outline-rounded"
        class="size-5"
      />
    </button>
  </div>
</template>
