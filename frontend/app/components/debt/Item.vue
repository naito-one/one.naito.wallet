<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import { CURRENCIES } from '~/lib/accounts'
import { moneyToNumber } from '~/lib/money'

const props = defineProps<{
  debt: DebtWithBalance
}>()

const balance = computed(() => moneyToNumber(props.debt.balance))

// a debt with no record yet has no account to name a currency, and the first currency the app offers is as good a guess as any until one is booked
const currency = computed(() => props.debt.currency ?? CURRENCIES[0])

const state = computed(() => {
  if (props.debt.closed || balance.value === 0) {
    return 'closed'
  }
  return balance.value > 0 ? 'borrowed' : 'lent'
})
</script>

<template>
  <div class="flex w-full items-center gap-4">
    <div
      class="bg-elevated flex size-10 shrink-0 items-center justify-center rounded-full"
    >
      <UIcon name="material-symbols:person-outline-rounded" class="text-xl" />
    </div>
    <div class="flex grow flex-col text-left">
      <span class="font-medium">{{ debt.payee }}</span>
      <span>{{
        $t(`components.debtItem.${state}`, { payee: debt.payee })
      }}</span>
      <span v-if="debt.description" class="italic"
        >"{{ debt.description }}"</span
      >
    </div>
    <Money :amount="debt.balance" :currency="currency" class="shrink-0" />
  </div>
</template>
