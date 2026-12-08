<script setup lang="ts">
import type { StatisticsView } from '~/composables/useStatisticsView'
import { isZeroMoney } from '~/lib/money'
import {
  cashFlowReport,
  recordsBook,
  totalsByCategory,
  type BookRow,
} from '~/lib/statistics'

const props = defineProps<{ view: StatisticsView }>()

const report = computed(() =>
  cashFlowReport(props.view.current, props.view.range),
)

const book = computed(() =>
  recordsBook(
    totalsByCategory(props.view.current),
    totalsByCategory(props.view.earlier),
    props.view.categories,
  ),
)

/**
 * Ids of the categories the user expanded
 */
const opened = ref(new Set<string>())

function toggle(id: string) {
  const next = new Set(opened.value)
  if (!next.delete(id)) {
    next.add(id)
  }
  opened.value = next
}

/**
 * Visible line of the report, from the flattened category tree
 */
interface BookLine {
  row: BookRow
  depth: number
}

function flatten(rows: readonly BookRow[], depth = 0): BookLine[] {
  return rows.flatMap((row) => [
    { row, depth },
    ...(opened.value.has(row.category.id)
      ? flatten(row.children, depth + 1)
      : []),
  ])
}

function sideTotals(side: 'income' | 'expense') {
  return side === 'income' ? book.value.incomeTotal : book.value.expenseTotal
}

const incomeLines = computed(() => flatten(book.value.income))
const expenseLines = computed(() => flatten(book.value.expense))
</script>

