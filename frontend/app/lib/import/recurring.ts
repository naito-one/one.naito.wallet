import { and, inArray, isNull, lte, not } from 'drizzle-orm'
import { DateTime, Duration } from 'luxon'
import * as schema from '~/db/schema'
import { contentRows, type ClientSyncTable, type Row } from '~/sync/registry'
import type { LocalDb, LocalTx } from '~/sync/store'
import { moneyToNumber, type Money } from '../money'
import {
  deviceZone,
  occurrencesBetween,
  occurrencesFrom,
  recurrenceRule,
  startingRecurrence,
  type Recurrence,
} from '../recurrence'
import { derivedId, newIdKey } from '../uuid'
import { DUPLICATE_WINDOW, type ImportWallet, type ReviewedRow } from './review'
import { payeeKey } from './categorise'

/**
 * A payment of a series: a new row of the import, or a record the wallet holds
 */
export interface SeriesPayment {
  /**
   * Occurrence this payment pays, in the planned payment's schedule
   */
  date: Date
  /**
   * Key of the row. Null for a stored record
   */
  row: number | null
  /**
   * Id of the stored record, or the id the review gave the row's record
   */
  recordId: string
  categoryId: string | null
}

/**
 * Regular payments of one payee from one account, with amounts close to the latest one. The import writes them as one planned payment
 */
export interface DetectedSeries {
  /**
   * Account, direction of the money and payee of the payments. Stays the same when the review runs again
   */
  key: string
  /**
   * Schedule of the planned payment. Its other fields come from the latest row the import writes
   */
  planned: Pick<
    schema.Planned,
    | 'id'
    | 'idKey'
    | 'accountId'
    | 'value'
    | 'startDate'
    | 'recurrenceRule'
    | 'timezone'
  >
  /**
   * Oldest first
   */
  payments: SeriesPayment[]
  /**
   * Occurrences no payment of the series pays: those the payments missed, and those a row dated in the future falls on. Such a row becomes a one-time planned payment, so the series doesn't plan its occurrence too
   */
  unpaid: Date[]
}

interface Candidate {
  row: number | null
  id: string
  accountId: string
  value: Money
  payee: string | null
  description: string | null
  datetime: Date
  categoryId: string | null
}

// shortest first, since a tie between two schedules goes to the first
// `fewest` is how many payments a run needs. A shop visited often fits a short schedule a few times by chance
const RULES: readonly (Rule & { fewest: number })[] = [
  { frequency: 'weekly', interval: 1, fewest: 8 },
  { frequency: 'weekly', interval: 2, fewest: 4 },
  { frequency: 'monthly', interval: 1, fewest: 3 },
  { frequency: 'monthly', interval: 2, fewest: 3 },
  { frequency: 'monthly', interval: 3, fewest: 3 },
  { frequency: 'monthly', interval: 6, fewest: 3 },
  { frequency: 'yearly', interval: 1, fewest: 2 },
]

type Rule = Pick<Recurrence, 'frequency' | 'interval'>

const UNITS = {
  daily: 'days',
  weekly: 'weeks',
  monthly: 'months',
  yearly: 'years',
} as const

/**
 * Largest share of the planned amount a payment may differ by, and still pay it
 */
const AMOUNT_TOLERANCE = 0.1

/**
 * Returns true if `value` moves money the same way as `planned`, and differs from it by at most `AMOUNT_TOLERANCE`
 */
export function nearAmount(value: Money, planned: Money): boolean {
  const paid = moneyToNumber(value)
  const expected = moneyToNumber(planned)
  return (
    Math.sign(paid) === Math.sign(expected) &&
    Math.abs(paid - expected) <= Math.abs(expected) * AMOUNT_TOLERANCE
  )
}

// a yearly payment comes a month early at most, not half a year
const LONGEST_WINDOW = Duration.fromObject({ days: 31 }).toMillis()

/**
 * Get how far in ms a payment may be from the occurrence it pays: half the interval of `rule`, up to a month
 */
export function paymentWindow({ frequency, interval }: Rule): number {
  return Math.min(
    Duration.fromObject({ [UNITS[frequency]]: interval }).toMillis() / 2,
    LONGEST_WINDOW,
  )
}

/**
 * Get the key grouping the payments of one account, direction of the money and payee. Null when the payment has neither a payee nor a description
 */
function seriesKey(payment: {
  accountId: string
  value: Money
  payee: string | null
  description: string | null
}): string | null {
  const payee = payeeKey(payment)
  return payee
    ? JSON.stringify([
        payment.accountId,
        Math.sign(moneyToNumber(payment.value)),
        payee,
      ])
    : null
}

