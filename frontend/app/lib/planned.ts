import { and, eq, getTableColumns, inArray, not } from 'drizzle-orm'
import { DateTime } from 'luxon'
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
import { moneyToNumber, type Money } from './money'
import {
  accountWallet,
  hasRecord,
  insertRecord,
  insertTransfer,
  recordPair,
  recordShares,
  writeRecord,
  type RecordEdit,
  type RecordInput,
  type RecordShare,
} from './records'
import {
  deviceZone,
  occurrenceId,
  occurrencesBetween,
  occurrencesFrom,
  occurrencesThrough,
  nextOccurrence,
  parseRecurrence,
  recurrenceRule,
} from './recurrence'
import { newIdKey } from './uuid'

/**
 * Form values to make an existing record recurring. The other fields come from the record
 */
export interface RecurringInput {
  /**
   * RFC 5545 RRULE without `DTSTART`. Null for a one-time payment
   */
  recurrenceRule: string | null
  autoValidate: boolean
}

/**
 * Form values of a planned payment
 *
 * `value` goes on `accountId`, and its opposite on `toAccountId` for a transfer
 */
export interface PlannedInput extends RecurringInput {
  accountId: string
  /**
   * Receiving account of a transfer. Null if the money leaves the wallet
   */
  toAccountId: string | null
  /**
   * Category picked by the user. A planned payment on a debt ignores it, so it may be null
   */
  categoryId: string | null
  /**
   * Debt of every record of the planned payment
   */
  debtId: string | null
  /**
   * Debt shares of each occurrence, see `planned_shares`. Undefined keeps the planned payment's shares
   */
  shares?: RecordShare[]
  labelIds: string[]
  /**
   * My part of each occurrence
   */
  value: Money
  payee: string | null
  description: string | null
  startDate: Date
}

/**
 * Thrown when a new start date would move an occurrence that already has a record
 */
export class StartDateError extends Error {}

/**
 * Get the time zone of a planned payment. Defaults to UTC, so every device agrees
 */
export function plannedZone(planned: { timezone: string | null }): string {
  return planned.timezone ?? 'UTC'
}

/**
 * Set the labels of `plannedId` to exactly `labelIds`. Removed labels are soft deleted, so every device learns about it
 */
// duplicated from records.ts, because a version generic over both tables reads worse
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
 * Set the shares of `plannedId` to exactly `shares`, one per debt. Removed shares are soft deleted, so every device learns about it
 */
async function setShares(
  tx: LocalTx,
  plannedId: string,
  shares: RecordShare[],
) {
  const existing = await tx
    .select()
    .from(schema.plannedShares)
    .where(eq(schema.plannedShares.plannedId, plannedId))
  const wanted = new Map(shares.map((share) => [share.debtId, share.value]))
  const held = new Set<string>()
  for (const row of existing) {
    const value = wanted.get(row.debtId)
    // another device may have written a second row on the same debt. We delete it
    if (value === undefined || held.has(row.debtId)) {
      if (!row.deleted) {
        await tx
          .update(schema.plannedShares)
          .set({ deleted: true })
          .where(eq(schema.plannedShares.id, row.id))
      }
      continue
    }
    held.add(row.debtId)
    await tx
      .update(schema.plannedShares)
      .set({ value, deleted: false })
      .where(eq(schema.plannedShares.id, row.id))
  }
  const added = shares.filter((share) => !held.has(share.debtId))
  if (added.length > 0) {
    await tx
      .insert(schema.plannedShares)
      .values(added.map((share) => ({ plannedId, ...share })))
  }
}

/**
 * Get the live debt shares of a planned payment
 */
export async function plannedShares(
  tx: LocalTx,
  plannedId: string,
): Promise<RecordShare[]> {
  return tx
    .select({
      debtId: schema.plannedShares.debtId,
      value: schema.plannedShares.value,
    })
    .from(schema.plannedShares)
    .where(
      and(
        eq(schema.plannedShares.plannedId, plannedId),
        not(schema.plannedShares.deleted),
      ),
    )
}

