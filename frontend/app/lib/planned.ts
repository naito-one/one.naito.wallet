import { and, eq, getTableColumns, inArray, not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import {
  debtCategory,
  findKeyedCategory,
  isTransfer,
  recordCategory,
  TRANSFERS,
} from './categories'
import { insertDebt, type DebtInput } from './debts'
import { moneyToNumber, type Money } from './money'
import {
  accountWallet,
  insertRecord,
  insertTransfer,
  recordPair,
  writeRecord,
  type RecordEdit,
  type RecordInput,
} from './records'
import {
  deviceZone,
  occurrenceId,
  occurrencesBetween,
  occurrencesFrom,
  occurrencesThrough,
} from './recurrence'

/**
 * What the user fills in for one planned payment
 *
 * `value` applies to `accountId` with the sign it carries, so a negative one is money leaving. The opposite of it reaches `toAccountId` when a planned transfer names one
 */
export interface PlannedInput {
  accountId: string
  /**
   * The account a planned transfer's money arrives on, or null when it leaves the wallet
   */
  toAccountId: string | null
  categoryId: string
  /**
   * The debt every record of this planned payment is booked on, or null
   */
  debtId: string | null
  labelIds: string[]
  name: string
  value: Money
  payee: string | null
  description: string | null
  startDate: Date
  /**
   * An RFC 5545 RRULE without its `DTSTART`, or null for a payment that happens once
   */
  recurrenceRule: string | null
  autoValidate: boolean
}

/**
 * Thrown when a start date would re-plan an occurrence that already has a record, which is the one refusal the form reports on the field itself
 */
export class StartDateError extends Error {}

/**
 * The zone a planned payment's schedule is expanded in
 *
 * A row written before the column existed, or by another implementation, is read as UTC, which every device agrees on even though it is not the zone the user meant
 */
export function plannedZone(planned: { timezone: string | null }): string {
  return planned.timezone ?? 'UTC'
}

/**
 * The schedule to put an existing record on, which is all that making it recurring asks of the user. Everything else about the planned payment is what the record already says
 */
export interface RecurringInput {
  name: string
  recurrenceRule: string | null
  autoValidate: boolean
}

/**
 * Attach exactly `labelIds` to `plannedId`, reviving the rows a label removed earlier left behind
 *
 * The same shape as `setLabels` in records.ts, deliberately written out again rather than shared: the two tables name their owner in different columns, and a version generic over both reads worse than either
 */
async function setLabels(tx: LocalTx, plannedId: string, labelIds: string[]) {
  const existing = await tx
    .select()
    .from(schema.plannedLabels)
    .where(eq(schema.plannedLabels.plannedId, plannedId))
  const wanted = new Set(labelIds)

  const revived = existing
    .filter((row) => wanted.has(row.labelId) && row.deleted)
    .map((row) => row.id)
  if (revived.length > 0) {
    await tx
      .update(schema.plannedLabels)
      .set({ deleted: false })
      .where(inArray(schema.plannedLabels.id, revived))
  }

  const removed = existing
    .filter((row) => !wanted.has(row.labelId) && !row.deleted)
    .map((row) => row.id)
  if (removed.length > 0) {
    await tx
      .update(schema.plannedLabels)
      .set({ deleted: true })
      .where(inArray(schema.plannedLabels.id, removed))
  }

  const held = new Set(existing.map((row) => row.labelId))
  const added = labelIds.filter((labelId) => !held.has(labelId))
  if (added.length > 0) {
    await tx
      .insert(schema.plannedLabels)
      .values(added.map((labelId) => ({ plannedId, labelId })))
  }
}

/**
 * Store a planned payment inside a transaction the caller owns
 *
 * @returns The new planned payment's id
 */
export async function insertPlanned(
  tx: LocalTx,
  input: PlannedInput,
): Promise<string> {
  const id = crypto.randomUUID()
  await tx.insert(schema.planned).values({
    id,
    accountId: input.accountId,
    toAccountId: input.toAccountId,
    categoryId: input.categoryId,
    debtId: input.debtId,
    name: input.name,
    value: input.value,
    payee: input.payee,
    description: input.description,
    startDate: input.startDate,
    recurrenceRule: input.recurrenceRule,
    timezone: deviceZone(),
    autoValidate: input.autoValidate,
    created: new Date(),
  })
  await setLabels(tx, id, input.labelIds)
  return id
}

/**
 * Overwrite a planned payment with what the user filled in
 *
 * Moving the start date re-plans every occurrence after it, so it is refused unless it falls after every occurrence a record was already written for. Nothing already validated is ever moved or dropped; the rule takes over from the new start date on
 *
 * @param now The moment the move is judged against, which decides how far ahead an occurrence could have been validated
 */
export async function writePlanned(
  tx: LocalTx,
  planned: schema.Planned,
  input: PlannedInput,
  now: Date = new Date(),
): Promise<void> {
  if (input.startDate.getTime() !== planned.startDate.getTime()) {
    const last = await lastValidatedOccurrence(tx, planned, now)
    if (last && input.startDate <= last) {
      throw new StartDateError(
        `A start date of ${input.startDate.toISOString()} would re-plan the occurrence of ${last.toISOString()}, which already has a record`,
      )
    }
  }
  await tx
    .update(schema.planned)
    .set({
      accountId: input.accountId,
      toAccountId: input.toAccountId,
      categoryId: input.categoryId,
      debtId: input.debtId,
      name: input.name,
      value: input.value,
      payee: input.payee,
      description: input.description,
      startDate: input.startDate,
      recurrenceRule: input.recurrenceRule,
      autoValidate: input.autoValidate,
    })
    .where(eq(schema.planned.id, planned.id))
  await setLabels(tx, planned.id, input.labelIds)
}

/**
 * Change only the schedule of a planned payment, which is what the form writes when the user changes the recurrence or auto-validation on one of its records
 *
 * The start date is untouched, so no occurrence already validated can be re-planned and there is nothing to refuse
 */
export async function writeSchedule(
  tx: LocalTx,
  planned: schema.Planned,
  input: RecurringInput,
): Promise<void> {
  await tx
    .update(schema.planned)
    .set({
      recurrenceRule: input.recurrenceRule,
      autoValidate: input.autoValidate,
    })
    .where(eq(schema.planned.id, planned.id))
}

/**
 * Soft delete a planned payment and its labels, so every device learns it is gone
 *
 * The records it produced are left alone and keep pointing at it: they are money that moved, not part of the plan
 */
export async function removePlanned(
  tx: LocalTx,
  planned: schema.Planned,
): Promise<void> {
  await tx
    .update(schema.planned)
    .set({ deleted: true })
    .where(eq(schema.planned.id, planned.id))
  await tx
    .update(schema.plannedLabels)
    .set({ deleted: true })
    .where(eq(schema.plannedLabels.plannedId, planned.id))
}

/**
 * Whether a planned payment moves money between accounts rather than in or out of the wallet
 *
 * Decided by its category the way a record's is, with `toAccountId` standing in for the pairing link, so a planned transfer whose destination account was deleted still reads as one
 */
export async function isPlannedTransfer(
  tx: LocalTx,
  planned: schema.Planned,
): Promise<boolean> {
  const [category] = await tx
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, planned.categoryId))
  return isTransfer(category, planned.toAccountId)
}