/**
 * Find the recurring payments among the new rows of a review, together with the records the wallet holds
 *
 * We group payments by account, direction of the money and payee, and keep those within `AMOUNT_TOLERANCE` of the latest amount. A series needs at least one new row. We skip a group when a planned payment of the wallet or of the file has the same account, direction and payee. Transfers, debts and records already in a planned payment are left out, so importing the same rows again finds nothing
 *
 * @param plannedRows Planned payments the import writes, such as those of a wallet export
 */
export async function detectSeries(
  tx: LocalDb | LocalTx,
  wallet: ImportWallet,
  rows: ReviewedRow[],
  plannedRows: Map<ClientSyncTable, Row[]>,
  now: Date,
): Promise<DetectedSeries[]> {
  const single = (row: ReviewedRow) => {
    const record = row.records[0]
    return row.status === 'new' &&
      row.records.length === 1 &&
      !row.validates &&
      !record!.transferId &&
      !record!.debtId &&
      !record!.plannedId &&
      !record!.shareOf
      ? { ...record!, row: row.key }
      : []
  }
  const pastRows = rows.filter((row) => !row.planned)
  const past = pastRows.flatMap(single)
  if (past.length === 0) {
    return []
  }
  // an old file still shows which payments were running when it was exported
  const end = new Date(
    Math.max(
      ...pastRows.flatMap((row) =>
        row.records.map((record) => record.datetime.getTime()),
      ),
    ),
  )
  const accountIds = [...new Set(past.map((one) => one.accountId))]
  const stored = await tx
    .select()
    .from(schema.records)
    .where(
      and(
        inArray(schema.records.accountId, accountIds),
        not(schema.records.deleted),
        isNull(schema.records.plannedId),
        isNull(schema.records.transferId),
        isNull(schema.records.debtId),
        isNull(schema.records.shareOf),
        lte(schema.records.datetime, now),
      ),
    )
  const plans = await tx
    .select()
    .from(schema.planned)
    .where(
      and(
        inArray(schema.planned.accountId, accountIds),
        not(schema.planned.deleted),
      ),
    )
  const covered = new Set(
    [...plans, ...contentRows(plannedRows, 'planned')].map((one) =>
      seriesKey(one as schema.Planned),
    ),
  )

  const groups = new Map<string, Candidate[]>()
  for (const candidate of [
    ...past,
    ...stored.map((record) => ({ ...record, row: null })),
  ]) {
    const key = seriesKey(candidate)
    if (key && !covered.has(key)) {
      const group = groups.get(key) ?? []
      group.push(candidate)
      groups.set(key, group)
    }
  }
  const future = rows
    .filter((row) => row.planned && !row.pending)
    .flatMap(single)

  const zone = deviceZone()
  return [...groups].flatMap(([key, group]) => {
    const run = bestRun(group, end, zone)
    return run && run.paid.some(({ payment }) => payment.row !== null)
      ? [series(key, run, wallet, zone, future, now)]
      : []
  })
}

/**
 * Get the run of `group` that pays the most occurrences of a schedule, then misses the fewest, then has the shortest interval
 *
 * We split the group by amount first. One payee may have several regular payments, such as a monthly fee and a yearly one
 *
 * @param end Date of the newest row of the file. A schedule whose second occurrence after the latest payment went by before it has stopped
 */
function bestRun(group: Candidate[], end: Date, zone: string) {
  const payments = group.sort(
    (a, b) => b.datetime.getTime() - a.datetime.getTime(),
  )
  const amounts: Candidate[][] = []
  for (const payment of payments) {
    const amount = amounts.find((one) =>
      nearAmount(payment.value, one[0]!.value),
    )
    if (amount) {
      amount.push(payment)
    } else {
      amounts.push([payment])
    }
  }
  const runs = amounts.flatMap((amount) =>
    RULES.flatMap(
      (rule) => fitSchedule(amount, payments, rule, end, zone) ?? [],
    ),
  )
  // stable, so a tie keeps the shortest rule
  runs.sort(
    (a, b) =>
      b.paid.length - a.paid.length || a.missed.length - b.missed.length,
  )
  return runs[0] ?? null
}

/**
 * Get the longest run of occurrences of `rule` that the payments of `amount` follow, ending on the latest one
 *
 * Each occurrence takes the nearest payment within `paymentWindow`, the nearest pairs first. Payments may miss a third of the occurrences, and must be at least half of the payments of `group` in the run. A run needs `fewest` payments, and starts with a paid occurrence. Null if no run fits
 *
 * @param amount Payments of close amounts, newest first
 * @param group Every payment of the payee, newest first
 */
