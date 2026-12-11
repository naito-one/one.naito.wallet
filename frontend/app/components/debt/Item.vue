<script setup lang="ts">
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import { type Money, moneySign, moneyToNumber, negateMoney } from '~/lib/money'
import { DateTime } from 'luxon'

const props = defineProps<{
  debt: DebtWithBalance
  /**
   * Balance once the planned payments on the debt are recorded. Not shown when undefined
   */
  projection?: {
    balance: Money
    /**
     * True when planned payments go on past the next year, so the balance only counts that year
     */
    capped: boolean
  }
}>()

const { locale } = useI18n()

const balance = computed(() => moneyToNumber(props.debt.balance))

// the state already says who owes whom, so the amount has no sign
const amount = computed(() =>
  balance.value < 0 ? negateMoney(props.debt.balance) : props.debt.balance,
)

/**
 * Projected balance in the direction of the current one: positive while it goes the same way, negative once it flips
 */
const shownProjection = computed(() => {
  const projected = props.projection?.balance
  if (projected === undefined) {
    return undefined
  }
  const reference = moneySign(props.debt.balance) || moneySign(projected)
  return reference < 0 ? negateMoney(projected) : projected
})

const state = computed(() => {
  if (balance.value === 0) {
    return 'closed'
  }
  return balance.value > 0 ? 'borrowed' : 'lent'
})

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
      <UIcon name="material-symbols:person-outline-rounded" />
    </div>
    <div class="flex grow flex-col text-start">
      <span class="uppercase">{{
        $t(`general.debts.${state}`, { payee: debt.payee })
      }}</span>
      <span v-if="debt.description" class="italic"
        >"{{ debt.description }}"</span
      >
    </div>
    <div class="flex shrink-0 flex-col text-end">
      <Money
        :colored="false"
        :amount="amount"
        :currency="debt.currency"
        :decimals="debt.decimals"
        class="shrink-0 font-medium"
      />
      <i18n-t
        scope="global"
        v-if="shownProjection !== undefined"
        :keypath="
          projection?.capped
            ? 'components.debtItem.projectedYear'
            : 'components.debtItem.projected'
        "
        tag="span"
        class="text-muted text-sm"
      >
        <template #amount>
          <Money
            :colored="false"
            :amount="shownProjection"
            :currency="debt.currency"
            :decimals="debt.decimals"
          />
        </template>
      </i18n-t>
      <span v-if="date" class="text-muted text-sm">{{ date }}</span>
    </div>
  </div>
</template>
