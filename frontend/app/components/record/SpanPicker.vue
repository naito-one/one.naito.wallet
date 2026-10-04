<script setup lang="ts">
import { DateTime } from 'luxon'
import { DEFAULT_SPAN, SPANS, spanRange, type Span } from '~/lib/spans'

/**
 * The moments the chosen span covers, which the page queries between
 */
const range = defineModel<{ from: Date; to: Date }>('range', {
  required: true,
})

const { t, locale } = useI18n()

const index = ref(DEFAULT_SPAN)
const page = ref(0)

const span = computed(() => SPANS[index.value]!)

function name(span: Span) {
  return span.type === 'duration'
    ? span.duration.reconfigure({ locale: locale.value }).toHuman()
    : t(`components.recordSpanPicker.units.${span.unit}`)
}

const items = computed(() =>
  SPANS.map((span, value) => ({ value, label: name(span) })),
)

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

const dates = computed(() => {
  const from = DateTime.fromJSDate(range.value.from).reconfigure({
    locale: locale.value,
  })
  // the end is exclusive, so the last moment it covers is the one before it
  const to = DateTime.fromJSDate(range.value.to)
    .minus({ millisecond: 1 })
    .reconfigure({ locale: locale.value })
  return `${from.toLocaleString()} - ${to.toLocaleString()}`
})

watch(index, () => (page.value = 0))

watchEffect(() => {
  range.value = spanRange(span.value, page.value)
})
</script>

<template>
  <div class="flex w-full flex-col items-center gap-1">
    <div class="flex w-full items-center gap-2">
      <UButton
        v-if="pageable"
        icon="material-symbols:chevron-left-rounded"
        color="neutral"
        variant="ghost"
        square
        :aria-label="$t('components.recordSpanPicker.older')"
        @click="page++"
      />
      <USelect
        v-model="index"
        :items="items"
        class="grow"
        :aria-label="$t('components.recordSpanPicker.span')"
      />
      <UButton
        v-if="pageable"
        icon="material-symbols:chevron-right-rounded"
        color="neutral"
        variant="ghost"
        square
        :disabled="page === 0"
        :aria-label="$t('components.recordSpanPicker.newer')"
        @click="page--"
      />
    </div>
    <span class="font-medium">{{ current }}</span>
    <span class="text-muted text-sm">{{ dates }}</span>
  </div>
</template>