/**
 * The category a record of this planned payment is filed under, which is not always the one the user picked
 *
 * A debt's record takes the category the direction of the money calls for, and a transfer's takes the wallet's `transfers` category, both exactly as an ordinary record of each does
 */
async function occurrenceCategory(
  tx: LocalTx,
  planned: schema.Planned,
  input: RecordInput,
): Promise<string> {
  // a planned payment names no wallet of its own, so its account is what points at one
  const walletId = await accountWallet(tx, planned.accountId)
  if (planned.debtId) {
    return debtCategory(tx, walletId, input.value)
  }
  const categoryId = recordCategory({
    transfer: await isPlannedTransfer(tx, planned),
    stored: null,
    transfers: (await findKeyedCategory(tx, walletId, TRANSFERS)) ?? undefined,
    chosen: input.categoryId,
  })
  if (!categoryId) {
    throw new Error(
      `No category to store the occurrence of planned payment ${planned.id} under`,
    )
  }
  return categoryId
}

/**
 * Write the record one occurrence of a planned payment stands for
 *
 * The record is stored under the identifier the occurrence derives, so every device writes the same row for it and two devices validating it at once settle on one record rather than leaving two. A record already there is left exactly as it is, since it is a decision somebody made and the user may have changed the amount or the date on it since
 *
 * A planned transfer between two of the wallet's accounts writes both halves, each under its own derived identifier
 *
 * @param toAccountId Where the money arrives, for the one occurrence being validated. The planned payment's own destination by default, and null when the user says this time it left the wallet
 */
