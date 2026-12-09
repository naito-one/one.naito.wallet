import { DateTime } from 'luxon'
import { hexColor, nameColor } from '~/utils'
import type * as schema from '~/db/schema'
import {
  ADJUSTMENTS,
  defaultCategoryId,
  defaultCategoryRows,
  KEYED_CATEGORY_PATHS,
  NEW_CATEGORY_COLOR,
  NEW_CATEGORY_ICON,
  TRANSFERS,
} from '../categories'
import { DEFAULT_CURRENCY, parseCurrency } from '../currencies'
import { toMoney } from '../money'
import {
  deviceZone,
  normaliseRule,
  occurrenceId,
  occurrencesBetween,
  occurrencesThrough,
  untilOf,
} from '../recurrence'
import { newIdKey } from '../uuid'
import {
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import type { SqliteFile, SqliteRow, SqliteValue } from './sqlite'
import {
  RANDOM_IDS,
  type IdSource,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'

/**
 * Path of the default category for each category and group of a new Actual budget, by name
 *
 * Actual creates them in English. Starter categories missing here, such as "Bills", have no default of the same meaning, so we import them under their own name
 */
const STARTER_PATHS: Readonly<Record<string, string>> = {
  Income: 'Income',
  'Starting Balances': KEYED_CATEGORY_PATHS[ADJUSTMENTS]!,
  Food: 'Food, drinks',
  'Investments and Savings': 'Investments',
  Savings: 'Investments/Savings',
}

/**
 * Matches a tag in notes. A doubled `#` escapes it
 */
// Actual's own, see its `extractTagsFromText`
const TAG = /(?<!#)#([^#\s]+)/g

/**
 * Condition or action of an Actual rule
 */
interface RuleItem {
  op: string
  field?: string
  value: unknown
  options?: { splitIndex?: number }
}

/**
 * Public names of rule fields, by the name Actual stores. Actual stores the column names of its transactions table
 */
const PUBLIC_FIELDS: Readonly<Record<string, string>> = {
  acct: 'account',
  description: 'payee',
}

const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly']

/**
 * Recurring date of an Actual schedule
 */
interface RecurConfig {
  frequency: string
  interval?: number
  /**
   * Days of a monthly schedule. `day` holds a day of the month, and a weekday such as `FR` holds its rank in the month. -1 means the last one
   */
  patterns?: { type: string; value: number }[]
  start: string
  endMode?: string
  endOccurrences?: number
  endDate?: string
}

function text(value: SqliteValue | undefined): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function flag(row: SqliteRow | undefined, column: string): boolean {
  return Number(row?.[column]) === 1
}

function alive(row: SqliteRow): boolean {
  return !flag(row, 'tombstone')
}

function bySortOrder(a: SqliteRow, b: SqliteRow): number {
  return Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
}

/**
 * Get midnight in `zone` of a day Actual stores as `20261209` or writes as `2026-12-09`. Null if it is neither
 */
function dayOf(value: unknown, zone: string): Date | null {
  const match = /^(\d{4})-?(\d{2})-?(\d{2})$/.exec(String(value))
  if (!match) {
    return null
  }
  const [, year, month, day] = match.map(Number)
  const date = DateTime.fromObject({ year, month, day }, { zone })
  return date.isValid ? date.toJSDate() : null
}

/**
 * Get an amount Actual stores in hundredths, whatever the currency
 */
function amountOf(cents: number) {
  return toMoney(cents / 100, 2)
}

function ruleItems(json: SqliteValue | undefined): RuleItem[] {
  try {
    const items: unknown = JSON.parse(String(json))
    return Array.isArray(items)
      ? (items as RuleItem[]).map((item) => ({
          ...item,
          field: item.field && (PUBLIC_FIELDS[item.field] ?? item.field),
        }))
      : []
  } catch {
    return []
  }
}

/**
 * Get the RRULEs of a recurring date, without DTSTART. Empty if Actual wrote a frequency we don't know
 *
 * Patterns with both days of the month and weekdays give two rules, because one RRULE can't hold their union. Actual's option to move a payment off the weekend is ignored
 */
function recurrenceRules(config: RecurConfig, zone: string): string[] {
  if (!FREQUENCIES.includes(config.frequency)) {
    return []
  }
  const base = [`FREQ=${config.frequency.toUpperCase()}`]
  if (config.interval && config.interval > 1) {
    base.push(`INTERVAL=${config.interval}`)
  }
  if (config.endMode === 'after_n_occurrences' && config.endOccurrences) {
    base.push(`COUNT=${config.endOccurrences}`)
  }
  const end = config.endMode === 'on_date' ? dayOf(config.endDate, zone) : null
  if (end) {
    base.push(`UNTIL=${untilOf(end, zone)}`)
  }
  // Actual reads patterns on monthly schedules only
  const patterns = config.frequency === 'monthly' ? (config.patterns ?? []) : []
  const days = patterns.filter((pattern) => pattern.type === 'day')
  const weekdays = patterns.filter((pattern) => pattern.type !== 'day')
  const rules = [
    days.length > 0 &&
      `BYMONTHDAY=${days.map((pattern) => pattern.value).join(',')}`,
    weekdays.length > 0 &&
      `BYDAY=${weekdays.map((pattern) => `${pattern.value}${pattern.type.slice(0, 2).toUpperCase()}`).join(',')}`,
  ]
    .filter((field) => field !== false)
    .map((field) => [...base, field].join(';'))
  return rules.length > 0 ? rules : [base.join(';')]
}

/**
 * Get the rule ending on the day of `last`, instead of its own end
 */
function endingOn(rule: string, last: Date, zone: string): string {
  const fields = rule
    .split(';')
    .filter((field) => !/^(COUNT|UNTIL)=/.test(field))
  return [...fields, `UNTIL=${untilOf(last, zone)}`].join(';')
}

/**
 * Get the free occurrence nearest to `date`. Undefined if every occurrence is claimed
 *
 * On a tie we pick the later one, because Actual counts a payment made up to two days early
 *
 * @param occurrences Sorted by date
 */
function nearestFree<T extends { date: Date; claimed: boolean }>(
  occurrences: T[],
  date: Date,
): T | undefined {
  let later = occurrences.findIndex((occurrence) => occurrence.date >= date)
  if (later === -1) {
    later = occurrences.length
  }
  let earlier = later - 1
  while (later < occurrences.length && occurrences[later]!.claimed) {
    later++
  }
  while (earlier >= 0 && occurrences[earlier]!.claimed) {
    earlier--
  }
  const after = occurrences[later]
  const before = occurrences[earlier]
  if (!after || !before) {
    return after ?? before
  }
  return after.date.getTime() - date.getTime() <=
    date.getTime() - before.date.getTime()
    ? after
    : before
}

/**
 * Transactions of an Actual schedule that paid one occurrence: one transaction, the two halves of a transfer, or the parts of a split
 */
interface Payment {
  date: Date
  transactions: SqliteRow[]
  /**
   * True for the parts of a split. No single part pays the whole occurrence
   */
  split: boolean
}

interface ActualImport {
  contents: Map<ClientSyncTable, Row[]>
  recordCount: number
}

function buildActual(
  file: SqliteFile,
  wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
  currency: string,
  categoryNames: Partial<Record<string, string>> = {},
  sourceIds: IdSource = RANDOM_IDS,
): ActualImport {
  const walletId = wallet.id
  const created = new Date()
  const zone = deviceZone()
  const rows: Partial<Record<SyncTableName, Row[]>> = {}
  const push = (name: SyncTableName, row: Row) => {
    ;(rows[name] ??= []).push(row)
  }
  const table = (name: string) => file.table(name) ?? []

  const accountIds = new Map<string, string>()
  for (const account of table('accounts').filter(alive).sort(bySortOrder)) {
    const id = sourceIds.id(`account:${String(account.id)}`)
    accountIds.set(String(account.id), id)
    const name = text(account.name) ?? 'Account'
    push('accounts', {
      id,
      walletId,
      name,
      color: nameColor(name),
      currency,
      created,
    })
  }

  const categoryOf = (path: string) => defaultCategoryId(wallet.idKey, path)
  const transfersCategory = categoryOf(KEYED_CATEGORY_PATHS[TRANSFERS]!)
  const adjustmentsCategory = categoryOf(KEYED_CATEGORY_PATHS[ADJUSTMENTS]!)
  const incomeCategory = categoryOf('Income')
  const othersCategory = categoryOf('Others')
  for (const row of defaultCategoryRows(wallet, categoryNames)) {
    push('categories', row)
  }
  // categories by Actual id, groups included
  const categoryIds = new Map<string, string>()
  const addCategory = (row: SqliteRow, parent: string | null) => {
    const name = text(row.name) ?? 'Category'
    const starter = STARTER_PATHS[name]
    if (starter) {
      categoryIds.set(String(row.id), categoryOf(starter))
      return
    }
    const id = sourceIds.id(`category:${String(row.id)}`)
    categoryIds.set(String(row.id), id)
    push('categories', {
      id,
      walletId,
      categoryId: parent,
      name,
      color: NEW_CATEGORY_COLOR,
      icon: NEW_CATEGORY_ICON,
      key: null,
    })
  }
  for (const group of table('category_groups')
    .filter(alive)
    .sort(bySortOrder)) {
    addCategory(group, null)
  }
  for (const row of table('categories').filter(alive).sort(bySortOrder)) {
    addCategory(row, categoryIds.get(String(row.cat_group)) ?? null)
  }
  // a merged category points to the one it was merged into
  const categoryMapping = new Map(
    table('category_mapping').map((row) => [
      String(row.id),
      String(row.transferId),
    ]),
  )
  const categoryFor = (value: unknown) =>
    value == null
      ? undefined
      : categoryIds.get(categoryMapping.get(String(value)) ?? String(value))

  const payees = new Map(
    table('payees')
      .filter(alive)
      .map((row) => [String(row.id), row]),
  )
  // a merged payee points to the one it was merged into
  const payeeMapping = new Map(
    table('payee_mapping').map((row) => [String(row.id), String(row.targetId)]),
  )
  const payeeOf = (value: unknown) =>
    value == null
      ? undefined
      : payees.get(payeeMapping.get(String(value)) ?? String(value))
  /**
   * Get the name of a payee, or null for the payee of a transfer
   */
  const payeeName = (payee: SqliteRow | undefined) =>
    text(payee?.transfer_acct) ? null : text(payee?.name)

  const tagColors = new Map(
    table('tags')
      .filter(alive)
      .map((row) => [String(row.tag), hexColor(row.color)]),
  )
  const labelIds = new Map<string, string>()
  /**
   * Get the labels of the tags in `notes`, creating them on first use
   */
  const labelsOf = (notes: string | null) => {
    const names = new Set(
      [...(notes ?? '').matchAll(TAG)].map((match) => match[1]!),
    )
    return [...names].map((name) => {
      let id = labelIds.get(name)
      if (!id) {
        id = sourceIds.id(`tag:${name}`)
        labelIds.set(name, id)
        push('labels', {
          id,
          walletId,
          name,
          color: tagColors.get(name) ?? nameColor(name),
          created,
        })
      }
      return { name, id }
    })
  }

  // the transactions Actual shows, see its `v_transactions_internal_alive` view
  const transactions = table('transactions')
  const byId = new Map(transactions.map((row) => [String(row.id), row]))
  const shown = transactions.filter((row) => {
    const parent = byId.get(String(row.parent_id))
    return (
      alive(row) &&
      dayOf(row.date, zone) !== null &&
      accountIds.has(String(row.acct)) &&
      (!flag(row, 'isChild') || (parent !== undefined && alive(parent)))
    )
  })
  const splitIds = new Set(
    shown
      .filter((row) => flag(row, 'isChild'))
      .map((row) => String(row.parent_id)),
  )
  // a split becomes its parts. One without parts left stays whole
  const kept = shown.filter((row) => !splitIds.has(String(row.id)))
  const keptIds = new Set(kept.map((row) => String(row.id)))
  const amount = (row: SqliteRow) => Number(row.amount) || 0
  const dateOf = (row: SqliteRow) => dayOf(row.date, zone)!

  // planned payment and record id of each transaction a schedule paid, by Actual id. The id is null when the transaction doesn't stand for an occurrence
  const links = new Map<string, { plannedId: string; id: string | null }>()

  const rules = new Map(
    table('rules')
      .filter(alive)
      .map((row) => [String(row.id), row]),
  )
  // Actual's `v_schedules` view uses the local next date only while its timestamp matches the base one
  const nextDates = new Map(
    table('schedules_next_date')
      .filter(alive)
      .map((row) => [
        String(row.schedule_id),
        row.local_next_date_ts === row.base_next_date_ts
          ? row.local_next_date
          : row.base_next_date,
      ]),
  )
  for (const schedule of table('schedules').filter(alive).sort(bySortOrder)) {
    const rule = rules.get(String(schedule.rule))
    const conditions = ruleItems(rule?.conditions)
    const condition = (field: string, ops: string[]) =>
      conditions.find((item) => item.field === field && ops.includes(item.op))
    const dateValue = condition('date', ['is', 'isapprox'])?.value
    if (!dateValue) {
      continue
    }
    const scheduleId = String(schedule.id)
    const payments = schedulePayments(scheduleId, shown, kept, keptIds, dateOf)

    const accountId =
      accountIds.get(String(condition('account', ['is'])?.value)) ??
      accountIds.get(String(payments[0]?.transactions[0]?.acct)) ??
      accountIds.values().next().value
    if (!accountId) {
      continue
    }
    const payee = payeeOf(condition('payee', ['is'])?.value)
    const toAccountId = text(payee?.transfer_acct)
      ? (accountIds.get(String(payee!.transfer_acct)) ?? null)
      : null
    const amountCondition = condition('amount', ['is', 'isapprox', 'isbetween'])
    const range = amountCondition?.value as
      { num1?: number; num2?: number } | undefined
    const cents =
      amountCondition?.op === 'isbetween'
        ? ((Number(range?.num1) || 0) + (Number(range?.num2) || 0)) / 2
        : Number(amountCondition?.value) || 0
    // actions of the parts of a split schedule have a split index
    const actions = ruleItems(rule?.actions).filter(
      (item) => item.op === 'set' && !item.options?.splitIndex,
    )
    const notes = text(
      actions.find((item) => item.field === 'notes')?.value as SqliteValue,
    )
    const categoryId =
      categoryFor(actions.find((item) => item.field === 'category')?.value) ??
      (text(payee?.transfer_acct)
        ? transfersCategory
        : cents > 0
          ? incomeCategory
          : othersCategory)
    const next =
      dayOf(nextDates.get(scheduleId), zone) ??
      dayOf(typeof dateValue === 'string' ? dateValue : null, zone)
    const completed = flag(schedule, 'completed')

    const variants =
      typeof dateValue === 'string'
        ? [{ startDate: dayOf(dateValue, zone), rule: null as string | null }]
        : recurrenceRules(dateValue as RecurConfig, zone).map((code) => {
            const startDate = dayOf((dateValue as RecurConfig).start, zone)
            return {
              startDate,
              rule: startDate && normaliseRule(code, startDate, zone),
            }
          })
    const planned = variants.flatMap(({ startDate, rule }, index) => {
      if (!startDate) {
        return []
      }
      const key =
        index === 0
          ? `schedule:${scheduleId}`
          : `schedule:${scheduleId}:${index}`
      let recurrenceRule = rule
      // a completed schedule ends on its last occurrence. Without any occurrence, it becomes one-time on its start date, and we dismiss that date
      if (completed && rule && next) {
        // the next date of a schedule that ran out of occurrences is its last occurrence, so we include it
        const last = occurrencesBetween(
          startDate,
          rule,
          startDate,
          new Date(next.getTime() + 1),
          zone,
        ).at(-1)
        recurrenceRule = last ? endingOn(rule, last, zone) : null
      }
      return [
        {
          id: sourceIds.id(key),
          idKey: sourceIds.idKey(key),
          key,
          startDate,
          recurrenceRule,
        },
      ]
    })

    for (const row of planned) {
      push('planned', {
        id: row.id,
        accountId,
        toAccountId,
        categoryId,
        debtId: null,
        name: text(schedule.name) ?? payeeName(payee) ?? '',
        value: amountOf(cents),
        payee: payeeName(payee),
        description: notes,
        startDate: row.startDate,
        recurrenceRule: row.recurrenceRule,
        timezone: zone,
        autoValidate: flag(schedule, 'posts_transaction'),
        idKey: row.idKey,
        created,
      })
      for (const label of labelsOf(notes)) {
        push('planned_labels', {
          id: sourceIds.id(`planned_label:${row.key}:${label.name}`),
          plannedId: row.id,
          labelId: label.id,
        })
      }
    }
    if (planned.length === 0) {
      continue
    }

    // we expand up to the first occurrence after the next date and the last payment, so an early payment still finds its occurrence
    const bound = payments.reduce(
      (latest, payment) => (payment.date > latest ? payment.date : latest),
      next ?? planned[0]!.startDate,
    )
    const occurrences = planned
      .flatMap((row) =>
        occurrencesThrough(
          row.startDate,
          row.recurrenceRule,
          zone,
          (date) => date > bound,
        ).map((date) => ({ planned: row, date, claimed: false })),
      )
      .sort((a, b) => a.date.getTime() - b.date.getTime())
    const dismiss = (row: (typeof planned)[number], date: Date) =>
      push('planned_entries', {
        id: occurrenceId(row.idKey, date, 'entry'),
        plannedId: row.id,
        plannedDate: date,
      })
    for (const payment of payments) {
      const occurrence = nearestFree(occurrences, payment.date)
      if (!occurrence) {
        for (const transaction of payment.transactions) {
          links.set(String(transaction.id), {
            plannedId: planned[0]!.id,
            id: null,
          })
        }
        continue
      }
      occurrence.claimed = true
      const { planned: row, date } = occurrence
      if (payment.split) {
        for (const transaction of payment.transactions) {
          links.set(String(transaction.id), { plannedId: row.id, id: null })
        }
        dismiss(row, date)
        continue
      }
      // the half on the planned payment's account takes the record id, the other half the incoming record id
      const [first, second] = [...payment.transactions].sort(
        (a, b) =>
          Number(accountIds.get(String(b.acct)) === accountId) -
          Number(accountIds.get(String(a.acct)) === accountId),
      )
      links.set(String(first!.id), {
        plannedId: row.id,
        id: occurrenceId(row.idKey, date, 'records'),
      })
      if (second) {
        links.set(String(second.id), {
          plannedId: row.id,
          id: occurrenceId(row.idKey, date, 'records:in'),
        })
      }
    }
    // Actual moves the next date past an occurrence once it is paid or skipped. An unpaid occurrence before the next date was skipped
    for (const { planned: row, date, claimed } of occurrences) {
      if (!claimed && (completed || (next !== null && date < next))) {
        dismiss(row, date)
      }
    }
  }

  // one id per transaction, because random ids differ on each call and a transfer needs its other half's id
  const recordIds = new Map<string, string>()
  const idOf = (transactionId: string) => {
    let id = recordIds.get(transactionId)
    if (!id) {
      id =
        links.get(transactionId)?.id ??
        sourceIds.id(`transaction:${transactionId}`)
      recordIds.set(transactionId, id)
    }
    return id
  }
  let recordCount = 0
  for (const transaction of kept) {
    const transactionId = String(transaction.id)
    const parent = flag(transaction, 'isChild')
      ? byId.get(String(transaction.parent_id))
      : undefined
    const payee = payeeOf(transaction.description)
    const pairId = text(transaction.transferred_id)
    const paired = pairId !== null && keptIds.has(pairId)
    const isTransfer = paired || text(payee?.transfer_acct) !== null
    const value = amount(transaction)
    const notes = [...new Set([text(parent?.notes), text(transaction.notes)])]
      .filter((note) => note !== null)
      .join(' – ')
    const description = notes === '' ? null : notes
    const id = idOf(transactionId)
    push('records', {
      id,
      accountId: accountIds.get(String(transaction.acct))!,
      categoryId:
        categoryFor(transaction.category) ??
        (flag(transaction, 'starting_balance_flag')
          ? adjustmentsCategory
          : isTransfer
            ? transfersCategory
            : value > 0
              ? incomeCategory
              : othersCategory),
      debtId: null,
      transferId: paired ? idOf(pairId) : null,
      plannedId: links.get(transactionId)?.plannedId ?? null,
      value: amountOf(value),
      payee:
        payeeName(payee) ??
        text(transaction.imported_description) ??
        text(parent?.imported_description),
      description,
      datetime: dateOf(transaction),
      created,
    })
    recordCount += 1
    for (const label of labelsOf(description)) {
      push('record_labels', {
        id: sourceIds.id(`record_label:${transactionId}:${label.name}`),
        recordId: id,
        labelId: label.id,
      })
    }
  }

  const contents = new Map<ClientSyncTable, Row[]>()
  for (const [name, list] of Object.entries(rows)) {
    contents.set(syncTables[name as SyncTableName], list)
  }
  return { contents, recordCount }
}

/**
 * Get the payments of a schedule, oldest first
 *
 * @param shown Transactions Actual shows, the parents of splits included
 * @param kept Transactions we import
 */
function schedulePayments(
  scheduleId: string,
  shown: SqliteRow[],
  kept: SqliteRow[],
  keptIds: Set<string>,
  dateOf: (row: SqliteRow) => Date,
): Payment[] {
  const payments = new Map<string, Payment>()
  for (const row of shown) {
    if (String(row.schedule) !== scheduleId) {
      continue
    }
    const id = String(row.id)
    // the parent and the parts of a split are one payment, keyed by the parent
    const splitId = flag(row, 'isChild')
      ? String(row.parent_id)
      : keptIds.has(id)
        ? null
        : id
    const pairId = text(row.transferred_id)
    const key =
      splitId ??
      (pairId !== null && keptIds.has(pairId) && pairId < id ? pairId : id)
    if (payments.has(key)) {
      continue
    }
    const transactions = splitId
      ? kept.filter((part) => String(part.parent_id) === splitId)
      : kept.filter(
          (other) =>
            String(other.id) === key ||
            (pairId !== null &&
              String(other.id) === (key === id ? pairId : id)),
        )
    payments.set(key, {
      date: dateOf(row),
      transactions,
      split: splitId !== null,
    })
  }
  return [...payments.values()].sort(
    (a, b) => a.date.getTime() - b.date.getTime(),
  )
}

export const actualFormat: ImportFormat = {
  name: 'actual',
  label: 'Actual Budget',

  detect(source: ImportSource): ImportDetection | null {
    const file = source.sqlite
    // tables only Actual has
    if (
      !file?.has('transactions') ||
      !file.has('payee_mapping') ||
      !file.has('category_mapping')
    ) {
      return null
    }
    // build once with a fake wallet, so the count matches what the import writes
    const counted = buildActual(
      file,
      { id: crypto.randomUUID(), idKey: newIdKey() },
      DEFAULT_CURRENCY,
    )
    const metadata = source.json as { budgetName?: unknown } | undefined
    const currency = (file.table('preferences') ?? []).find(
      (row) => row.id === 'defaultCurrencyCode',
    )?.value
    return {
      formatName: 'actual',
      formatVersion: null,
      recordCount: counted.recordCount,
      wallet: {
        name:
          typeof metadata?.budgetName === 'string' ? metadata.budgetName : null,
        currency: parseCurrency(text(currency) ?? '', []),
        rate: null,
        decimals: null,
      },
      // Actual has one currency for the whole budget
      currencies: [],
      // we map Actual's starter categories to the defaults, so we write them ourselves
      seedDefaults: false,
      build: (wallet, currency, categoryNames, ids) =>
        buildActual(file, wallet, currency, categoryNames, ids).contents,
    }
  },
}
