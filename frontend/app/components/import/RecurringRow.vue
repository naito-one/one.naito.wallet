<script setup lang="ts">
import { DateTime } from 'luxon'
import type { DetectedSeries } from '~/lib/import/recurring'

const { series, planned = true } = defineProps<{
  series: DetectedSeries
  /**
   * Payee or description of the latest row
   */
  name: string
  icon: string
  color: string
  currency: string
  decimals: number
  /**
   * False when the payments are imported as records only, without a planned payment
   */
  planned?: boolean
}>()

const { locale } = useI18n()
const { describePlanned } = useRecurrenceText()

const since = computed(() =>
  DateTime.fromJSDate(series.payments[0]!.date)
    .setLocale(locale.value)
    .toLocaleString({ month: 'short', year: 'numeric' }),
)
</script>

<template>
  <!-- on a small screen, the amount goes under the text so the text isn't cut -->
  <div
    class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
  >
    <CategoryChipIcon
      :icon="icon"
      :color="color"
      :chip="planned ? 'planned' : null"
      class="row-span-2 sm:row-span-1"
    />
    <div class="flex flex-col">
      <span class="truncate font-medium">{{ name }}</span>
      <span class="text-muted truncate text-sm">
        {{
          planned
            ? describePlanned(series.planned)
            : $t('components.importRecurringRow.individual')
        }}
      </span>
      <span class="text-muted truncate text-sm">
        {{
          $t(
            'components.importRecurringRow.payments',
            { n: series.payments.length, date: since },
            series.payments.length,
          )
        }}
      </span>
    </div>
    <Money
      :amount="series.planned.value"
      :currency="currency"
      :decimals="decimals"
      class="col-start-2 justify-self-start sm:col-start-3 sm:row-start-1 sm:justify-self-end"
    />
  </div>
</template>