export async function validateOccurrence(
  tx: LocalTx,
  planned: schema.Planned,
  date: Date,
  input: RecordInput,
  toAccountId: string | null = planned.toAccountId,
): Promise<void> {
  const fields = {
    ...input,
    categoryId: await occurrenceCategory(tx, planned, input),
  }
  if (toAccountId && (await isPlannedTransfer(tx, planned))) {
    await insertTransfer(tx, fields, toAccountId, {
      fromId: occurrenceId(planned.id, date, 'records'),
      toId: occurrenceId(planned.id, date, 'records:in'),
      plannedId: planned.id,
      ifAbsent: true,
    })
    return
  }
  await insertRecord(tx, fields, {
    id: occurrenceId(planned.id, date, 'records'),
    plannedId: planned.id,
    debtId: planned.debtId,
    ifAbsent: true,
  })
}

/**
 * What a planned payment says one of its occurrences would be, which is what the form opens pre-filled with
 */
export async function occurrenceInput(
  tx: LocalTx,
  planned: schema.Planned,
  date: Date,
): Promise<RecordInput> {
  const labels = await tx
    .select({ labelId: schema.plannedLabels.labelId })
    .from(schema.plannedLabels)
    .where(
      and(
        eq(schema.plannedLabels.plannedId, planned.id),
        not(schema.plannedLabels.deleted),
      ),
    )
  return {
    accountId: planned.accountId,
    categoryId: planned.categoryId,
    labelIds: labels.map((label) => label.labelId),
    value: planned.value,
    payee: planned.payee,
    description: planned.description,
    datetime: date,
  }
}

/**
 * Record that the user does not want one occurrence, which is what keeps it from being offered again
 */
export async function dismissOccurrence(
  tx: LocalTx,
  planned: schema.Planned,
  date: Date,
): Promise<void> {
  const id = occurrenceId(planned.id, date, 'entry')
  const stored = await tx
    .insert(schema.plannedEntries)
    .values({ id, plannedId: planned.id, plannedDate: date })
    .onConflictDoNothing()
    .returning({ id: schema.plannedEntries.id })
  if (stored.length > 0) {
    return
  }
  // an entry the user restored earlier is soft deleted, and dismissing the occurrence again revives it
  await tx
    .update(schema.plannedEntries)
    .set({ deleted: false })
    .where(
      and(
        eq(schema.plannedEntries.id, id),
        eq(schema.plannedEntries.deleted, true),
      ),
    )
}

/**
 * Want a dismissed occurrence after all, which soft deletes its entry so every device learns the dismissal is gone
 */
export async function restoreOccurrence(
  tx: LocalTx,
  planned: schema.Planned,
  date: Date,
): Promise<void> {
  await tx
    .update(schema.plannedEntries)
    .set({ deleted: true })
    .where(
      and(
        eq(schema.plannedEntries.id, occurrenceId(planned.id, date, 'entry')),
        not(schema.plannedEntries.deleted),
      ),
    )
}

/**
 * The identifiers of every row this device holds for the occurrences of `plannedId`: the records that validated one, the entries that dismissed one, and every record ever written for one
 *
 * `written` holds the deleted records too, which is what tells an occurrence nothing has happened to from one whose record the user deleted. The first is the app's to write without being asked, the second is a decision the user made
 */
