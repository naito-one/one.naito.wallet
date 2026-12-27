import { and, eq, getTableColumns, not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { debtCategory } from './categories'
import {
  addMoney,
  moneySign,
  moneyToNumber,
  subtractMoney,
  ZERO_MONEY,
  type Money,
} from './money'
import { removePlanned } from './planned'
import { insertRecord } from './records'

/**
 * Form values of a debt
 */
export interface DebtInput {
  payee: string
  description: string | null
}

/**
 * Form values of a debt record. The category and payee come from the debt
 */
export interface DebtRecordInput {
  accountId: string
  labelIds: string[]
  value: Money
  description: string | null
  datetime: Date
}

/**
 * Debt an entry is booked on. Either an existing debt's id, the form values of a new debt, or null
 */
export type DebtLink = string | DebtInput | null

/**
 * Store a debt without any record, inside the caller's transaction
 *
 * Used for a debt whose only entry is a planned payment, or a record that already exists
 *
 * @returns The new debt's id
 */
export async function insertDebt(
  tx: LocalTx,
  walletId: string,
  input: DebtInput,
  debtId: string = crypto.randomUUID(),
) {
  await tx.insert(schema.debts).values({
    id: debtId,
    walletId,
    payee: input.payee,
    description: input.description,
    created: new Date(),
  })
  return debtId
}

/**
 * Get the id of the debt an entry is booked on. A new debt is created first
 *
 * @returns The debt's id, or null when the entry is on no debt
 */
export async function linkDebt(tx: LocalTx, walletId: string, link: DebtLink) {
  if (link === null || typeof link === 'string') {
    return link
  }
  return insertDebt(tx, walletId, link)
}

/**
 * Sum of the shares with the same sign as `amount`, and of those with the opposite sign
 */
export function shareSums(amount: Money, shares: Money[]) {
  let same = ZERO_MONEY
  let opposite = ZERO_MONEY
  for (const share of shares) {
    if (moneySign(share) === moneySign(amount)) {
      same = addMoney(same, share)
    } else {
      opposite = addMoney(opposite, share)
    }
  }
  return { same, opposite }
}

/**
 * Get my part of a record shared with debts: the total, without the shares that came out of it
 */
export function myPart(total: Money, shares: Money[]): Money {
  return subtractMoney(total, shareSums(total, shares).same)
}

/**
 * Get the total of a record shared with debts, from my part. The reverse of `myPart`
 */
export function shareTotal(part: Money, shares: Money[]): Money {
  return addMoney(part, shareSums(part, shares).same)
}

/**
 * Check the shares of a total
 *
 * @returns `owedTooMuch` when the shares owed to me leave me no part, `paidTooMuch` when the shares paid for me are more than the total, null when they fit
 */
export function sharesError(
  total: Money,
  shares: Money[],
): 'owedTooMuch' | 'paidTooMuch' | null {
  const { same, opposite } = shareSums(total, shares)
  const whole = Math.abs(moneyToNumber(total))
  if (Math.abs(moneyToNumber(same)) >= whole) {
    return 'owedTooMuch'
  }
  if (Math.abs(moneyToNumber(opposite)) > whole) {
    return 'paidTooMuch'
  }
  return null
}

/**
 * Store a debt together with the record that opens it, inside the caller's transaction
 *
 * A negative amount lends money out, a positive one borrows it
 *
 * @returns The new debt's id
 */
export async function insertDebtWithRecord(
  tx: LocalTx,
  walletId: string,
  input: DebtInput,
  first: DebtRecordInput,
) {
  const debtId = await insertDebt(tx, walletId, input)
  await insertDebtRecord(tx, walletId, debtId, input.payee, first)
  return debtId
}

/**
 * Add a record to a debt, inside the caller's transaction. A record with the opposite sign of the debt is a repayment
 *
 * Opens the debt again if it is closed
 */
export async function insertRecordOnDebt(
  tx: LocalTx,
  debt: schema.Debt,
  input: DebtRecordInput,
) {
  await insertDebtRecord(tx, debt.walletId, debt.id, debt.payee, input)
  if (debt.closed) {
    await tx
      .update(schema.debts)
      .set({ closed: false })
      .where(eq(schema.debts.id, debt.id))
  }
}

async function insertDebtRecord(
  tx: LocalTx,
  walletId: string,
  debtId: string,
  payee: string,
  input: DebtRecordInput,
) {
  return insertRecord(
    tx,
    {
      accountId: input.accountId,
      categoryId: await debtCategory(tx, walletId, input.value),
      labelIds: input.labelIds,
      value: input.value,
      payee,
      description: input.description,
      datetime: input.datetime,
    },
    { debtId },
  )
}

/**
 * Update a debt, and the payee of its records
 */
export async function updateDebt(
  debt: schema.Debt,
  input: DebtInput,
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .update(schema.debts)
      .set({ payee: input.payee, description: input.description })
      .where(eq(schema.debts.id, debt.id))
    if (input.payee !== debt.payee) {
      await tx
        .update(schema.records)
        .set({ payee: input.payee })
        .where(eq(schema.records.debtId, debt.id))
    }
  })
}

/**
 * Close a debt, writing off its balance, or open it again, inside the caller's transaction
 *
 * Closing deletes what is planned on the debt, see `removePlannedOnDebt`
 */
export async function writeDebtClosed(
  tx: LocalTx,
  id: string,
  closed: boolean,
): Promise<void> {
  await tx.update(schema.debts).set({ closed }).where(eq(schema.debts.id, id))
  if (closed) {
    await removePlannedOnDebt(tx, id)
  }
}

/**
 * Close a debt, writing off its balance, or open it again
 */
export async function setDebtClosed(
  id: string,
  closed: boolean,
): Promise<void> {
  await db.transaction((tx) => writeDebtClosed(tx, id, closed))
}

/**
 * Delete the planned repayments of a debt: the planned payments with its `debtId`. Planned payments split with the debt are kept
 */
export async function deleteRepayments(debtId: string): Promise<void> {
  await db.transaction((tx) => removeRepayments(tx, debtId))
}

async function removeRepayments(tx: LocalTx, debtId: string) {
  const repayments = await tx
    .select()
    .from(schema.planned)
    .where(and(eq(schema.planned.debtId, debtId), not(schema.planned.deleted)))
  for (const planned of repayments) {
    await removePlanned(tx, planned)
  }
}

/**
 * Delete the planned payments on a debt, and take the debt's share off the planned payments shared with it, inside the caller's transaction
 *
 * A share that came out of the planned payment goes back into it, so I pay the whole amount from now on
 */
export async function removePlannedOnDebt(
  tx: LocalTx,
  debtId: string,
): Promise<void> {
  await removeRepayments(tx, debtId)

  const shared = await tx
    .select({
      share: schema.plannedShares,
      planned: getTableColumns(schema.planned),
    })
    .from(schema.plannedShares)
    .innerJoin(
      schema.planned,
      eq(schema.planned.id, schema.plannedShares.plannedId),
    )
    .where(
      and(
        eq(schema.plannedShares.debtId, debtId),
        not(schema.plannedShares.deleted),
      ),
    )
  for (const { share, planned } of shared) {
    await tx
      .update(schema.plannedShares)
      .set({ deleted: true })
      .where(eq(schema.plannedShares.id, share.id))
    if (moneySign(share.value) === moneySign(planned.value)) {
      await tx
        .update(schema.planned)
        .set({ value: addMoney(planned.value, share.value) })
        .where(eq(schema.planned.id, planned.id))
    }
  }
}
