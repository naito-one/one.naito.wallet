import { and, eq, gte, not, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { inMainCurrency } from '~/lib/accounts'
import type { BudgetItem } from '~/lib/budgets'
import { debtCategoryKey } from '~/lib/categories'
import type { Money } from '~/lib/money'
import { convertMoney, rateInMain } from '~/lib/rates'

/**
 * Record or planned occurrence as budgets and projections see it, in the wallet's main currency
 */
export type ProjectedItem = BudgetItem & {
  id: string
  accountId: string
  /**
   * Key of its category, such as `transfers`
   */
  categoryKey: string | null
}

/**
 * Get the records from `from` on and the unsettled planned occurrences of a wallet, as budgets count them
 *
 * @param from Start of the earliest budget period shown. Null queries no record
 */
export default function useBudgetItems(
  walletId: MaybeRefOrGetter<string>,
  from: () => Date | null,
) {
  const id = toRef(walletId)
  const main = useMainCurrency()
  const { categories } = useWalletCategories(walletId)
  const { accounts } = useWalletAccounts(walletId)
  const { unsettledBetween, sharesByPlanned, labelsByPlanned, queries } =
    useWalletPlanned(walletId)

  const records = liveIncrementalQuery(
    () =>
      db
        .select({
          id: schema.records.id,
          accountId: schema.records.accountId,
          categoryId: schema.records.categoryId,
          value: inMainCurrency(schema.records.value).as('value'),
          datetime: schema.records.datetime,
          categoryKey: schema.categories.key,
        })
        .from(schema.records)
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .innerJoin(
          schema.wallets,
          eq(schema.wallets.id, schema.accounts.walletId),
        )
        .innerJoin(
          schema.categories,
          eq(schema.categories.id, schema.records.categoryId),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
            not(schema.records.deleted),
            recordsFrom(from()),
          ),
        ),
    schema.records.id,
  )

  const recordLabels = liveIncrementalQuery(
    () =>
      db
        .select({
          id: schema.recordLabels.id,
          recordId: schema.recordLabels.recordId,
          labelId: schema.recordLabels.labelId,
        })
        .from(schema.recordLabels)
        .innerJoin(
          schema.records,
          eq(schema.records.id, schema.recordLabels.recordId),
        )
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id.value),
            not(schema.recordLabels.deleted),
            recordsFrom(from()),
          ),
        ),
    schema.recordLabels.id,
  )

  const recordItems = computed<ProjectedItem[]>(() => {
    const labelIds = new Map<string, string[]>()
    for (const link of recordLabels.rows.value ?? []) {
      labelIds.set(link.recordId, [
        ...(labelIds.get(link.recordId) ?? []),
        link.labelId,
      ])
    }
    return (records.rows.value ?? []).map((record) => ({
      ...record,
      labelIds: labelIds.get(record.id) ?? [],
    }))
  })

  /**
   * Get the planned occurrences neither validated nor dismissed before `to`, each debt share as an item of its own. An overdue occurrence is dated `now`, as if it were handled then
   */
  function occurrences(to: Date, now: Date): ProjectedItem[] {
    const wallet = main.value
    if (!wallet) {
      return []
    }
    const rates = new Map(
      accounts.value.map((account) => [
        account.id,
        rateInMain(account, wallet),
      ]),
    )
    const keyed = new Map(
      categories.value.flatMap((category) =>
        category.key ? [[category.key, category]] : [],
      ),
    )
    const keys = new Map(
      categories.value.map((category) => [category.id, category.key]),
    )
    const item = (
      itemId: string,
      planned: schema.Planned,
      categoryId: string,
      value: Money,
      date: Date,
    ): ProjectedItem => ({
      id: itemId,
      accountId: planned.accountId,
      categoryId,
      categoryKey: keys.get(categoryId) ?? null,
      value: convertMoney(
        value,
        rates.get(planned.accountId) ?? wallet.rate,
        wallet.rate,
      ),
      datetime: date < now ? now : date,
      labelIds: (labelsByPlanned.value.get(planned.id) ?? []).map(
        (label) => label.id,
      ),
    })
    return unsettledBetween(new Date(0), to).flatMap(({ planned, date }) => {
      const occurrenceKey = `${planned.id}:${date.getTime()}`
      const own = item(
        occurrenceKey,
        planned,
        planned.categoryId,
        planned.value,
        date,
      )
      // each debt share is a separate record, next to the record of the planned payment
      const shares = (sharesByPlanned.value.get(planned.id) ?? []).flatMap(
        (share) => {
          const category = keyed.get(debtCategoryKey(share.value))
          return category
            ? [
                item(
                  `${occurrenceKey}:${share.debtId}`,
                  planned,
                  category.id,
                  share.value,
                  date,
                ),
              ]
            : []
        },
      )
      return [own, ...shares]
    })
  }

  return {
    records: recordItems,
    occurrences,
    /**
     * The live queries behind the items, for `useFirstSync`
     */
    queries: {
      records,
      recordLabels,
      planned: queries.planned,
      plannedLabels: queries.plannedLabels,
      shares: queries.shares,
      entries: queries.entries,
      plannedRecords: queries.records,
    },
  }
}

function recordsFrom(from: Date | null) {
  return from ? gte(schema.records.datetime, from) : sql`false`
}