async function occurrenceRows(tx: LocalTx, plannedId: string) {
  const [records, entries] = await Promise.all([
    tx
      .select({ id: schema.records.id, deleted: schema.records.deleted })
      .from(schema.records)
      .where(eq(schema.records.plannedId, plannedId)),
    tx
      .select({ id: schema.plannedEntries.id })
      .from(schema.plannedEntries)
      .where(
        and(
          eq(schema.plannedEntries.plannedId, plannedId),
          not(schema.plannedEntries.deleted),
        ),
      ),
  ])
  return {
    records: new Set(
      records.filter((row) => !row.deleted).map((row) => row.id),
    ),
    written: new Set(records.map((row) => row.id)),
    entries: new Set(entries.map((row) => row.id)),
  }
}

/**
 * The occurrences of a planned payment the app offers the user, which is every one the schedule has produced so far and the first one still to come that nothing has settled
 *
 * A future occurrence the user has already validated or dismissed is on the list too, since the walk goes past it: there is always one occurrence left to act on, however far ahead the user works
 *
 * @param settled Whether an occurrence falling on that date already has a record or has been dismissed
 */
function offeredDates(
  planned: schema.Planned,
  now: Date,
  settled: (date: Date) => boolean,
): Date[] {
  return occurrencesThrough(
    planned.startDate,
    planned.recurrenceRule,
    plannedZone(planned),
    (date) => date > now && !settled(date),
  )
}

/**
 * Whether an occurrence of a planned payment is settled, told from the identifiers it derives
 *
 * @param holds Whether a row with that identifier exists, which is one of the planned payment's records or one of its entries
 */
function isSettled(
  plannedId: string,
  holds: (id: string) => boolean,
): (date: Date) => boolean {
  return (date) =>
    holds(occurrenceId(plannedId, date, 'records')) ||
    holds(occurrenceId(plannedId, date, 'records:in')) ||
    holds(occurrenceId(plannedId, date, 'entry'))
}

/**
 * The last occurrence of a planned payment a record was written for, or null while none was
 *
 * An occurrence is recognised by the identifier it derives rather than by any date stored on the record, since the user is free to move a validated record to another day and it stays the occurrence it was
 *
 * The walk reaches as far ahead as the app lets an occurrence be validated, which `offeredDates` decides, so that moving the start date past an occurrence the user already validated ahead of time never re-plans it
 */
export async function lastValidatedOccurrence(
  tx: LocalTx,
  planned: schema.Planned,
  now: Date = new Date(),
): Promise<Date | null> {
  const { records, entries } = await occurrenceRows(tx, planned.id)
  if (records.size === 0) {
    return null
  }
  const dates = offeredDates(
    planned,
    now,
    isSettled(planned.id, (id) => records.has(id) || entries.has(id)),
  )
  const derived = [...dates]
    .reverse()
    .find(
      (date) =>
        records.has(occurrenceId(planned.id, date, 'records')) ||
        records.has(occurrenceId(planned.id, date, 'records:in')),
    )

  // a record under none of those identifiers stands for the date it carries, the way `occurrenceList` shows it: that is what the record a planned payment was made out of is, and moving the start date past it would re-plan it too
  const derivedIds = new Set(
    dates.flatMap((date) => [
      occurrenceId(planned.id, date, 'records'),
      occurrenceId(planned.id, date, 'records:in'),
    ]),
  )
  const loose = await tx
    .select({ id: schema.records.id, datetime: schema.records.datetime })
    .from(schema.records)
    .where(
      and(
        eq(schema.records.plannedId, planned.id),
        not(schema.records.deleted),
      ),
    )
  const latestLoose = loose
    .filter((row) => !derivedIds.has(row.id))
    .map((row) => row.datetime)

  const candidates = [...(derived ? [derived] : []), ...latestLoose]
  if (candidates.length === 0) {
    return null
  }
  return candidates.reduce((one, other) => (other > one ? other : one))
}

/**
 * One occurrence of a planned payment, as a list shows it
 */
