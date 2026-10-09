import { and, eq, inArray } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { debtCategory } from './categories'
import { negateMoney, type Money } from './money'

/**
 * What the user fills in for one record. The category of a transfer is decided for them, so it is not here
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
 * Attach exactly `labelIds` to `recordId`, reviving the rows a label removed earlier left behind
 *
 * A removed label is soft deleted rather than dropped, since every device has to learn it is gone (docs/architecture.md)
 */
async function setLabels(tx: LocalTx, recordId: string, labelIds: string[]) {
  const existing = await tx
    .select()
    .from(schema.recordLabels)
    .where(eq(schema.recordLabels.recordId, recordId))
  const wanted = new Set(labelIds)

  const revived = existing
    .filter((row) => wanted.has(row.labelId) && row.deleted)
    .map((row) => row.id)
  if (revived.length > 0) {
    await tx
      .update(schema.recordLabels)
      .set({ deleted: false })
      .where(inArray(schema.recordLabels.id, revived))
  }

  const removed = existing
    .filter((row) => !wanted.has(row.labelId) && !row.deleted)
    .map((row) => row.id)
  if (removed.length > 0) {
    await tx
      .update(schema.recordLabels)
      .set({ deleted: true })
      .where(inArray(schema.recordLabels.id, removed))
  }

  const held = new Set(existing.map((row) => row.labelId))
  const added = labelIds.filter((labelId) => !held.has(labelId))
  if (added.length > 0) {
    await tx
      .insert(schema.recordLabels)
      .values(added.map((labelId) => ({ recordId, labelId })))
  }
}

/**
 * Store one record inside a transaction the caller owns, which is how a debt writes the record that opens it
 */
export async function insertRecord(
  tx: LocalTx,
  input: RecordInput,
  links: {
    debtId?: string | null
    transferId?: string | null
    plannedId?: string | null
  } = {},
) {
  const id = crypto.randomUUID()
  await tx.insert(schema.records).values({
    id,
    accountId: input.accountId,
    categoryId: input.categoryId,
    debtId: links.debtId ?? null,
    transferId: links.transferId ?? null,
    plannedId: links.plannedId ?? null,
    value: input.value,
    payee: input.payee,
    description: input.description,
    datetime: input.datetime,
    created: new Date(),
  })
  await setLabels(tx, id, input.labelIds)
  return id
}

/**
 * Store one record
 *
 * @returns The new record's id
 */
export async function createRecord(input: RecordInput) {
  return db.transaction((tx) => insertRecord(tx, input))
}

/**
 * Store a transfer as two records naming each other: `value` leaves `input.accountId` and arrives on `toAccountId`
 *
 * Both halves carry the wallet's `transfers` category, which is what makes each of them read as a transfer and what statistics exclude. `transferId` only pairs them
 *
 * @returns The id of the record money leaves
 */
export async function createTransfer(input: RecordInput, toAccountId: string) {
  return db.transaction(async (tx) => {
    const fromId = await insertRecord(tx, {
      ...input,
      value: negateMoney(input.value),
    })
    const toId = await insertRecord(
      tx,
      { ...input, accountId: toAccountId },
      { transferId: fromId },
    )
    await tx
      .update(schema.records)
      .set({ transferId: toId })
      .where(eq(schema.records.id, fromId))
    return fromId
  })
}

/**
 * Overwrite a record with what the user filled in, and the other half of a transfer along with it
 *
 * The other half keeps its own account and takes the opposite value, since a transfer moves one amount between two accounts
 *
 * A record of a debt takes the category its new sign calls for rather than the one the user picked, so flipping the sign turns lending into being repaid on its own
 *
 * The other half is only written when the two name each other, so an outside transfer and a half whose counterpart was never stored are edited alone
 */
export async function writeRecord(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
): Promise<void> {
  await tx
    .update(schema.records)
    .set({
      accountId: input.accountId,
      categoryId: record.debtId
        ? await debtCategory(
            tx,
            await debtWallet(tx, record.debtId),
            input.value,
          )
        : input.categoryId,
      value: input.value,
      payee: input.payee,
      description: input.description,
      datetime: input.datetime,
    })
    .where(eq(schema.records.id, record.id))
  await setLabels(tx, record.id, input.labelIds)

  if (!record.transferId) {
    return
  }
  // a record cannot be linked both to a debt and a transfer, so no need for the special debt checks below
  await tx
    .update(schema.records)
    .set({
      value: negateMoney(input.value),
      payee: input.payee,
      description: input.description,
      datetime: input.datetime,
    })
    .where(
      and(
        eq(schema.records.id, record.transferId),
        eq(schema.records.transferId, record.id),
      ),
    )
  await setLabels(tx, record.transferId, input.labelIds)
}

/**
 * Overwrite a record with what the user filled in, and the other half of a transfer along with it
 */
export async function updateRecord(
  record: schema.Record,
  input: RecordInput,
): Promise<void> {
  await db.transaction((tx) => writeRecord(tx, record, input))
}

/**
 * The wallet a debt belongs to. A record names no wallet of its own, so the debt it hangs on is what points at one
 */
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
 * Soft delete a record inside a transaction the caller owns, and the other half of a transfer along with it
 */
export async function removeRecord(
  tx: LocalTx,
  record: schema.Record,
): Promise<void> {
  // an outside transfer and a half whose counterpart was never stored have nothing to take with them
  const ids = record.transferId ? [record.id, record.transferId] : [record.id]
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
 * Soft delete a record, and the other half of a transfer along with it, so every device learns it is gone
 */
export async function deleteRecord(record: schema.Record): Promise<void> {
  await db.transaction((tx) => removeRecord(tx, record))
}
