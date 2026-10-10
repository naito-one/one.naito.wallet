import {
  and,
  eq,
  getTableColumns,
  gte,
  inArray,
  lt,
  not,
  sql,
} from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  balanceAsOf,
  balanceBefore,
  type AccountWithBalance,
} from '~/lib/accounts'
import { ADJUSTMENTS, TRANSFERS } from '~/lib/categories'
import { addMoney, ZERO_MONEY, type Money } from '~/lib/money'
import {
  recordFilterConditions,
  recordQueryInputs,
  type RecordFilter,
} from '~/lib/recordFilter'
import {
  lastYearRange,
  nextRange,
  previousRange,
  SPANS,
  type Range,
} from '~/lib/spans'
import type { StatisticsRecord } from '~/lib/statistics'

/**
 * A record of the statistics window, which is the five fields every chart reads plus the key of its category
 *
 * The key tells a transfer and an adjustment apart from money the wallet earned or spent: a balance counts both, while every cash flow figure leaves them out
 */
export type StatisticsRow = StatisticsRecord & {
  categoryKey: string | null
}

/**
 * An account with what it holds now, what it held when the shown period started, and what it held when it ended
 */
export type AccountBalances = AccountWithBalance & {
  opening: Money
  closing: Money
}

/**
 * Whether a record is money the wallet earned or spent, rather than money it moved between its own accounts or a correction to an account's balance
 */
export function isCashFlowRow(row: StatisticsRow): boolean {
  return row.categoryKey !== TRANSFERS && row.categoryKey !== ADJUSTMENTS
}

function sumMoney(values: Iterable<Money>): Money {
  let sum = ZERO_MONEY
  for (const value of values) {
    sum = addMoney(sum, value)
  }
  return sum
}

/**
 * Everything the statistics page reads, narrowed in SQL by the span and the text only
 *
 * The window the records query covers is wider than the shown period, since every tab compares it against the period before and against the same period a year ago, and all three are read off the same rows. Everything else — the accounts, the categories, the labels and the side of zero — narrows those rows in memory, so touching one of those controls reopens nothing (docs/decisions.md)
 *
 * The caller's page has to declare the `accounts`, `categories`, `labels`, `records` and `record_labels` streams in its route meta
 *
 * @param labelsWanted Whether the label links are read, which only the label filter and the expenses-by-label chart need. They are about as expensive to query as the records themselves, so a tab reading neither asks for none of them
 */
export default function useWalletStatistics(
  walletId: MaybeRefOrGetter<string>,
  filter: () => RecordFilter,
  labelsWanted: MaybeRefOrGetter<boolean>,
) {
  const id = () => toValue(walletId)

  const { range, text } = recordQueryInputs(filter)

  /**
   * The span the picker is on, or null for a start and an end no span describes
   */
  const span = computed(() => SPANS[filter().spanIndex] ?? null)

  const previous = computed(() => previousRange(span.value, range.value))
  const lastYear = computed(() => lastYearRange(range.value))
  const next = computed(() => nextRange(span.value, range.value))

  /**
   * Everything the three compared periods cover together, which is what one query reads so that switching tab asks the database for nothing
   */
  const queryWindow = computed<Range>(() => ({
    from: new Date(
      Math.min(previous.value.from.getTime(), lastYear.value.from.getTime()),
    ),
    to: range.value.to,
  }))

  const records = liveIncrementalQuery(
    () =>
      db
        .select({
          id: schema.records.id,
          accountId: schema.records.accountId,
          categoryId: schema.records.categoryId,
          value: schema.records.value,
          datetime: schema.records.datetime,
          categoryKey: schema.categories.key,
        })
        .from(schema.records)
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .innerJoin(
          schema.categories,
          eq(schema.categories.id, schema.records.categoryId),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id()),
            not(schema.accounts.deleted),
            not(schema.records.deleted),
            recordFilterConditions(queryWindow.value, text.value),
          ),
        ),
    schema.records.id,
  )

  const accounts = liveIncrementalQuery(
    () =>
      db
        .select({
          ...getTableColumns(schema.accounts),
          // both ends are exclusive, the way the period's records are cut, so a record dated on either boundary is counted once rather than twice or not at all
          opening: balanceBefore(sql`${range.value.from}`),
          closing: balanceBefore(sql`${range.value.to}`),
          // records dated in the future are left out, so the balance is what the account holds today
          balance: balanceAsOf(sql`now()`),
        })
        .from(schema.accounts)
        .leftJoin(
          schema.records,
          eq(schema.records.accountId, schema.accounts.id),
        )
        .where(
          and(eq(schema.accounts.walletId, id()), not(schema.accounts.deleted)),
        )
        .groupBy(schema.accounts.id),
    schema.accounts.id,
  )

  // the links of the window's records, which the tabs that read no label never ask for: `false` is a condition the database answers without touching a row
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
            eq(schema.accounts.walletId, id()),
            not(schema.recordLabels.deleted),
            gte(schema.records.datetime, queryWindow.value.from),
            lt(schema.records.datetime, queryWindow.value.to),
            toValue(labelsWanted) ? undefined : sql`false`,
          ),
        ),
    schema.recordLabels.id,
  )

  /**
   * The ids of the records shown in full, which is the highest expenses of the period
   *
   * The charts read five columns of every record of the window, and a list of records needs the payee and the description too. Those are the two widest columns of the table, so the handful of rows a list shows are asked for by id rather than widening the query behind every chart
   */
  const detailIds = ref<string[]>([])

  const details = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.records))
        .from(schema.records)
        .where(
          and(
            not(schema.records.deleted),
            detailIds.value.length > 0
              ? inArray(schema.records.id, detailIds.value)
              : sql`false`,
          ),
        ),
    schema.records.id,
  )

  const rows = computed<StatisticsRow[]>(() => records.rows.value ?? [])

  const accountList = computed<AccountBalances[]>(
    () => accounts.rows.value ?? [],
  )

  /**
   * The ids of the labels each record of the window carries, which is what the label filter and the label totals read
   */
  const labelIdsByRecord = computed(() => {
    const byRecord = new Map<string, Set<string>>()
    for (const link of recordLabels.rows.value ?? []) {
      const held = byRecord.get(link.recordId)
      if (held) {
        held.add(link.labelId)
      } else {
        byRecord.set(link.recordId, new Set([link.labelId]))
      }
    }
    return byRecord
  })

  /**
   * What the accounts the filter names held when the shown period started, which is where the balance trend begins
   */
  function openingOf(accountIds: string[]): Money {
    return sumMoney(shownAccounts(accountIds).map((account) => account.opening))
  }

  /**
   * What the accounts the filter names hold now, which is where a projection of the period ahead starts
   */
  function currentOf(accountIds: string[]): Money {
    return sumMoney(shownAccounts(accountIds).map((account) => account.balance))
  }

  function shownAccounts(accountIds: string[]): AccountBalances[] {
    if (accountIds.length === 0) {
      return accountList.value
    }
    return accountList.value.filter((account) =>
      accountIds.includes(account.id),
    )
  }

  return {
    range,
    previous,
    lastYear,
    next,
    queryWindow,
    span,
    rows,
    accounts: accountList,
    shownAccounts,
    labelIdsByRecord,
    openingOf,
    currentOf,
    detailIds,
    details: computed(() => details.rows.value ?? []),
    /**
     * The live queries behind the statistics, for the caller to pass to `useFirstSync`
     */
    queries: { records, accounts, recordLabels },
  }
}