export interface Occurrence {
  /**
   * The date the schedule puts it on, which is not always the date of its record: the user is free to move a validated record to another day and it stays the occurrence it was
   */
  date: Date
  /**
   * The record that validated it, or null while nothing has
   */
  record: schema.Record | null
  /**
   * Whether the user said they do not want it
   */
  dismissed: boolean
  /**
   * Whether it is still to come, which is what makes it the one occurrence shown ahead of now
   */
  future: boolean
}

/**
 * The occurrences of a planned payment falling in a window that nothing has settled, which is what a projection of a period ahead is made of
 *
 * An occurrence the user has already validated or dismissed is left out, since its money is either in the records already or never coming
 *
 * @param records The planned payment's records, deleted ones already left out
 * @param dismissals Its entries, deleted ones already left out
 * @param to The end of the window, which it does not reach
 */
export function unsettledOccurrences(
  planned: schema.Planned,
  records: schema.Record[],
  dismissals: schema.PlannedEntry[],
  from: Date,
  to: Date,
): Date[] {
  const held = new Set([
    ...records.map((record) => record.id),
    ...dismissals.map((entry) => entry.id),
  ])
  const settled = isSettled(planned.id, (id) => held.has(id))
  return occurrencesBetween(
    planned.startDate,
    planned.recurrenceRule,
    from,
    to,
    plannedZone(planned),
  ).filter((date) => !settled(date))
}

/**
 * Every occurrence of a planned payment worth showing, newest first
 *
 * That is every occurrence the schedule has produced so far, the next one it will produce, and any record of the planned payment that belongs to no occurrence at all — which is what a record put on a schedule after the fact is
 *
 * @param records The planned payment's records, deleted ones already left out
 * @param dismissals Its entries, deleted ones already left out
 */
export function occurrenceList(
  planned: schema.Planned,
  records: schema.Record[],
  dismissals: schema.PlannedEntry[],
  now: Date,
): Occurrence[] {
  const dismissed = new Set(dismissals.map((entry) => entry.id))
  const byId = new Map(records.map((record) => [record.id, record]))
  const shown = new Set<string>()
  const dates = offeredDates(
    planned,
    now,
    isSettled(planned.id, (id) => byId.has(id) || dismissed.has(id)),
  )

  const occurrences = dates.map((date): Occurrence => {
    // a transfer writes two records for one occurrence, and the half the money leaves is the one that stands for it
    const leaving = byId.get(occurrenceId(planned.id, date, 'records'))
    const arriving = byId.get(occurrenceId(planned.id, date, 'records:in'))
    const record = leaving ?? arriving ?? null
    for (const half of [leaving, arriving]) {
      if (half) {
        shown.add(half.id)
      }
    }
    return {
      date,
      record,
      dismissed: dismissed.has(occurrenceId(planned.id, date, 'entry')),
      future: date > now,
    }
  })

  const byDate = new Map(
    occurrences.map((occurrence) => [occurrence.date.getTime(), occurrence]),
  )

  // a record that belongs to no occurrence still moved money, so it is on the list under its own date. both halves of a transfer are one line, the way one occurrence's two records are
  const loose: Occurrence[] = []
  for (const record of records) {
    // a half whose counterpart is already on the list is that same line, whatever identifier either of them carries
    if (
      shown.has(record.id) ||
      (record.transferId && shown.has(record.transferId))
    ) {
      continue
    }
    shown.add(record.id)
    if (record.transferId) {
      shown.add(record.transferId)
    }
    // the record a planned payment was made out of falls on an occurrence of its own schedule, which was dismissed so that materialising would not write it a second time. the record is what that occurrence did, so it reads as that one line rather than as a skipped line beside it
    const held = byDate.get(record.datetime.getTime())
    if (held && !held.record) {
      held.record = record
      held.dismissed = false
      continue
    }
    loose.push({
      date: record.datetime,
      record,
      dismissed: false,
      future: record.datetime > now,
    })
  }

  return [...occurrences, ...loose].sort(
    (one, other) => other.date.getTime() - one.date.getTime(),
  )
}

