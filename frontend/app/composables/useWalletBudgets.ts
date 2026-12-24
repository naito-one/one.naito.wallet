import { and, asc, eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { budgetMatcher, type BudgetWithRules } from '~/lib/budgets'

/**
 * Get every budget of a wallet, with its labels and amounts, and the rules matching records to them
 */
export default function useWalletBudgets(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)
  const { t } = useI18n()
  const {
    categories,
    categoriesById,
    query: categoriesQuery,
  } = useWalletCategories(walletId)
  const { labelsById, labelsByHolder } = useWalletLabels(walletId)

  const budgets = liveIncrementalQuery(
    () =>
      db
        .select()
        .from(schema.budgets)
        .where(
          and(
            eq(schema.budgets.walletId, id.value),
            not(schema.budgets.deleted),
          ),
        )
        .orderBy(asc(schema.budgets.created), asc(schema.budgets.id)),
    schema.budgets.id,
  )

  const labels = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.budgetLabels))
        .from(schema.budgetLabels)
        .innerJoin(
          schema.budgets,
          eq(schema.budgets.id, schema.budgetLabels.budgetId),
        )
        .innerJoin(
          schema.labels,
          eq(schema.labels.id, schema.budgetLabels.labelId),
        )
        .where(
          and(
            eq(schema.budgets.walletId, id.value),
            not(schema.budgetLabels.deleted),
            not(schema.labels.deleted),
          ),
        ),
    schema.budgetLabels.id,
  )

  const amounts = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.budgetAmounts))
        .from(schema.budgetAmounts)
        .innerJoin(
          schema.budgets,
          eq(schema.budgets.id, schema.budgetAmounts.budgetId),
        )
        .where(
          and(
            eq(schema.budgets.walletId, id.value),
            not(schema.budgetAmounts.deleted),
          ),
        ),
    schema.budgetAmounts.id,
  )

  const budgetList = computed<BudgetWithRules[]>(() => {
    const labelsByBudget = labelsByHolder(
      labels.rows.value ?? [],
      (row) => row.budgetId,
    )
    const amountRows = groupBy(amounts.rows.value ?? [], (row) => row.budgetId)
    return (budgets.rows.value ?? []).map((budget) => ({
      ...budget,
      labelIds: (labelsByBudget.get(budget.id) ?? []).map((label) => label.id),
      amounts: amountRows.get(budget.id) ?? [],
    }))
  })

  const matcher = computed(() => budgetMatcher(categories.value))

  /**
   * Get the name of a budget: its own, or its category's, or its labels'
   */
  function nameOf(budget: BudgetWithRules): string {
    const labelNames = budget.labelIds.flatMap(
      (labelId) => labelsById.value.get(labelId)?.name ?? [],
    )
    return (
      budget.name ||
      (budget.categoryId &&
        categoriesById.value.get(budget.categoryId)?.name) ||
      labelNames.join(', ') ||
      t(budget.income ? 'general.allIncome' : 'general.allExpenses')
    )
  }

  return {
    budgets: budgetList,
    matcher,
    nameOf,
    /**
     * The live queries behind the budgets, for `useFirstSync`
     */
    queries: { budgets, labels, amounts, categories: categoriesQuery },
  }
}

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const held = groups.get(key(row))
    if (held) {
      held.push(row)
    } else {
      groups.set(key(row), [row])
    }
  }
  return groups
}