function fitSchedule(
  amount: Candidate[],
  group: Candidate[],
  { fewest, ...rule }: (typeof RULES)[number],
  end: Date,
  zone: string,
) {
  if (amount.length < fewest) {
    return null
  }
  const latest = amount[0]!
  const window = paymentWindow(rule)
  const interval = Duration.fromObject({
    [UNITS[rule.frequency]]: rule.interval,
  }).toMillis()
  const step = (steps: number) =>
    DateTime.fromJSDate(latest.datetime, { zone })
      .plus({ [UNITS[rule.frequency]]: rule.interval * steps })
      .toJSDate()
  if (step(2).getTime() + window < end.getTime()) {
    return null
  }

  // newest first, back to the occurrence of the oldest payment
  const earliest = amount.at(-1)!.datetime.getTime()
  const dates = [latest.datetime]
  while (dates.at(-1)!.getTime() - window > earliest) {
    dates.push(step(-dates.length))
  }

  // the occurrences near a payment are the one its distance to the latest suggests, and its neighbours
  const pairs = amount
    .flatMap((payment) => {
      const guess = Math.round(
        (latest.datetime.getTime() - payment.datetime.getTime()) / interval,
      )
      return [guess - 1, guess, guess + 1].flatMap((index) => {
        const date = dates[index]
        const distance =
          date && Math.abs(date.getTime() - payment.datetime.getTime())
        return date && distance! <= window
          ? [{ payment, index, distance: distance! }]
          : []
      })
    })
    .sort((a, b) => a.distance - b.distance)
  const paidBy: (Candidate | undefined)[] = []
  const used = new Set<Candidate>()
  for (const { payment, index } of pairs) {
    if (!paidBy[index] && !used.has(payment)) {
      paidBy[index] = payment
      used.add(payment)
    }
  }

  let length = 0
  let paid = 0
  // the payments of the group from `first` to `last` are those in the run so far
  const first = group.findIndex((one) => one.datetime <= latest.datetime)
  let last = first
  dates.forEach((date, index) => {
    while (
      last < group.length &&
      group[last]!.datetime.getTime() >= date.getTime() - window
    ) {
      last += 1
    }
    if (paidBy[index]) {
      paid += 1
    }
    const count = index + 1
    if (
      paidBy[index] &&
      paid >= Math.max(fewest, Math.ceil((2 * count) / 3)) &&
      last - first <= 2 * paid
    ) {
      length = count
    }
  })
  if (length === 0) {
    return null
  }

  // the rule follows the latest payment's day, which a month too short for it moves
  const startDate = dates[length - 1]!
  const recurrence = recurrenceRule(
    { ...startingRecurrence(latest.datetime, zone), ...rule },
    latest.datetime,
    zone,
  )
  const occurrences = occurrencesFrom(startDate, recurrence, length, zone)
  // oldest first, like `occurrences`
  const run = Array.from({ length }, (_, i) => paidBy[length - 1 - i])
  return {
    startDate,
    rule: recurrence,
    window,
    latest,
    paid: run.flatMap((payment, i) =>
      payment ? [{ payment, date: occurrences[i]! }] : [],
    ),
    missed: run.flatMap((payment, i) => (payment ? [] : [occurrences[i]!])),
  }
}

/**
 * Build the series of `run`, with the occurrences that rows dated in the future fall on
 */
function series(
  key: string,
  run: NonNullable<ReturnType<typeof fitSchedule>>,
  wallet: ImportWallet,
  zone: string,
  future: Candidate[],
  now: Date,
): DetectedSeries {
  const { startDate, rule, window, latest, paid, missed } = run
  const later = future.filter(
    (one) => seriesKey(one) === key && nearAmount(one.value, latest.value),
  )
  const upcoming =
    later.length === 0
      ? []
      : occurrencesBetween(
          startDate,
          rule,
          now,
          new Date(
            Math.max(...later.map((one) => one.datetime.getTime())) +
              window +
              1,
          ),
          zone,
        )
  return {
    key,
    planned: {
      id: derivedId(
        wallet.idKey,
        JSON.stringify(['recurring', paid[0]!.payment.id]),
      ),
      idKey: newIdKey(),
      accountId: latest.accountId,
      value: latest.value,
      startDate,
      recurrenceRule: rule,
      timezone: zone,
    },
    payments: paid.map(({ payment, date }) => ({
      date,
      row: payment.row,
      recordId: payment.id,
      categoryId: payment.categoryId,
    })),
    unpaid: [
      ...missed,
      ...upcoming.filter((date) =>
        later.some(
          (one) => Math.abs(one.datetime.getTime() - date.getTime()) <= window,
        ),
      ),
    ],
  }
}
