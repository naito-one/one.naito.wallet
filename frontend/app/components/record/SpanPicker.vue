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
     * Offer the all-time span. Showing it loads the whole wallet, so only the records page offers it, for exports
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

// a span without pages hides its arrows. A custom span's days then get their room
const arrowClass = computed(() => [
  !pageable.value && 'pointer-events-none w-0 px-0 opacity-0',
  props.collapsed && 'max-sm:w-0 max-sm:px-0 max-sm:opacity-0',
])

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
  <div class="relative flex w-full items-center overflow-hidden">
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
    <!-- start, dropdown, end -->
    <!-- as tall as the collapsed picker and the bar's other buttons -->
    <!-- collapsed, the fields squeezed behind the icon would show at its rounded corners -->
    <div
      ref="bar"
      class="grid h-9 min-w-0 grow grid-cols-[1fr_auto_1fr] gap-2 transition-opacity duration-300"
      :class="props.collapsed && 'max-sm:opacity-0'"
    >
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
      <TouchSelect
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
      </TouchSelect>
    </div>
    <IconButton
      :label="$t('components.recordSpanPicker.newer')"
      color="neutral"
      variant="ghost"
      square
      :disabled="pageable && props.filter.page === 0"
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