export async function loadPlannedShares(plannedId: string) {
  return db.transaction((tx) => plannedShares(tx, plannedId))
}

/**
 * Get the category to store a planned payment under
 *
 * A planned payment on a debt gets the category matching its sign, like the records of the debt
 */
async function plannedCategory(
  tx: LocalTx,
  input: PlannedInput,
): Promise<string> {
  if (input.debtId) {
    return debtCategory(
      tx,
      await accountWallet(tx, input.accountId),
      input.value,
    )
  }
  if (!input.categoryId) {
    throw new Error('A planned payment off a debt needs a category')
  }
  return input.categoryId
}

/**
 * Store a planned payment inside the caller's transaction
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
    categoryId: await plannedCategory(tx, input),
    debtId: input.debtId,
    value: input.value,
    payee: input.payee,
    description: input.description,
    startDate: input.startDate,
    recurrenceRule: input.recurrenceRule,
    timezone: deviceZone(),
    autoValidate: input.autoValidate,
    idKey: newIdKey(),
    created: new Date(),
  })
  await setLabels(tx, id, input.labelIds)
  if (input.shares?.length) {
    await setShares(tx, id, input.shares)
  }
  return id
}

/**
 * Update a planned payment inside the caller's transaction
 *
 * @param now Decides how far ahead an occurrence could have been validated
 * @throws StartDateError if the new start date isn't after every occurrence with a record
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
      categoryId: await plannedCategory(tx, input),
      debtId: input.debtId,
      value: input.value,
      payee: input.payee,
      description: input.description,
      startDate: input.startDate,
      recurrenceRule: input.recurrenceRule,
      autoValidate: input.autoValidate,
    })
    .where(eq(schema.planned.id, planned.id))
  await setLabels(tx, planned.id, input.labelIds)
  if (input.shares) {
    await setShares(tx, planned.id, input.shares)
  }
}

/**
 * Update only the recurrence and auto-validation of a planned payment, inside the caller's transaction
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
 * Get the recurrence of a planned payment as the record form edits it. Null for a one-time payment, or a rule the form can't read
 */
export function plannedRecurrence(planned: schema.Planned) {
  return planned.recurrenceRule
    ? parseRecurrence(
        planned.recurrenceRule,
        planned.startDate,
        plannedZone(planned),
      )
    : null
}

/**
 * Returns true if the recurrence of a planned payment ends on or before the day of `now`, in the zone of the payment
 */
export function isPlannedArchived(planned: schema.Planned, now: Date): boolean {
  const recurrence = plannedRecurrence(planned)
  const today = DateTime.fromJSDate(now, { zone: plannedZone(planned) })
  return (
    recurrence?.ending === 'until' && recurrence.until! <= today.toISODate()!
  )
}

/**
 * Archive or unarchive a planned payment, inside the caller's transaction
 *
 * Archiving ends the recurrence on the day of `now`. Unarchiving makes the recurrence never end
 *
 * @throws Error if the payment has no recurrence, or the form can't read its rule
 */
export async function writeArchived(
  tx: LocalTx,
  planned: schema.Planned,
  archived: boolean,
  now: Date,
): Promise<void> {
  const recurrence = plannedRecurrence(planned)
  if (!recurrence) {
    throw new Error(
      `Planned payment ${planned.id} has no recurrence we can end: ${planned.recurrenceRule}`,
    )
  }
  const zone = plannedZone(planned)
  if (archived) {
    recurrence.ending = 'until'
    recurrence.until = DateTime.fromJSDate(now, { zone }).toISODate()!
  } else {
    recurrence.ending = 'never'
    recurrence.until = null
  }
  recurrence.count = null
  await tx
    .update(schema.planned)
    .set({
      recurrenceRule: recurrenceRule(recurrence, planned.startDate, zone),
    })
    .where(eq(schema.planned.id, planned.id))
}

