import {
  contentRows,
  syncTables,
  type ClientSyncTable,
  type Row,
} from '~/sync/registry'
import { moneyToNumber, type Money } from '../money'
import { deviceZone } from '../recurrence'
import { derivedId } from '../uuid'
import type { IdSource } from './types'

/**
 * Fields of an imported record that its planned payment copies
 */
export interface FutureRecord {
  accountId: string
  categoryId: string
  debtId: string | null
  plannedId: string | null
  value: Money
  payee: string | null
  description: string | null
  datetime: Date
}

/**
 * Whether an import writes `records`, one record or the two of a transfer, as a planned payment instead
 *
 * Only when they are all after `now` and none is an occurrence of a planned payment already. A planned payment can't be both a transfer and on a debt
 */
export function becomesPlanned(
  records: Pick<FutureRecord, 'datetime' | 'plannedId' | 'debtId'>[],
  now: Date,
): boolean {
  return (
    records.every((record) => record.datetime > now && !record.plannedId) &&
    !(records.length > 1 && records.some((record) => record.debtId))
  )
}

/**
 * Get the one-time planned payment that records `records` on their date, with its labels
 *
 * A transfer is planned from its outgoing record, like `makeRecordRecurring` does
 */
export function plannedFromRecords(
  records: FutureRecord[],
  planned: { id: string; idKey: Uint8Array; labelIds: string[] },
): { planned: Row; labels: Row[] } {
  const leaving =
    records.find((record) => moneyToNumber(record.value) < 0) ?? records[0]!
  const arriving = records.find((record) => record !== leaving)
  return {
    planned: {
      id: planned.id,
      accountId: leaving.accountId,
      toAccountId: arriving?.accountId ?? null,
      categoryId: leaving.categoryId,
      debtId: leaving.debtId,
      name: leaving.description || leaving.payee || '',
      value: leaving.value,
      payee: leaving.payee,
      description: leaving.description,
      startDate: leaving.datetime,
      recurrenceRule: null,
      timezone: deviceZone(),
      autoValidate: true,
      idKey: planned.idKey,
      created: new Date(),
    },
    // derived from the planned payment, so merging the same file again finds them
    labels: [...new Set(planned.labelIds)].map((labelId) => ({
      id: derivedId(planned.idKey, `label:${labelId}`),
      plannedId: planned.id,
      labelId,
    })),
  }
}

/**
 * Replace the records of `contents` dated after `now` with one-time planned payments, see `becomesPlanned`
 *
 * @param ids Gives each planned payment its id, from the id of its record
 */
export function futureToPlanned(
  contents: Map<ClientSyncTable, Row[]>,
  now: Date,
  ids: IdSource,
) {
  const records = contentRows(contents, 'records').filter((row) => !row.deleted)
  const byId = new Map(records.map((row) => [row.id as string, row]))
  const recordLabels = contentRows(contents, 'record_labels').filter(
    (row) => !row.deleted,
  )
  const moved = new Set<string>()
  const planned: Row[] = []
  const plannedLabels: Row[] = []
  for (const row of records) {
    if (moved.has(row.id as string)) {
      continue
    }
    const partner = byId.get(row.transferId as string)
    const pair = (partner ? [row, partner] : [row]) as unknown as (Row &
      FutureRecord)[]
    if (!becomesPlanned(pair, now)) {
      continue
    }
    const pairIds = pair.map((one) => one.id as string)
    pairIds.forEach((id) => moved.add(id))
    const key = `planned:${pairIds.toSorted().join(':')}`
    const made = plannedFromRecords(pair, {
      id: ids.id(key),
      idKey: ids.idKey(key),
      labelIds: recordLabels
        .filter((link) => pairIds.includes(link.recordId as string))
        .map((link) => link.labelId as string),
    })
    planned.push(made.planned)
    plannedLabels.push(...made.labels)
  }
  if (moved.size === 0) {
    return
  }
  contents.set(
    syncTables.records,
    contentRows(contents, 'records').filter(
      (row) => !moved.has(row.id as string),
    ),
  )
  contents.set(
    syncTables.record_labels,
    contentRows(contents, 'record_labels').filter(
      (row) => !moved.has(row.recordId as string),
    ),
  )
  contents.set(syncTables.planned, [
    ...contentRows(contents, 'planned'),
    ...planned,
  ])
  contents.set(syncTables.planned_labels, [
    ...contentRows(contents, 'planned_labels'),
    ...plannedLabels,
  ])
}
