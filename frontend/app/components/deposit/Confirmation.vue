<script setup lang="ts">
import { DateTime, Duration } from 'luxon'
import { formatMoney } from '~/lib/money'
import { paidTime } from '~/lib/shared'
import type { Order } from '~/lib/subscription'
import { formatTransactionId } from '~/utils'

const props = defineProps<{
  order: Order
  /**
   * When we saw the order credited
   */
  paidOn: DateTime
  /**
   * The account's `paidUntil` right after the credit. Null if the server didn't say
   */
  paidUntil: string | null
}>()

const { t, localeProperties } = useI18n()
const numberLocale = useNumberLocale()
const { deposit } = useRuntimeConfig().public

const language = computed(() => localeProperties.value.language!)

function money(centimes: number) {
  return formatMoney(centimes / 100, 'CHF', 2, numberLocale.value)
}

// `paidUntil` is a UTC midnight. A zone behind UTC would show the day before
function day(date: DateTime) {
  return date
    .setZone('utc')
    .setLocale(language.value)
    .toLocaleString(DateTime.DATE_FULL)
}

// the payment extends the time paid from where it ended, or from today once it has ended
function period() {
  // unchanged while the server couldn't be asked again after the credit
  if (!props.paidUntil || props.paidUntil === props.order.previousPaidUntil) {
    return null
  }
  const previous = props.order.previousPaidUntil
    ? DateTime.fromISO(props.order.previousPaidUntil)
    : null
  const from = previous && previous > props.paidOn ? previous : props.paidOn
  return t('components.depositConfirmation.periodRange', {
    from: day(from),
    to: day(DateTime.fromISO(props.paidUntil)),
  })
}

function rows() {
  const key = 'components.depositConfirmation'
  const { order } = props
  const range = period()
  return [
    {
      label: t(`${key}.transactionId`),
      lines: [formatTransactionId(order.transactionId)],
      mono: true,
    },
    {
      label: t(`${key}.date`),
      lines: [
        props.paidOn
          .setLocale(language.value)
          .toLocaleString(DateTime.DATETIME_MED),
      ],
    },
    { label: t(`${key}.amount`), lines: [money(order.amount)] },
    { label: t(`${key}.monthlyPrice`), lines: [money(order.monthlyPrice)] },
    {
      label: t(`${key}.time`),
      lines: [
        paidTime(order.amount)
          .reconfigure({ locale: language.value })
          .toHuman({ showZeros: false }),
      ],
    },
    ...(order.recurringInterval === null
      ? []
      : [
          {
            label: t(`${key}.renews`),
            lines: [
              t(`${key}.renewsEvery`, {
                interval: Duration.fromObject(
                  { months: order.recurringInterval },
                  { locale: language.value },
                ).toHuman(),
              }),
            ],
          },
        ]),
    ...(range ? [{ label: t(`${key}.period`), lines: [range] }] : []),
    {
      label: t(`${key}.payee`),
      lines: [
        deposit.holder,
        `${deposit.street} ${deposit.number}`,
        `${deposit.postcode} ${deposit.city}`,
        deposit.country,
        ...(deposit.email ? [deposit.email] : []),
      ],
    },
  ]
}
</script>
<template>
  <!-- neutral colours, because we also print this list in black on white -->
  <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-start">
    <template v-for="row in rows()" :key="row.label">
      <dt class="opacity-70">{{ row.label }}</dt>
      <dd :class="{ 'font-mono': row.mono }">
        <div v-for="line in row.lines" :key="line">{{ line }}</div>
      </dd>
    </template>
  </dl>
</template>
