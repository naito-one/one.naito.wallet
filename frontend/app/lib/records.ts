import { and, eq, inArray, not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalDb, LocalTx } from '~/sync/store'
import { queryChunks } from '~/utils'
import { buildConflictUpdateColumns } from './shared'
import {
  debtCategory,
  findKeyedCategory,
  isTransfer,
  recordCategory,
  TRANSFERS,
} from './categories'
import { learnedRecords, samePayee } from './import/categorise'
import { negateMoney, toMoney, type Money } from './money'
import { convertMoney, rateInMain } from './rates'

/**
 * Form values of a record
 */
export interface RecordInput {
  accountId: string
  categoryId: string
  labelIds: string[]
  value: Money
  payee: string | null
  description: string | null
  datetime: Date
}

/**
 * Set the labels of each record to exactly the label ids given for it. Removed labels are soft deleted, so every device learns about it
 */
async function setLabels(tx: LocalTx, labelsByRecord: Map<string, string[]>) {
  const existing: schema.RecordLabel[] = []
  for (const chunk of queryChunks([...labelsByRecord.keys()])) {
    existing.push(
      ...(await tx
        .select()
        .from(schema.recordLabels)
        .where(inArray(schema.recordLabels.recordId, chunk))),
    )
  }
  const wanted = (row: schema.RecordLabel) =>
    labelsByRecord.get(row.recordId)!.includes(row.labelId)

  const revived = existing
    .filter((row) => wanted(row) && row.deleted)
    .map((row) => row.id)
  for (const chunk of queryChunks(revived)) {
    await tx
      .update(schema.recordLabels)
      .set({ deleted: false })
      .where(inArray(schema.recordLabels.id, chunk))
  }

  const removed = existing
    .filter((row) => !wanted(row) && !row.deleted)
    .map((row) => row.id)
  for (const chunk of queryChunks(removed)) {
    await tx
      .update(schema.recordLabels)
      .set({ deleted: true })
      .where(inArray(schema.recordLabels.id, chunk))
  }

  const held = new Set(existing.map((row) => `${row.recordId}:${row.labelId}`))
  const added = [...labelsByRecord].flatMap(([recordId, labelIds]) =>
    labelIds
      .filter((labelId) => !held.has(`${recordId}:${labelId}`))
      .map((labelId) => ({ recordId, labelId })),
  )
  for (const chunk of queryChunks(added, 2)) {
    await tx.insert(schema.recordLabels).values(chunk)
  }
}

/**
 * References and id of a record to insert
 */
export interface RecordLinks {
  debtId?: string | null
  transferId?: string | null
  plannedId?: string | null
  /**
   * Id of the record. Set for an occurrence of a planned payment, so every device writes the same row
   */
  id?: string
  /**
   * True to keep an existing record with `id` unchanged instead of failing. Used to validate an occurrence, because the user may have edited it since
   */
  ifAbsent?: boolean
}

/**
 * Store a record inside the caller's transaction
 *
 * @returns The record's id, even if it already existed
 */
export async function insertRecord(
  tx: LocalTx,
  input: RecordInput,
  links: RecordLinks = {},
) {
  const [id] = await insertRecords(
    tx,
    [{ input, links }],
    links.ifAbsent ? 'keep' : 'fail',
  )
  return id!
}

/**
 * Store many records inside the caller's transaction, using a few queries for all of them
 *
 * @param onConflict What to do with a record stored under the same id: fail, keep it unchanged, or replace it. A deleted one is replaced unless we fail
 * @returns The records' ids, in order, even those that already existed
 */
export async function insertRecords(
  tx: LocalTx,
  records: { input: RecordInput; links?: Omit<RecordLinks, 'ifAbsent'> }[],
  onConflict: 'fail' | 'keep' | 'replace' = 'fail',
) {
  const created = new Date()
  const rows = records.map(({ input, links = {} }) => ({
    id: links.id ?? crypto.randomUUID(),
    accountId: input.accountId,
    categoryId: input.categoryId,
    debtId: links.debtId ?? null,
    transferId: links.transferId ?? null,
    plannedId: links.plannedId ?? null,
    value: input.value,
    payee: input.payee,
    description: input.description,
    datetime: input.datetime,
    created,
  }))
  const stored = new Set<string>()
  for (const chunk of queryChunks(rows, Object.keys(rows[0] ?? {}).length)) {
    if (onConflict === 'fail') {
      await tx.insert(schema.records).values(chunk)
      chunk.forEach((row) => stored.add(row.id))
      continue
    }
    // only set the labels on a row we stored, a row we kept keeps its own
    const written = await tx
      .insert(schema.records)
      .values(chunk)
      .onConflictDoUpdate({
        target: schema.records.id,
        set: {
          ...buildConflictUpdateColumns(
            schema.records,
            Object.keys(chunk[0]!) as (keyof (typeof chunk)[0])[],
          ),
          deleted: false,
        },
        // overwrite a deleted row, because its occurrence is offered again
        setWhere:
          onConflict === 'keep' ? eq(schema.records.deleted, true) : undefined,
      })
      .returning({ id: schema.records.id })
    written.forEach((row) => stored.add(row.id))
  }
  await setLabels(
    tx,
    new Map(
      records
        .map(({ input }, i) => [rows[i]!.id, input.labelIds] as const)
        .filter(([id]) => stored.has(id)),
    ),
  )
  return rows.map((row) => row.id)
}