/**
 * Write the records of every occurrence that has come due, for the planned payments of `walletId` that validate themselves
 *
 * This is the one write the app makes without the user acting in the moment, so the caller only runs it on a device that has finished its first sync of `planned`, `planned_entries` and `records`. A device that already holds the row for an occurrence leaves it alone, which is what keeps it from overwriting what somebody edited (docs/decisions.md)
 *
 * @returns How many occurrences it wrote a record for
 */
export async function materialiseDue(
  tx: LocalTx,
  walletId: string,
  now: Date,
): Promise<number> {
  const due = await tx
    .select(getTableColumns(schema.planned))
    .from(schema.planned)
    .innerJoin(
      schema.accounts,
      eq(schema.accounts.id, schema.planned.accountId),
    )
    .where(
      and(
        eq(schema.accounts.walletId, walletId),
        not(schema.planned.deleted),
        eq(schema.planned.autoValidate, true),
      ),
    )

  let written = 0
  for (const planned of due) {
    const { written: stored, entries } = await occurrenceRows(tx, planned.id)
    const dates = occurrencesBetween(
      planned.startDate,
      planned.recurrenceRule,
      planned.startDate,
      // an occurrence falling exactly now has come due
      new Date(now.getTime() + 1),
      plannedZone(planned),
    )
    for (const date of dates) {
      // a record the user deleted counts, so auto-validation never writes back what they took away
      if (
        entries.has(occurrenceId(planned.id, date, 'entry')) ||
        stored.has(occurrenceId(planned.id, date, 'records'))
      ) {
        continue
      }
      await validateOccurrence(
        tx,
        planned,
        date,
        await occurrenceInput(tx, planned, date),
      )
      written += 1
    }
  }
  return written
}

/**
 * Put an existing record on a schedule, which turns it into the first thing a new planned payment produced
 *
 * The record keeps its own identifier, which is not the one its occurrence derives, so that occurrence is dismissed rather than left waiting — otherwise the planned payment would offer the user a second record for money that already moved
 *
 * Both halves of a transfer go on the one planned payment, stored from the account the money leaves whichever half the user opened. A half whose counterpart this device does not hold becomes a transfer out of the wallet, the way it already reads everywhere else
 *
 * @returns The new planned payment's id
 */
export async function makeRecordRecurring(
  tx: LocalTx,
  record: schema.Record,
  input: RecurringInput,
): Promise<string> {
  if (record.plannedId) {
    throw new Error(
      `Record ${record.id} already belongs to planned payment ${record.plannedId}`,
    )
  }

  const pair = await recordPair(tx, record)
  // the planned payment is stored sender-first, so the user opening either half of a transfer describes the same plan
  const leaving = pair && moneyToNumber(record.value) > 0 ? pair : record
  const arriving = pair && leaving === record ? pair : record

  const labels = await tx
    .select({ labelId: schema.recordLabels.labelId })
    .from(schema.recordLabels)
    .where(
      and(
        eq(schema.recordLabels.recordId, record.id),
        not(schema.recordLabels.deleted),
      ),
    )

  const plannedId = await insertPlanned(tx, {
    accountId: leaving.accountId,
    toAccountId: pair ? arriving.accountId : null,
    categoryId: record.categoryId,
    debtId: record.debtId,
    labelIds: labels.map((label) => label.labelId),
    name: input.name,
    value: leaving.value,
    payee: record.payee,
    description: record.description,
    startDate: record.datetime,
    recurrenceRule: input.recurrenceRule,
    autoValidate: input.autoValidate,
  })

  const linked = pair ? [record.id, pair.id] : [record.id]
  await tx
    .update(schema.records)
    .set({ plannedId })
    .where(inArray(schema.records.id, linked))

  const [planned] = await tx
    .select(getTableColumns(schema.planned))
    .from(schema.planned)
    .where(eq(schema.planned.id, plannedId))
  // a rule can put its first occurrence later than the start date, such as one falling on the first of the month. then the record stands outside the schedule and there is nothing to dismiss
  const [first] = occurrencesFrom(
    planned!.startDate,
    planned!.recurrenceRule,
    1,
    plannedZone(planned!),
  )
  if (first && first.getTime() === record.datetime.getTime()) {
    await dismissOccurrence(tx, planned!, first)
  }

  return plannedId
}

