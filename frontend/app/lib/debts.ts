import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'
import { debtCategory } from './categories'
import type { Money } from './money'
import { insertRecord } from './records'

/**
 * What the user fills in for one debt
 */
export interface DebtInput {
  payee: string
  description: string | null
}

/**
 * What the user fills in for a record of a debt. The category follows the direction the money moves and the payee is the debt's, so neither is here
 */
export interface DebtRecordInput {
  accountId: string
  labelIds: string[]
  value: Money
  description: string | null
  datetime: Date
}

/**
 * Store a debt inside a transaction the caller owns, with nothing booked on it yet
 *
 * A debt whose only entry is a planned payment still to come holds no record at all, which is what a debt opened from the form with a future or recurring date is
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
 * Store one more record on a debt, which is a repayment when its sign is the opposite of what the debt holds
 *
 * If debt is closed, it gets re-open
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
      // the payee of every record of a debt is the debt's, so the two never disagree
      payee,
      description: input.description,
      datetime: input.datetime,
    },
    { debtId },
  )
}

/**
 * Overwrite a debt's own values, and the payee of its records along with them
 *
 * The records carry the payee so they read on their own in the record list, so a renamed payee has to reach them too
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
 * Close a debt, which writes off whatever it still holds, or open it again
 */
export async function setDebtClosed(
  id: string,
  closed: boolean,
): Promise<void> {
  await db.update(schema.debts).set({ closed }).where(eq(schema.debts.id, id))
}