/**
 * Returns true if a record with `id` is stored and not deleted
 */
export async function hasRecord(tx: LocalTx, id: string): Promise<boolean> {
  const [held] = await tx
    .select({ id: schema.records.id })
    .from(schema.records)
    .where(and(eq(schema.records.id, id), not(schema.records.deleted)))
  return Boolean(held)
}

/**
 * Get the value of the other half of a transfer of `value` from `fromAccountId` to `toAccountId`
 *
 * The opposite of `value`, converted at the accounts' rates when their currencies differ, and rounded to the decimals of `toAccountId`
 */
async function otherHalf(
  tx: LocalTx,
  value: Money,
  fromAccountId: string,
  toAccountId: string,
): Promise<Money> {
  const accounts = await tx
    .select({
      id: schema.accounts.id,
      currency: schema.accounts.currency,
      rate: schema.accounts.rate,
      decimals: schema.accounts.decimals,
      main: { currency: schema.wallets.currency, rate: schema.wallets.rate },
    })
    .from(schema.accounts)
    .innerJoin(schema.wallets, eq(schema.wallets.id, schema.accounts.walletId))
    .where(inArray(schema.accounts.id, [fromAccountId, toAccountId]))
  const from = accounts.find((account) => account.id === fromAccountId)
  const to = accounts.find((account) => account.id === toAccountId)
  if (!from || !to || from.currency === to.currency) {
    return negateMoney(value)
  }
  return negateMoney(
    toMoney(
      convertMoney(value, rateInMain(from, from.main), rateInMain(to, to.main)),
      to.decimals,
    ),
  )
}

/**
 * Store a transfer as two records referencing each other, inside the caller's transaction
 *
 * `value` goes on `input.accountId` and `links.toValue` on `toAccountId`
 *
 * @param links Ids and `ifAbsent` for both records, set for an occurrence of a planned transfer. Without `toValue`, the opposite of `value` at the accounts' rates
 * @returns The id of the outgoing record
 */
export async function insertTransfer(
  tx: LocalTx,
  input: RecordInput,
  toAccountId: string,
  links: {
    fromId?: string
    toId?: string
    plannedId?: string | null
    ifAbsent?: boolean
    toValue?: Money
  } = {},
) {
  const fromId = links.fromId ?? crypto.randomUUID()
  // both records are written together, so if the first exists the second does too
  if (links.ifAbsent && (await hasRecord(tx, fromId))) {
    return fromId
  }
  const toId = links.toId ?? crypto.randomUUID()
  const toValue =
    links.toValue ??
    (await otherHalf(tx, input.value, input.accountId, toAccountId))
  await insertRecord(tx, input, {
    id: fromId,
    transferId: toId,
    plannedId: links.plannedId,
    ifAbsent: links.ifAbsent,
  })
  await insertRecord(
    tx,
    {
      ...input,
      accountId: toAccountId,
      value: toValue,
    },
    {
      id: toId,
      transferId: fromId,
      plannedId: links.plannedId,
      ifAbsent: links.ifAbsent,
    },
  )
  return fromId
}

/**
 * References of an edited record
 */
export interface RecordEdit {
  /**
   * Debt of the record. Null removes it from its debt, undefined keeps its debt
   */
  debtId?: string | null
  /**
   * Receiving account, which makes the record a transfer within the wallet
   *
   * An id pairs the record with a record on that account. Null soft deletes the paired record. Undefined keeps the pairing
   */
  toAccountId?: string | null
  /**
   * Value of the paired record. Undefined means the opposite of the record's value, at the accounts' rates
   */
  toValue?: Money
}

