<script setup lang="ts">
import {
  DEFAULT_SPAN,
  durationParts,
  DURATION_SPANS,
  PERIOD_SPANS,
  SPANS,
  spanRange,
  type Span,
} from '~/lib/spans'
import { type SelectItem } from '@nuxt/ui'

/**
 * The moments the chosen span covers, which the page queries between
 */
const range = defineModel<{ from: Date; to: Date }>('range', {
  required: true,
})

const { t } = useI18n()

const index = ref(DEFAULT_SPAN)
const page = ref(0)

const span = computed(() => SPANS[index.value]!)

function name(span: Span) {
  if (span.type !== 'duration')
    return t(`components.recordSpanPicker.units.${span.unit}`)
  const { unit, count } = durationParts(span)
  // the count picks the plural form the language defines
  return t(`components.recordSpanPicker.durations.${unit}`, count)
}

/**
 * The two kinds of span as one list, separated. The value of an item is its index in SPANS, so the two groups are numbered as they are concatenated there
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
])

// a duration always ends now, so there is nothing to page through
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

watch(index, () => (page.value = 0))

watchEffect(() => {
  range.value = spanRange(span.value, page.value)
})
</script>

<template>
  <div class="bg-elevated w-stretch fixed bottom-0 flex justify-center">
    <div class="flex w-full items-center lg:w-2/3 xl:w-1/2 2xl:w-1/3">
      <UTooltip arrow :text="$t('components.recordSpanPicker.older')">
        <UButton
          color="neutral"
          variant="ghost"
          square
          @click="page++"
          class="p-3"
          :class="[!pageable ? 'pointer-events-none opacity-0' : '']"
        >
          <UIcon
            name="material-symbols:chevron-left-rounded"
            class="text-2xl"
          />
        </UButton>
      </UTooltip>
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
      <UTooltip arrow :text="$t('components.recordSpanPicker.newer')">
        <UButton
          color="neutral"
          variant="ghost"
          square
          :disabled="pageable && page === 0"
          @click="page--"
          class="p-3"
          :class="[!pageable ? 'pointer-events-none opacity-0' : '']"
        >
          <UIcon
            name="material-symbols:chevron-right-rounded"
            class="text-2xl"
          />
        </UButton>
      </UTooltip>
    </div>
  </div>
</template>
