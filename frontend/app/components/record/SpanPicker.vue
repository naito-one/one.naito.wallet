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
 * Index of the selected span in `SPANS`
 */
const index = defineModel<number>('spanIndex', { required: true })

/**
 * Number of periods back from the current one
 *
 * The owner resets it when the span changes. This control only moves it by one
 */
const page = defineModel<number>('page', { required: true })

const props = withDefaults(
  defineProps<{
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

const { t } = useI18n()

const span = computed(() => SPANS[index.value]!)

function name(span: Span) {
  if (span.type === 'all') return t('components.recordSpanPicker.allTime')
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

// durations end now and all time covers everything, so only periods have pages
const pageable = computed(() => span.value.type === 'period')

/**
 * Label of the selected period, such as "last month"
 */
const current = computed(() => {
  if (span.value.type !== 'period') return name(span.value)
  const key = `components.recordSpanPicker.relative.${span.value.unit}`
  if (page.value === 0) return t(`${key}.current`)
  if (page.value === 1) return t(`${key}.previous`)
  // the count picks the language's plural form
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
        icon="material-symbols:chevron-left-rounded"
        :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
      />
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
        icon="material-symbols:chevron-right-rounded"
        :ui="{ leadingIcon: 'size-6! rtl:-scale-x-100' }"
      />
    </div>
  </div>
</template>