/**
 * Update a record and its paired transfer record, inside the caller's transaction
 *
 * `links.toAccountId` can turn an expense into a transfer and back. If the paired record isn't stored on this device, we create a new one
 */
export async function writeRecord(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  links: RecordEdit = {},
): Promise<void> {
  const debtId = links.debtId === undefined ? record.debtId : links.debtId
  if (debtId && links.toAccountId) {
    throw new Error(
      `Record ${record.id} cannot be on debt ${debtId} and a transfer at once`,
    )
  }
  // known before writing, because `writePair` returns an id whenever the record ends up paired
  const paired =
    links.toAccountId === undefined
      ? Boolean(record.transferId)
      : Boolean(links.toAccountId)
  const fields = {
    ...input,
    categoryId: await editCategory(tx, record, input, debtId, paired),
  }
  const transferId =
    links.toAccountId === undefined
      ? record.transferId
      : await writePair(tx, record, fields, links.toAccountId, links.toValue)

  await tx
    .update(schema.records)
    .set({
      accountId: fields.accountId,
      debtId,
      transferId,
      categoryId: fields.categoryId,
      value: fields.value,
      payee: fields.payee,
      description: fields.description,
      datetime: fields.datetime,
    })
    .where(eq(schema.records.id, record.id))
  await setLabels(tx, new Map([[record.id, fields.labelIds]]))

  if (links.toAccountId !== undefined || !transferId) {
    return
  }
  // the paired record keeps its account. We update it even when it is deleted
  const [pair] = await tx
    .select({ accountId: schema.records.accountId })
    .from(schema.records)
    .where(
      and(
        eq(schema.records.id, transferId),
        eq(schema.records.transferId, record.id),
      ),
    )
  if (!pair) {
    return
  }
  // a transfer can't be on a debt, so the debt checks below don't apply
  await tx
    .update(schema.records)
    .set({
      categoryId: fields.categoryId,
      value:
        links.toValue ??
        (await otherHalf(tx, fields.value, fields.accountId, pair.accountId)),
      payee: fields.payee,
      description: fields.description,
      datetime: fields.datetime,
    })
    .where(
      and(
        eq(schema.records.id, transferId),
        eq(schema.records.transferId, record.id),
      ),
    )
  await setLabels(tx, new Map([[transferId, fields.labelIds]]))
}

/**
 * Get the category of a record after an edit
 *
 * A debt record gets the category matching its sign. A transfer gets the `transfers` category. Other records keep the user's choice
 *
 * @param paired True if the record ends up paired
 */
async function editCategory(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  debtId: string | null,
  paired: boolean,
): Promise<string> {
  if (debtId) {
    return debtCategory(tx, await debtWallet(tx, debtId), input.value)
  }
  if (!paired) {
    return input.categoryId
  }
  const [category] = await tx
    .select()
    .from(schema.categories)
    .where(eq(schema.categories.id, record.categoryId))
  const transfers = await findKeyedCategory(
    tx,
    await accountWallet(tx, input.accountId),
    TRANSFERS,
  )
  const categoryId = recordCategory({
    transfer: true,
    // a transfer keeps its category, because a wallet can have several categories with the `transfers` key
    stored: isTransfer(category, record.transferId) ? record.categoryId : null,
    transfers: transfers ?? undefined,
    chosen: input.categoryId,
  })
  if (!categoryId) {
    throw new Error(
      `Wallet has no "${TRANSFERS}" category to file record ${record.id} under`,
    )
  }
  return categoryId
}

/**
 * Update, create or delete the paired record of a transfer to match the edit
 *
 * @param toAccountId Receiving account. Null for a record without a pair
 * @param toValue Value of the paired record. Undefined means the opposite of the record's value, at the accounts' rates
 * @returns Id of the paired record. Null if there is none
 */
async function writePair(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  toAccountId: string | null,
  toValue: Money | undefined,
): Promise<string | null> {
  const held = await recordPair(tx, record)
  if (!toAccountId) {
    if (held) {
      // not `removeRecord`, because that would delete the edited record too
      await softDeleteRecords(tx, [held.id])
    }
    return null
  }
  const value =
    toValue ?? (await otherHalf(tx, input.value, input.accountId, toAccountId))
  if (!held) {
    // same planned payment as the edited record, so the schedule keeps producing both
    return insertRecord(
      tx,
      {
        ...input,
        accountId: toAccountId,
        value,
      },
      {
        transferId: record.id,
        plannedId: record.plannedId,
      },
    )
  }
  await tx
    .update(schema.records)
    .set({
      accountId: toAccountId,
      categoryId: input.categoryId,
      value,
      payee: input.payee,
      description: input.description,
      datetime: input.datetime,
    })
    .where(eq(schema.records.id, held.id))
  await setLabels(tx, new Map([[held.id, input.labelIds]]))
  return held.id
}