/**
 * Soft delete a planned payment, its labels and its shares, inside the caller's transaction
 *
 * Its records stay, because that money moved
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
  await tx
    .update(schema.plannedShares)
    .set({ deleted: true })
    .where(eq(schema.plannedShares.plannedId, planned.id))
}

/**
 * Returns true if a planned payment is a transfer, like `isTransfer` for records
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
 * Get the category of a record of this planned payment, like `editCategory` for records
 *
 * @param paired True if the record is half of a transfer within the wallet
 */
async function occurrenceCategory(
  tx: LocalTx,
  planned: schema.Planned,
  input: RecordInput,
  debtId: string | null,
  paired: boolean,
): Promise<string> {
  const walletId = await accountWallet(tx, planned.accountId)
  if (debtId) {
    return debtCategory(tx, walletId, input.value)
  }
  if (!paired) {
    return input.categoryId
  }
  const categoryId = recordCategory({
    transfer: true,
    // a transfer keeps the planned payment's category, because a wallet can have several categories with the `transfers` key
    stored: (await isPlannedTransfer(tx, planned)) ? planned.categoryId : null,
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
 * Write the record of an occurrence, inside the caller's transaction. A transfer within the wallet writes both records
 *
 * The record id derives from the occurrence, so two devices validating it write the same row, and so do the ids of its shares. An existing record is kept unchanged, with its shares
 *
 * @param links Debt, shares, receiving account and its value of this occurrence. A debt, shares or account left undefined take the planned payment's. A value left undefined is converted at the accounts' rates
 */
export async function validateOccurrence(
  tx: LocalTx,
  planned: schema.Planned,
  date: Date,
  input: RecordInput,
  links: RecordEdit = {},
): Promise<void> {
  const debtId = links.debtId === undefined ? planned.debtId : links.debtId
  const toAccountId =
    links.toAccountId === undefined ? planned.toAccountId : links.toAccountId
  if (debtId && toAccountId) {
    throw new Error(
      `An occurrence of planned payment ${planned.id} cannot be on debt ${debtId} and a transfer at once`,
    )
  }
  const fields = {
    ...input,
    categoryId: await occurrenceCategory(
      tx,
      planned,
      input,
      debtId,
      Boolean(toAccountId),
    ),
  }
  if (toAccountId) {
    await insertTransfer(tx, fields, toAccountId, {
      fromId: occurrenceId(planned.idKey, date, 'records'),
      toId: occurrenceId(planned.idKey, date, 'records:in'),
      plannedId: planned.id,
      ifAbsent: true,
      toValue: links.toValue,
    })
    return
  }
  const id = occurrenceId(planned.idKey, date, 'records')
  if (await hasRecord(tx, id)) {
    return
  }
  await insertRecord(tx, fields, {
    id,
    plannedId: planned.id,
    debtId,
    ifAbsent: true,
    shares:
      links.shares ??
      (debtId ? undefined : await plannedShares(tx, planned.id)),
    shareId: (shareDebt) =>
      occurrenceId(planned.idKey, date, `share:${shareDebt}`),
  })
}

/**
 * Get the form values of an occurrence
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
 * Dismiss an occurrence, so it isn't offered again
 */
export async function dismissOccurrence(
  tx: LocalTx,
  planned: schema.Planned,
  date: Date,
): Promise<void> {
  const id = occurrenceId(planned.idKey, date, 'entry')
  const stored = await tx
    .insert(schema.plannedEntries)
    .values({ id, plannedId: planned.id, plannedDate: date })
    .onConflictDoNothing()
    .returning({ id: schema.plannedEntries.id })
  if (stored.length > 0) {
    return
  }
  // revive the entry if the occurrence was restored before
  // a deleted entry received from the server holds a placeholder date, so we set the date again
  await tx
    .update(schema.plannedEntries)
    .set({ deleted: false, plannedDate: date })
    .where(
      and(
        eq(schema.plannedEntries.id, id),
        eq(schema.plannedEntries.deleted, true),
      ),
    )
}

/**
 * Restore a dismissed occurrence by soft deleting its entry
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
        eq(
          schema.plannedEntries.id,
          occurrenceId(planned.idKey, date, 'entry'),
        ),
        not(schema.plannedEntries.deleted),
      ),
    )
}

/**
 * Get the ids of the stored rows for the occurrences of `plannedId`
 *
 * `written` includes deleted records, so auto-validation doesn't write back a record the user deleted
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
 * Get the dates of the offered occurrences: every past occurrence, and future ones up to the first unsettled one
 *
 * @param settled Returns true if the occurrence on that date has a record or is dismissed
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
 * Returns true if an occurrence has a record or is dismissed
 *
 * @param holds Returns true if a record or entry with that id exists
 */
function isSettled(
  idKey: Uint8Array,
  holds: (id: string) => boolean,
): (date: Date) => boolean {
  return (date) =>
    holds(occurrenceId(idKey, date, 'records')) ||
    holds(occurrenceId(idKey, date, 'records:in')) ||
    holds(occurrenceId(idKey, date, 'entry'))
}

/**
 * Get the last occurrence that has a record. Null if there is none
 *
 * We match records by id, because the user may move a record to another date. We walk as far as `offeredDates`, to include occurrences validated ahead of time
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
    isSettled(planned.idKey, (id) => records.has(id) || entries.has(id)),
  )
  const derived = [...dates]
    .reverse()
    .find(
      (date) =>
        records.has(occurrenceId(planned.idKey, date, 'records')) ||
        records.has(occurrenceId(planned.idKey, date, 'records:in')),
    )

  // other records count with their own date, like in `occurrenceList`. this covers the record a planned payment was made from
  const derivedIds = new Set(
    dates.flatMap((date) => [
      occurrenceId(planned.idKey, date, 'records'),
      occurrenceId(planned.idKey, date, 'records:in'),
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
 * Occurrence of a planned payment, as shown in a list
 */
export interface Occurrence {
  /**
   * Date from the schedule. The record may have another date
   */
  date: Date
  /**
   * Record of the occurrence. Null if not validated
   */
  record: schema.Record | null
  /**
   * True if the user dismissed it
   */
  dismissed: boolean
  /**
   * True if it is after now
   */
  future: boolean
}

/**
 * Get the unsettled occurrences of a planned payment up to `to` excluded, for a projection
 *
 * @param records Records of the planned payment, without deleted ones
 * @param dismissals Entries of the planned payment, without deleted ones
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
  const settled = isSettled(planned.idKey, (id) => held.has(id))
  return occurrencesBetween(
    planned.startDate,
    planned.recurrenceRule,
    from,
    to,
    plannedZone(planned),
  ).filter((date) => !settled(date))
}

/**
 * Get the occurrences to show, newest first, from `offeredDates`, plus records that match no occurrence
 *
 * @param records Records of the planned payment, without deleted ones
 * @param dismissals Entries of the planned payment, without deleted ones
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
    isSettled(planned.idKey, (id) => byId.has(id) || dismissed.has(id)),
  )

  const occurrences = dates.map((date): Occurrence => {
    // a transfer has two records, the outgoing one represents the occurrence
    const leaving = byId.get(occurrenceId(planned.idKey, date, 'records'))
    const arriving = byId.get(occurrenceId(planned.idKey, date, 'records:in'))
    const record = leaving ?? arriving ?? null
    for (const half of [leaving, arriving]) {
      if (half) {
        shown.add(half.id)
      }
    }
    return {
      date,
      record,
      dismissed: dismissed.has(occurrenceId(planned.idKey, date, 'entry')),
      future: date > now,
    }
  })

  const byDate = new Map(
    occurrences.map((occurrence) => [occurrence.date.getTime(), occurrence]),
  )

  // records matching no occurrence are listed under their own date, one line per transfer
  const loose: Occurrence[] = []
  for (const record of records) {
    // skip the second record of a listed transfer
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
    // the record a planned payment was made from replaces its dismissed occurrence in the list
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
 * Condition matching the planned payments of `walletId` that validate themselves. The query has to join `accounts` on the planned payment's account
 */
export function validatesItself(walletId: string) {
  return and(
    eq(schema.accounts.walletId, walletId),
    not(schema.accounts.deleted),
    not(schema.planned.deleted),
    eq(schema.planned.autoValidate, true),
  )
}

/**
 * Get the first occurrence after `now` across the schedules of `planned`, whether or not it was validated or dismissed. Null if every schedule has ended
 */
export function nextDue(
  planned: readonly Pick<
    schema.Planned,
    'startDate' | 'recurrenceRule' | 'timezone'
  >[],
  now: Date,
): Date | null {
  let next: Date | null = null
  for (const payment of planned) {
    const date = nextOccurrence(
      payment.startDate,
      payment.recurrenceRule,
      now,
      plannedZone(payment),
    )
    if (date && (!next || date < next)) {
      next = date
    }
  }
  return next
}

/**
 * Write the records of every due occurrence of the auto-validated planned payments of `walletId`, inside the caller's transaction
 *
 * Only call it once `planned`, `planned_entries` and `records` finished their first sync, so we don't overwrite another device's edits
 *
 * @returns How many records were written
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
    .where(validatesItself(walletId))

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
      // a deleted record counts as settled, so we never write back what the user deleted
      if (
        entries.has(occurrenceId(planned.idKey, date, 'entry')) ||
        stored.has(occurrenceId(planned.idKey, date, 'records'))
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
 * Create a planned payment from an existing record, inside the caller's transaction
 *
 * The record keeps its id, so we dismiss its occurrence to not offer it twice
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
  // a transfer is always planned from the outgoing record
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
  const shares = await recordShares(tx, record)

  const plannedId = await insertPlanned(tx, {
    accountId: leaving.accountId,
    toAccountId: pair ? arriving.accountId : null,
    categoryId: record.categoryId,
    debtId: record.debtId,
    shares: shares.map((share) => ({
      debtId: share.debtId!,
      value: share.value,
    })),
    labelIds: labels.map((label) => label.labelId),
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
  // the first occurrence can be after the start date, then there is nothing to dismiss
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
 * Update a record and create a planned payment from it, inside the caller's transaction
 *
 * The planned payment uses the updated record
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
 * Update only the recurrence and auto-validation of a planned payment
 */
export async function updatePlannedSchedule(
  planned: schema.Planned,
  input: RecurringInput,
) {
  await db.transaction((tx) => writeSchedule(tx, planned, input))
}

/**
 * Archive or unarchive a planned payment
 */
export async function setPlannedArchived(
  planned: schema.Planned,
  archived: boolean,
) {
  await db.transaction((tx) => writeArchived(tx, planned, archived, new Date()))
}

/**
 * Soft delete a planned payment and its labels
 */
export async function deletePlanned(planned: schema.Planned) {
  await db.transaction((tx) => removePlanned(tx, planned))
}

/**
 * Dismiss an occurrence
 */
export async function dismissPlannedOccurrence(
  planned: schema.Planned,
  date: Date,
) {
  await db.transaction((tx) => dismissOccurrence(tx, planned, date))
}

/**
 * Restore a dismissed occurrence
 */
export async function restorePlannedOccurrence(
  planned: schema.Planned,
  date: Date,
) {
  await db.transaction((tx) => restoreOccurrence(tx, planned, date))
}

/**
 * Create a planned payment from an existing record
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
 * Write the records of every due occurrence of the auto-validated planned payments of `walletId`
 */
export async function materialisePlanned(walletId: string, now: Date) {
  return db.transaction((tx) => materialiseDue(tx, walletId, now))
}
