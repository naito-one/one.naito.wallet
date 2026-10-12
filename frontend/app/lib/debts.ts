import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { debtCategory } from './categories'
import type { Money } from './money'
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
 * Store a debt without any record, inside the caller's transaction
 *
 * Used for a debt whose only entry is a future or recurring planned payment
 *
 * @returns The new debt's id
 */
export async function insertDebt(
  tx: LocalTx,
  walletId: string,
  input: DebtInput,
) {
  const debtId = crypto.randomUUID()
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
 * Store a debt together with the record that opens it
 *
 * A negative amount lends money out, a positive one borrows it
 *
 * @returns The new debt's id
 */
export async function createDebt(
  walletId: string,
  input: DebtInput,
  first: DebtRecordInput,
) {
  return db.transaction(async (tx) => {
    const debtId = await insertDebt(tx, walletId, input)
    await insertDebtRecord(tx, walletId, debtId, input.payee, first)
    return debtId
  })
}

/**
 * Add a record to a debt. A record with the opposite sign of the debt is a repayment
 *
 * Opens the debt again if it is closed
 */
export async function createDebtRecord(
  debt: schema.Debt,
  input: DebtRecordInput,
) {
  await db.transaction(async (tx) => {
    await insertDebtRecord(tx, debt.walletId, debt.id, debt.payee, input)
    if (debt.closed) {
      await tx
        .update(schema.debts)
        .set({ closed: false })
        .where(eq(schema.debts.id, debt.id))
    }
  })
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
 * Close a debt, writing off its balance, or open it again
 */
export async function setDebtClosed(
  id: string,
  closed: boolean,
): Promise<void> {
  await db.update(schema.debts).set({ closed }).where(eq(schema.debts.id, id))
}