/**
 * Get the paired record of a transfer. Null if the records don't reference each other or the pair isn't stored
 */
export async function recordPair(
  tx: LocalTx,
  record: schema.Record,
): Promise<schema.Record | null> {
  if (!record.transferId) {
    return null
  }
  const [pair] = await tx
    .select()
    .from(schema.records)
    .where(
      and(
        eq(schema.records.id, record.transferId),
        eq(schema.records.transferId, record.id),
        not(schema.records.deleted),
      ),
    )
  return pair ?? null
}

/**
 * Get the paired record of a transfer, in its own transaction
 */
export async function loadRecordPair(
  record: schema.Record,
): Promise<schema.Record | null> {
  return db.transaction((tx) => recordPair(tx, record))
}

export async function accountWallet(tx: LocalTx, accountId: string) {
  const [account] = await tx
    .select({ walletId: schema.accounts.walletId })
    .from(schema.accounts)
    .where(eq(schema.accounts.id, accountId))
  if (!account) {
    throw new Error(`Account ${accountId} is not one the wallet holds`)
  }
  return account.walletId
}

async function debtWallet(tx: LocalTx, debtId: string) {
  const [debt] = await tx
    .select({ walletId: schema.debts.walletId })
    .from(schema.debts)
    .where(eq(schema.debts.id, debtId))
  if (!debt) {
    throw new Error(
      `Record points at debt ${debtId}, which the wallet does not hold`,
    )
  }
  return debt.walletId
}

/**
 * Soft delete a record and its paired transfer record, inside the caller's transaction
 */
export async function removeRecord(
  tx: LocalTx,
  record: schema.Record,
): Promise<void> {
  await softDeleteRecords(
    tx,
    record.transferId ? [record.id, record.transferId] : [record.id],
  )
}

/**
 * Soft delete records and their labels
 */
async function softDeleteRecords(tx: LocalTx, ids: string[]): Promise<void> {
  await tx
    .update(schema.records)
    .set({ deleted: true })
    .where(inArray(schema.records.id, ids))
  await tx
    .update(schema.recordLabels)
    .set({ deleted: true })
    .where(inArray(schema.recordLabels.recordId, ids))
}

/**
 * Soft delete a record and its paired transfer record
 */
export async function deleteRecord(record: schema.Record): Promise<void> {
  await db.transaction((tx) => removeRecord(tx, record))
}

/**
 * Get the record with `recordId`, and the ids of the records that `moveSamePayee` would move to its category
 *
 * The record is null when it is deleted
 */
export async function samePayeeRecords(
  tx: LocalDb | LocalTx,
  walletId: string,
  recordId: string,
): Promise<{ record: schema.Record | null; ids: string[] }> {
  const [record] = await tx
    .select()
    .from(schema.records)
    .where(and(eq(schema.records.id, recordId), not(schema.records.deleted)))
  if (!record || record.transferId || !record.categoryId) {
    return { record: record ?? null, ids: [] }
  }
  const [category] = await tx
    .select({ key: schema.categories.key })
    .from(schema.categories)
    .where(eq(schema.categories.id, record.categoryId))
  if (!category || category.key) {
    return { record, ids: [] }
  }
  const ids = (await learnedRecords(tx, walletId))
    .filter(
      (other) =>
        other.id !== record.id &&
        other.categoryId !== record.categoryId &&
        samePayee(other, record),
    )
    .map((other) => other.id)
  return { record, ids }
}

/**
 * Move the other records of a payee to the category the user gave the record with `recordId`
 *
 * We only move records with money going the same way. Transfers, adjustments and debts stay where they are, and nothing moves into a category with a key
 *
 * @param categoryId Category the user was offered. Nothing moves if the record is no longer in it
 * @returns How many records moved
 */
export async function moveSamePayee(
  tx: LocalTx,
  walletId: string,
  recordId: string,
  categoryId: string,
): Promise<number> {
  const { record, ids } = await samePayeeRecords(tx, walletId, recordId)
  if (record?.categoryId !== categoryId) {
    return 0
  }
  if (ids.length > 0) {
    await tx
      .update(schema.records)
      .set({ categoryId: record!.categoryId })
      .where(inArray(schema.records.id, ids))
  }
  return ids.length
}
