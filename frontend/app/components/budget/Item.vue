<script setup lang="ts">
import { DateTime } from 'luxon'
import type * as schema from '~/db/schema'
import { rollsOver, spentRatio, type BudgetWithRules } from '~/lib/budgets'
import {
  moneyBgColors,
  moneyColors,
  subtractMoney,
  type Money,
} from '~/lib/money'
import type { Range } from '~/lib/spans'

const props = defineProps<{
  budget: BudgetWithRules
  name: string
  category: schema.Category | undefined
  labels: schema.Label[]
  /**
   * Period the progress is about: the current one, a past one the user picked, or the first or last when the budget hasn't started or has ended. Undefined if the budget has none
   */
  period: Range | undefined
  /**
   * What the period's records spent or received, as a positive amount
   */
  spent: Money
  /**
   * What the period has to spend or receive. Negative when earlier periods overspent more than its amount
   */
  amount: Money
  currency: string
  decimals: number
  now: Date
}>()

const { locale } = useI18n()

const ratio = computed(() => spentRatio(props.spent, props.amount))

/**
 * Labels shown as badges. Without a category or a name, the labels already name the budget
 */
const badgeLabels = computed(() =>
  props.category || props.budget.name ? props.labels : [],
)

const remainder = computed(() => {
  if (ratio.value <= 1) {
    return {
      key: 'components.budgetItem.left',
      amount: subtractMoney(props.amount, props.spent),
      class: 'text-dimmed',
    }
  }
  const amount = subtractMoney(props.spent, props.amount)
  return props.budget.income
    ? {
        key: 'components.budgetItem.extra',
        amount,
        class: moneyColors.positive,
      }
    : { key: 'components.budgetItem.over', amount, class: moneyColors.negative }
})

function day(date: Date) {
  return DateTime.fromJSDate(date)
    .reconfigure({ locale: locale.value })
    .toLocaleString(DateTime.DATE_MED)
}

const status = computed(() => {
  const { period, now } = props
  if (props.budget.startDate > now) {
    return {
      key: 'components.budgetItem.startsOn',
      params: { date: day(props.budget.startDate) },
    }
  }
  const { endDate } = props.budget
  if (!period || (endDate && period.to >= endDate && endDate <= now)) {
    return {
      key: 'components.budgetItem.endedOn',
      params: { date: day(endDate ?? now) },
    }
  }
  if (period.to <= now) {
    return { key: 'components.budgetItem.past', params: {} }
  }
  // the day of the end is excluded, so a period ending tomorrow at midnight has today left
  const days = Math.ceil(
    DateTime.fromJSDate(period.to).diff(DateTime.fromJSDate(now), 'days').days,
  )
  return { key: 'components.budgetItem.daysLeft', count: days }
})
</script>

<template>
  <div class="flex w-full items-center gap-4">
    <CategoryIcon
      v-if="category"
      :icon="category.icon"
      :color="category.color"
      class="size-10"
    />
    <CategoryIcon
      v-else-if="labels.length === 1 && !budget.name"
      icon="material-symbols:label-outline-rounded"
      :color="labels[0]!.color"
      class="size-10"
    />
    <div
      v-else
      class="bg-accented flex size-10 shrink-0 items-center justify-center rounded-full"
    >
      <UIcon
        :name="
          labels.length > 0
            ? 'material-symbols:label-outline-rounded'
            : 'material-symbols:drafts-outline-rounded'
        "
      />
    </div>
    <div class="flex min-w-0 grow flex-col gap-1 text-start">
      <div class="flex items-baseline justify-between gap-2">
        <span class="truncate font-medium">{{ name }}</span>
        <i18n-t
          scope="global"
          keypath="components.budgetItem.spent"
          tag="span"
          class="hidden shrink-0 text-sm sm:inline"
        >
          <template #spent>
            <Money
              :colored="false"
              :amount="spent"
              :currency="currency"
              :decimals="decimals"
            />
          </template>
          <template #amount>
            <Money
              :colored="false"
              :amount="amount"
              :currency="currency"
              :decimals="decimals"
            />
          </template>
        </i18n-t>
        <Money
          :colored="false"
          :amount="amount"
          :currency="currency"
          :decimals="decimals"
          class="shrink-0 text-sm sm:hidden"
        />
      </div>
      <!-- we animate the width rather than using UProgress. Safari on iOS draws the sliding indicator of UProgress outside the rounded corners -->
      <div
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="Math.round(Math.min(ratio, 1) * 100)"
        class="bg-accented h-1 rounded-full"
      >
        <div
          class="h-full rounded-full transition-[width] duration-200 ease-out motion-reduce:transition-none"
          :class="
            budget.income ? moneyBgColors.positive : moneyBgColors.negative
          "
          :style="{ width: `${Math.min(ratio, 1) * 100}%` }"
        />
      </div>
      <div class="text-muted flex justify-between gap-2 text-sm">
        <span>{{
          status.count === undefined
            ? $t(status.key, status.params)
            : $t(status.key, status.count)
        }}</span>
        <i18n-t
          scope="global"
          :keypath="remainder.key"
          tag="span"
          :class="remainder.class"
        >
          <template #amount>
            <Money
              :colored="false"
              :amount="remainder.amount"
              :currency="currency"
              :decimals="decimals"
            />
          </template>
        </i18n-t>
      </div>
      <div
        v-if="rollsOver(budget) || badgeLabels.length > 0"
        class="flex flex-wrap gap-1"
      >
        <UBadge
          v-if="rollsOver(budget)"
          :label="$t('components.budgetItem.rollsOver')"
          color="primary"
          size="lg"
          class="text-inverted! bg-none!"
          icon="material-symbols:redo-rounded"
        />
        <LabelBadge
          v-for="label of badgeLabels"
          :key="label.id"
          :label="label"
        />
      </div>
    </div>
  </div>
</template>