/**
 * Overwrite a record and put it on a schedule, inside a transaction the caller owns
 *
 * The schedule is built from the record as stored rather than as the caller handed it over, so an amount, an account or a date the user changed in the same edit is what the planned payment carries, and the occurrence the record stands for is the one its new date falls on
 *
 * @returns The new planned payment's id
 */
export async function writeRecordAndMakeRecurring(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  links: RecordEdit,
  schedule: RecurringInput,
): Promise<string> {
  await writeRecord(tx, record, input, links)
  const [stored] = await tx
    .select()
    .from(schema.records)
    .where(eq(schema.records.id, record.id))
  if (!stored) {
    throw new Error(
      `Record ${record.id} is gone, so it cannot be put on a schedule`,
    )
  }
  return makeRecordRecurring(tx, stored, schedule)
}

/**
 * Store a planned payment
 *
 * @returns The new planned payment's id
 */
export async function createPlanned(input: PlannedInput) {
  return db.transaction((tx) => insertPlanned(tx, input))
}

/**
 * Store a planned payment, opening the debt it is booked on in the same transaction when the user asked for a new one
 *
 * The debt then holds no record until an occurrence is validated, which is what a debt whose only entry is still to come looks like (docs/decisions.md)
 *
 * @returns The new planned payment's id
 */
export async function createPlannedWithDebt(
  walletId: string,
  input: PlannedInput,
  debt: DebtInput,
) {
  return db.transaction(async (tx) => {
    const debtId = await insertDebt(tx, walletId, debt)
    return insertPlanned(tx, { ...input, debtId })
  })
}

/**
 * Overwrite a planned payment with what the user filled in
 */
export async function updatePlanned(
  planned: schema.Planned,
  input: PlannedInput,
) {
  await db.transaction((tx) => writePlanned(tx, planned, input))
}

/**
 * Change only the schedule of a planned payment
 */
export async function updatePlannedSchedule(
  planned: schema.Planned,
  input: RecurringInput,
) {
  await db.transaction((tx) => writeSchedule(tx, planned, input))
}

/**
 * Soft delete a planned payment and its labels
 */
export async function deletePlanned(planned: schema.Planned) {
  await db.transaction((tx) => removePlanned(tx, planned))
}

/**
 * Write the record one occurrence stands for, with what the user may have changed on the form
 */
export async function validatePlannedOccurrence(
  planned: schema.Planned,
  date: Date,
  input: RecordInput,
  toAccountId: string | null = planned.toAccountId,
) {
  await db.transaction((tx) =>
    validateOccurrence(tx, planned, date, input, toAccountId),
  )
}

/**
 * Record that the user does not want one occurrence
 */
export async function dismissPlannedOccurrence(
  planned: schema.Planned,
  date: Date,
) {
  await db.transaction((tx) => dismissOccurrence(tx, planned, date))
}

/**
 * Want a dismissed occurrence after all
 */
export async function restorePlannedOccurrence(
  planned: schema.Planned,
  date: Date,
) {
  await db.transaction((tx) => restoreOccurrence(tx, planned, date))
}

/**
 * Put an existing record on a schedule
 *
 * @returns The new planned payment's id
 */
export async function createPlannedFromRecord(
  record: schema.Record,
  input: RecurringInput,
) {
  return db.transaction((tx) => makeRecordRecurring(tx, record, input))
}

/**
 * Overwrite a record and put it on a schedule
 *
 * @returns The new planned payment's id
 */
export async function updateRecordAndMakeRecurring(
  record: schema.Record,
  input: RecordInput,
  links: RecordEdit,
  schedule: RecurringInput,
) {
  return db.transaction((tx) =>
    writeRecordAndMakeRecurring(tx, record, input, links, schedule),
  )
}

/**
 * Write the records of every occurrence that has come due, for the planned payments of `walletId` that validate themselves
 */
export async function materialisePlanned(walletId: string, now: Date) {
  return db.transaction((tx) => materialiseDue(tx, walletId, now))
}
