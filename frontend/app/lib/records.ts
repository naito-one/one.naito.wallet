import { and, eq, inArray, not } from 'drizzle-orm'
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
 * A removed label is soft deleted rather than dropped, since every device has to learn it is gone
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
 * What a record points at, and which identifier to store it under
 */
export interface RecordLinks {
  debtId?: string | null
  transferId?: string | null
  plannedId?: string | null
  /**
   * The identifier to store the record under, rather than a fresh one
   *
   * An occurrence of a planned payment derives its own, so every device writes the same row for it
   */
  id?: string
  /**
   * Leave a record already stored under `id` exactly as it is, instead of failing on the identifier it already holds
   *
   * What validating an occurrence wants: the row that is there is a decision somebody already made, on this device or another, and the amount or the date on it may be what the user changed afterwards
   */
  ifAbsent?: boolean
}

/**
 * Store one record inside a transaction the caller owns, which is how a debt writes the record that opens it
 *
 * @returns The record's id, whether this call stored it or found it already there
 */
export async function insertRecord(
  tx: LocalTx,
  input: RecordInput,
  links: RecordLinks = {},
) {
  const id = links.id ?? crypto.randomUUID()
  const values = {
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
  }
  if (!links.ifAbsent) {
    await tx.insert(schema.records).values(values)
    await setLabels(tx, id, input.labelIds)
    return id
  }
  // the labels belong to the row this call stored, so a row that was already there keeps the ones it carries
  const stored = await tx
    .insert(schema.records)
    .values(values)
    .onConflictDoUpdate({
      target: schema.records.id,
      set: { ...values, deleted: false },
      // a row the user deleted is written again, since the occurrence it stood for is offered once more. a row that is there is a decision somebody made and is left exactly as it is
      setWhere: eq(schema.records.deleted, true),
    })
    .returning({ id: schema.records.id })
  if (stored.length > 0) {
    await setLabels(tx, id, input.labelIds)
  }
  return id
}

/**
 * Whether this device holds a record under `id` that is not deleted
 */
