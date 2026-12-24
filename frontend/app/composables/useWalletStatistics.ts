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
  inMainCurrency,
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
  type Range,
} from '~/lib/spans'
import type { StatisticsRecord } from '~/lib/statistics'

/**
 * Record fields queried for statistics, with the key of its category and the other side of a transfer
 *
 * The key tells transfers and adjustments apart from income and expenses. The filters read the other side
 */
export type StatisticsRow = StatisticsRecord &
  Pick<schema.Record, 'transferId'> & {
    categoryKey: string | null
  }

/**
 * Account with its current balance, and its balances at the start and end of the shown period, all in the wallet's main currency
 */
export type AccountBalances = AccountWithBalance & {
  opening: Money
  closing: Money
}

/**
 * Returns true if the record is an income or an expense, not a transfer or an adjustment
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
 * Query the data of the statistics page, filtered in SQL by the span and the text only
 *
 * Every amount is converted to the wallet's main currency, so records and balances of every account add up
 *
 * One query covers the shown period, the period before and the same period a year ago. The other filters work in memory, so changing them runs no query
 *
 * @param labelsWanted Whether to query record labels. They cost about as much as the records
 */
export default function useWalletStatistics(
  walletId: MaybeRefOrGetter<string>,
  filter: () => RecordFilter,
  labelsWanted: MaybeRefOrGetter<boolean>,
) {
  const id = toRef(walletId)

  const { span, range, start, text } = recordQueryInputs(filter)

  const previous = computed(() =>
    previousRange(span.value, range.value, start.value),
  )
  const lastYear = computed(() => lastYearRange(range.value))
  const next = computed(() => nextRange(span.value, range.value, start.value))

  /**
   * Range covering the three compared periods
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
          transferId: schema.records.transferId,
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
          // aliased, because the live query's view can't have several columns named `coalesce`
          // exclusive, like the period's records, so a record on the boundary counts once
          opening: inMainCurrency(balanceBefore(sql`${range.value.from}`)).as(
            'opening',
          ),
          closing: inMainCurrency(balanceBefore(sql`${range.value.to}`)).as(
            'closing',
          ),
          // leave out future records, so the balance is today's
          balance: inMainCurrency(balanceAsOf(sql`now()`)).as('balance'),
        })
        .from(schema.accounts)
        .innerJoin(
          schema.wallets,
          eq(schema.wallets.id, schema.accounts.walletId),
        )
        .leftJoin(
          schema.records,
          eq(schema.records.accountId, schema.accounts.id),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
          ),
        )
        .groupBy(schema.accounts.id, schema.wallets.id),
    schema.accounts.id,
  )

  // `false` when labels aren't wanted, which the database answers without reading rows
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
            gte(schema.records.datetime, queryWindow.value.from),
            lt(schema.records.datetime, queryWindow.value.to),
            toValue(labelsWanted) ? undefined : sql`false`,
          ),
        ),
    schema.recordLabels.id,
  )

  /**
   * Ids of the records shown in full, the highest expenses of the period
   */
  // queried by id, so the main query doesn't read the wide payee and description columns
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
   * Label ids of each record, by record id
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
   * Get the balance of the given accounts when the shown period started
   */
  function openingOf(accountIds: string[]): Money {
    return sumMoney(shownAccounts(accountIds).map((account) => account.opening))
  }

  /**
   * Get the current balance of the given accounts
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
     * The live queries behind the statistics, to tell when they are loading
     */
    queries: { records, accounts, recordLabels },
  }
}