<template>
  <div class="flex w-full flex-col gap-8">
    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsReports.cashFlow') }}
      </h3>
      <table class="w-full">
        <thead>
          <tr class="text-muted text-start">
            <th class="font-normal"></th>
            <th class="text-end font-normal">
              {{ $t('components.statisticsReports.income') }}
            </th>
            <th class="text-end font-normal">
              {{ $t('components.statisticsReports.expense') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr class="border-default border-t">
            <th class="py-1 text-start font-normal">
              {{ $t('components.statisticsReports.count') }}
            </th>
            <td class="py-1 text-end">{{ report.income.count }}</td>
            <td class="py-1 text-end">{{ report.expense.count }}</td>
          </tr>
          <tr class="border-default border-t">
            <th class="py-1 text-start font-normal">
              {{ $t('components.statisticsReports.dailyAverage') }}
            </th>
            <td class="py-1 text-end">
              <Money
                :amount="report.income.dailyAverage"
                :currency="view.currency"
                :decimals="view.decimals"
              />
            </td>
            <td class="py-1 text-end">
              <Money
                :amount="report.expense.dailyAverage"
                :currency="view.currency"
                :decimals="view.decimals"
              />
            </td>
          </tr>
          <tr class="border-default border-t">
            <th class="py-1 text-start font-normal">
              {{ $t('components.statisticsReports.recordAverage') }}
            </th>
            <td class="py-1 text-end">
              <Money
                :amount="report.income.recordAverage"
                :currency="view.currency"
                :decimals="view.decimals"
              />
            </td>
            <td class="py-1 text-end">
              <Money
                :amount="report.expense.recordAverage"
                :currency="view.currency"
                :decimals="view.decimals"
              />
            </td>
          </tr>
          <tr class="border-default border-t font-medium">
            <th class="py-1 text-start">
              {{ $t('components.statisticsReports.total') }}
            </th>
            <td class="py-1 text-end">
              <Money
                :amount="report.income.total"
                :currency="view.currency"
                :decimals="view.decimals"
              />
            </td>
            <td class="py-1 text-end">
              <Money
                :amount="report.expense.total"
                :currency="view.currency"
                :decimals="view.decimals"
              />
            </td>
          </tr>
        </tbody>
      </table>
      <StatisticsFigure
        :title="$t('components.statisticsReports.net')"
        :amount="report.net"
        :currency="view.currency"
        :decimals="view.decimals"
        colored
      />
    </section>

    <section class="flex flex-col gap-2">
      <h3 class="text-muted text-sm">
        {{ $t('components.statisticsReports.book') }}
      </h3>

      <!-- grand total -->
      <div
        class="border-default flex items-center justify-between gap-2 border-b py-1 font-medium"
      >
        <span>{{ $t('components.statisticsReports.grandTotal') }}</span>
        <div class="flex flex-col items-end">
          <Money
            :amount="book.grandTotal.total"
            :currency="view.currency"
            :decimals="view.decimals"
            :colored="false"
            class="font-medium"
          />
          <!-- the change keeps its line when hidden, so every row has the same height. A total now at zero shows none, rather than -100% -->
          <div class="h-5">
            <StatisticsChange
              v-if="!isZeroMoney(book.grandTotal.total)"
              :current="book.grandTotal.total"
              :previous="book.grandTotal.previous"
            />
          </div>
        </div>
      </div>

      <!-- each side -->
      <template v-for="side in ['income', 'expense']" :key="side">
        <!-- total -->
        <div class="flex flex-col">
          <div class="flex items-center justify-between gap-2 py-1">
            <span>{{ $t(`components.statisticsReports.${side}`) }}</span>
            <div class="flex flex-col items-end">
              <Money
                :amount="sideTotals(side).total"
                :currency="view.currency"
                :decimals="view.decimals"
                :colored="false"
                class="font-medium"
              />
              <div class="h-5">
                <StatisticsChange
                  v-if="!isZeroMoney(sideTotals(side).total)"
                  :current="sideTotals(side).total"
                  :previous="sideTotals(side).previous"
                  :spending="side === 'expense'"
                />
              </div>
            </div>
          </div>

          <!-- lines -->
          <UTooltip
            v-for="line in side === 'income' ? incomeLines : expenseLines"
            :key="line.row.category.id"
            :text="$t('components.statisticsReports.open')"
            :disabled="line.row.children.length === 0"
          >
            <div
              v-bind="
                line.row.children.length > 0
                  ? {
                      role: 'button',
                      tabindex: 0,
                      'aria-expanded': opened.has(line.row.category.id),
                    }
                  : {}
              "
              :class="[
                'border-default flex items-center justify-between gap-2 border-t py-1',
                line.row.children.length > 0 &&
                  'hover:bg-elevated/50 cursor-pointer',
              ]"
              @click="
                line.row.children.length > 0 && toggle(line.row.category.id)
              "
              @keydown.enter.space.prevent="
                line.row.children.length > 0 && toggle(line.row.category.id)
              "
            >
              <!-- the chevron's space keeps the name away from the screen's edge, where Safari takes a swipe for its back gesture -->
              <div class="flex min-w-0 items-center">
                <span class="flex size-8 shrink-0 items-center justify-center">
                  <UIcon
                    v-if="line.row.children.length > 0"
                    :name="
                      opened.has(line.row.category.id)
                        ? 'material-symbols:expand-more-rounded'
                        : 'material-symbols:chevron-right-rounded'
                    "
                    class="size-5 rtl:-scale-x-100"
                  />
                </span>
                <UIcon
                  v-if="line.row.category.icon"
                  :name="line.row.category.icon"
                  :style="{ color: line.row.category.color || undefined }"
                />
                <span class="ml-1 truncate sm:ml-4">{{
                  line.row.category.name
                }}</span>
              </div>
              <div class="text-toned flex shrink-0 flex-col items-end">
                <Money
                  :amount="line.row.total"
                  :currency="view.currency"
                  :decimals="view.decimals"
                  :colored="false"
                />
                <div class="h-5">
                  <StatisticsChange
                    v-if="!isZeroMoney(line.row.total)"
                    :current="line.row.total"
                    :previous="line.row.previous"
                    :spending="side === 'expense'"
                  />
                </div>
              </div>
            </div>
          </UTooltip>

          <p
            v-if="(side === 'income' ? incomeLines : expenseLines).length === 0"
            class="text-muted py-1 text-sm italic"
          >
            {{ $t('components.statisticsReports.noCategories') }}
          </p>
        </div>
      </template>
    </section>
  </div>
</template>
