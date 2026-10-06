<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import { CURRENCIES } from '~/lib/accounts'
import { moneyToNumber } from '~/lib/money'
import { DateTime } from 'luxon'

const props = defineProps<{
  debt: DebtWithBalance
}>()

const { locale } = useI18n()

const balance = computed(() => moneyToNumber(props.debt.balance))

// a debt with no record yet has no account to name a currency, and the first currency the app offers is as good a guess as any until one is booked
const currency = computed(() => props.debt.currency ?? CURRENCIES[0])

const state = computed(() => {
  if (balance.value === 0) {
    return 'closed'
  }
  return balance.value > 0 ? 'borrowed' : 'lent'
})

// a debt with no record yet has no date to show
const date = computed(() => {
  const updatedAt = props.debt.updatedAt
  if (!updatedAt) {
    return null
  }
  return DateTime.fromJSDate(updatedAt)
    .reconfigure({ locale: locale.value })
    .toLocaleString({
      month: 'short',
      day: 'numeric',
      // don't show the year if it's the current year
      year:
        new Date().getFullYear() === updatedAt.getFullYear()
          ? undefined
          : 'numeric',
    })
})
</script>

<template>
  <div class="flex w-full items-center gap-4">
    <div
      class="bg-accented flex size-10 shrink-0 items-center justify-center rounded-full"
    >
      <UIcon name="material-symbols:person-outline-rounded" class="text-xl" />
    </div>
    <div class="flex grow flex-col text-left">
      <span class="uppercase">{{
        $t(`components.debtItem.${state}`, { payee: debt.payee })
      }}</span>
      <span v-if="debt.description" class="italic"
        >"{{ debt.description }}"</span
      >
    </div>
    <div class="flex shrink-0 flex-col text-right">
      <Money
        :colored="false"
        :amount="debt.balance"
        :currency="currency"
        class="shrink-0"
      />
      <span v-if="date" class="text-muted text-sm">{{ date }}</span>
    </div>
  </div>
</template>