export async function hasRecord(tx: LocalTx, id: string): Promise<boolean> {
  const [held] = await tx
    .select({ id: schema.records.id })
    .from(schema.records)
    .where(and(eq(schema.records.id, id), not(schema.records.deleted)))
  return Boolean(held)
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
 * Store a transfer as two records naming each other: `value` applies to `input.accountId` with the sign it carries, and the opposite of it reaches `toAccountId`
 *
 * Both halves carry the wallet's `transfers` category, which is what makes each of them read as a transfer and what statistics exclude. `transferId` only pairs them
 *
 * @returns The id of the record money leaves
 */
export async function createTransfer(input: RecordInput, toAccountId: string) {
  return db.transaction((tx) => insertTransfer(tx, input, toAccountId))
}

/**
 * Store a transfer as two records naming each other, inside a transaction the caller owns
 *
 * `value` applies to `input.accountId` with the sign it carries, so a negative one is money leaving it, and the opposite of it reaches `toAccountId`
 *
 * Both halves are stamped with their own identifier before either is stored, so each names the other from the start and neither needs a second write
 *
 * @param links The identifier to store each half under, rather than fresh ones, and whether a half already stored is left as it is. An occurrence of a planned transfer derives both
 * @returns The id of the record money leaves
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
  } = {},
) {
  const fromId = links.fromId ?? crypto.randomUUID()
  // both halves are written together, so finding the first one already there means the pair is there
  if (links.ifAbsent && (await hasRecord(tx, fromId))) {
    return fromId
  }
  const toId = links.toId ?? crypto.randomUUID()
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
      value: negateMoney(input.value),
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
 * What an edit says about where a record points
 */
export interface RecordEdit {
  /**
   * The debt to book the record on, or null to take it off the one it is on. Left out, the record keeps the debt it carries
   */
  debtId?: string | null
  /**
   * The account the money reaches, which is what makes the record a transfer between two of the wallet's accounts
   *
   * A string pairs the record with that account, writing the other half when there is none yet. Null leaves the record standing alone, soft deleting the half it was paired with, which is both an ordinary record and a transfer out of the wallet. Left out, the record keeps the pairing it carries
   */
  toAccountId?: string | null
}

/**
 * Overwrite a record with what the user filled in, and the other half of a transfer along with it
 *
 * A record of a debt takes the category its new sign calls for rather than the one the user picked, so flipping the sign turns lending into being repaid on its own
 *
 * The pairing follows `links.toAccountId`, so one edit can turn an expense into a transfer and a transfer back into an expense. A half whose counterpart this device does not hold counts as no pair, so pairing writes it a new one rather than editing a row it cannot see
 */
export async function writeRecord(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  links: RecordEdit = {},
): Promise<void> {
  // leaving the link out keeps the one the record carries, so only a caller that offers the control decides it
  const debtId = links.debtId === undefined ? record.debtId : links.debtId
  if (debtId && links.toAccountId) {
    throw new Error(
      `Record ${record.id} cannot be on debt ${debtId} and a transfer at once`,
    )
  }
  // `writePair` returns an identifier whenever the record ends up paired, so what the edit leaves the record as is known before either half is written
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
      : await writePair(tx, record, fields, links.toAccountId)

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
  await setLabels(tx, record.id, fields.labelIds)

  if (links.toAccountId !== undefined || !transferId) {
    return
  }
  // a record cannot be linked both to a debt and a transfer, so no need for the special debt checks below. the half keeps the account it is on, since the caller said nothing about where the money goes
  await tx
    .update(schema.records)
    .set({
      categoryId: fields.categoryId,
      value: negateMoney(fields.value),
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
  await setLabels(tx, transferId, fields.labelIds)
}

/**
 * The category a record takes after an edit, which is not always the one the user picked
 *
 * A record of a debt takes the category the direction of the money calls for. A record paired with another account takes the wallet's `transfers` category, so pairing an ordinary record files it as a transfer rather than leaving it under the category it was an expense in
 *
 * @param paired Whether the record ends up paired with another of the wallet's accounts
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
    // a record that already reads as a transfer keeps the category it carries, since a wallet can hold more than one category with the `transfers` key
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
 * Bring the other half of a transfer in line with the edit, and name the identifier the record is now paired with
 *
 * @param toAccountId The account the money reaches, or null for a record that stands alone
 * @returns The other half's id, or null once the record has no pair
 */
async function writePair(
  tx: LocalTx,
  record: schema.Record,
  input: RecordInput,
  toAccountId: string | null,
): Promise<string | null> {
  const held = await recordPair(tx, record)
  if (!toAccountId) {
    if (held) {
      // the half alone, not the pair `removeRecord` would take: the record it was paired with is the one being edited
      await softDeleteRecords(tx, [held.id])
    }
    return null
  }
  if (!held) {
    // the new half goes on the same schedule as the record it pairs with, so a planned payment keeps producing both of them
    return insertRecord(
      tx,
      {
        ...input,
        accountId: toAccountId,
        value: negateMoney(input.value),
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
      value: negateMoney(input.value),
      payee: input.payee,
      description: input.description,
      datetime: input.datetime,
    })
    .where(eq(schema.records.id, held.id))
  await setLabels(tx, held.id, input.labelIds)
  return held.id
}

/**
 * The other half of a transfer, when the two name each other and this device holds it. A link whose target is missing is not a link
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
 * The other half of a transfer, when the two name each other and this device holds it
 */
export async function loadRecordPair(
  record: schema.Record,
): Promise<schema.Record | null> {
  return db.transaction((tx) => recordPair(tx, record))
}

/**
 * Overwrite a record with what the user filled in, and the other half of a transfer along with it
 */
export async function updateRecord(
  record: schema.Record,
  input: RecordInput,
  links: RecordEdit = {},
): Promise<void> {
  await db.transaction((tx) => writeRecord(tx, record, input, links))
}

/**
 * The wallet an account belongs to
 */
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
  await softDeleteRecords(
    tx,
    record.transferId ? [record.id, record.transferId] : [record.id],
  )
}

/**
 * Soft delete records and the labels on them, so every device learns they are gone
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
 * Soft delete a record, and the other half of a transfer along with it, so every device learns it is gone
 */
export async function deleteRecord(record: schema.Record): Promise<void> {
  await db.transaction((tx) => removeRecord(tx, record))
}
