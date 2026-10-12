<script setup lang="ts">
import {
  ALL_TIME,
  durationParts,
  DURATION_SPANS,
  PERIOD_SPANS,
  SPANS,
  type Span,
} from '~/lib/spans'
import { type SelectItem } from '@nuxt/ui'

/**
 * Which span the list covers, as an index into `SPANS`
 */
const index = defineModel<number>('spanIndex', { required: true })

/**
 * How many periods back from the current one the list covers
 *
 * The page the user is on belongs to the span they chose, so whoever owns the pair puts it back to the current period when the span changes. This control only ever moves it by one
 */
const page = defineModel<number>('page', { required: true })

const props = withDefaults(
  defineProps<{
    /**
     * Drop the bar the pages dock to the bottom of the screen, for a caller showing the control inside a form
     */
    inline?: boolean
    /**
     * Offer the span covering all time. Only the export does: a page reading records out of the database would load the whole wallet to show them
     */
    allTime?: boolean
  }>(),
  { inline: false, allTime: false },
)

const { t } = useI18n()

const span = computed(() => SPANS[index.value]!)

function name(span: Span) {
  if (span.type === 'all') return t('components.recordSpanPicker.allTime')
  if (span.type === 'period')
    return t(`components.recordSpanPicker.units.${span.unit}`)
  const { unit, count } = durationParts(span)
  // the count picks the plural form the language defines
  return t(`components.recordSpanPicker.durations.${unit}`, count)
}

/**
 * The kinds of span as one list, separated. The value of an item is its index in SPANS, so the groups are numbered as they are concatenated there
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

// a duration always ends now and all time covers every moment, so neither has periods to page through
const pageable = computed(() => span.value.type === 'period')

/**
 * What the chosen span reads as right now, such as "last month" for the month before this one
 */
const current = computed(() => {
  if (span.value.type !== 'period') return name(span.value)
  const key = `components.recordSpanPicker.relative.${span.value.unit}`
  if (page.value === 0) return t(`${key}.current`)
  if (page.value === 1) return t(`${key}.previous`)
  // the count picks the plural form the language defines, which the two keys above can't do since how many forms exist differs per language
  return t(`${key}.past`, page.value)
})
</script>

<template>
  <div
    class="flex justify-center"
    :class="props.inline ? '' : 'bg-elevated w-stretch fixed bottom-0'"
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
        @click="page++"
        class="p-3"
        :class="[!pageable ? 'pointer-events-none opacity-0' : '']"
      >
        <UIcon name="material-symbols:chevron-left-rounded" class="text-2xl" />
      </IconButton>
      <USelect
        v-model="index"
        :items="items"
        class="group my-2 grow"
        :aria-label="$t('components.recordSpanPicker.span')"
        :ui="{ value: 'w-full text-center' }"
      >
        <template #default>
          <span
            class="hidden group-hover:inline group-data-[state=open]:inline"
            >{{ name(span) }}</span
          >
          <span class="group-hover:hidden group-data-[state=open]:hidden">{{
            current
          }}</span>
        </template>
      </USelect>
      <IconButton
        :label="$t('components.recordSpanPicker.newer')"
        color="neutral"
        variant="ghost"
        square
        :disabled="pageable && page === 0"
        @click="page--"
        class="p-3"
        :class="[!pageable ? 'pointer-events-none opacity-0' : '']"
      >
        <UIcon name="material-symbols:chevron-right-rounded" class="text-2xl" />
      </IconButton>
    </div>
  </div>
</template>
