import { and, eq, inArray } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { ADJUSTMENTS } from './categories'
import type { Money } from './money'

/**
 * An account and what it holds right now, which is the sum of its records and is never stored (docs/architecture.md)
 */
export type AccountWithBalance = schema.Account & { balance: Money }

/**
 * The currencies an account can be held in. Nothing in the schema enforces it, so a row synced from elsewhere may name another one
 */
export const CURRENCIES = ['CHF', 'EUR', 'GBP', 'USD'] as const

export interface AccountInput {
  name: string
  color: string
  currency: string
}

/**
 * Store an account, with its opening balance as a record under the wallet's `adjustments` category
 *
 * There is no opening balance column: setting one and correcting drift against a real statement are the same thing, an ordinary record (docs/architecture.md)
 *
 * @returns The new account's id
 */
export async function createAccount(
  walletId: string,
  input: AccountInput,
  openingBalance: { value: Money; datetime: Date } | null,
) {
  const accountId = crypto.randomUUID()
  await db.transaction(async (tx) => {
    await tx.insert(schema.accounts).values({
      id: accountId,
      walletId,
      name: input.name,
      color: input.color,
      currency: input.currency,
      created: new Date(),
    })
    if (!openingBalance) {
      return
    }
    const [adjustments] = await tx
      .select({ id: schema.categories.id })
      .from(schema.categories)
      .where(
        and(
          eq(schema.categories.walletId, walletId),
          eq(schema.categories.key, ADJUSTMENTS),
        ),
      )
      .limit(1)
    if (!adjustments) {
      throw new Error(
        `Wallet ${walletId} has no "${ADJUSTMENTS}" category to book the opening balance under`,
      )
    }
    await tx.insert(schema.records).values({
      accountId,
      categoryId: adjustments.id,
      value: openingBalance.value,
      payee: null,
      description: null,
      datetime: openingBalance.datetime,
      created: new Date(),
    })
  })
  return accountId
}

/**
 * Overwrite an account's own values. Its opening balance is a record, which the user edits in the record list like any other
 */
export async function updateAccount(id: string, input: AccountInput) {
  await db
    .update(schema.accounts)
    .set({ name: input.name, color: input.color, currency: input.currency })
    .where(eq(schema.accounts.id, id))
}

/**
 * Soft delete an account and everything booked on it, so every device learns it is gone
 *
 * Records go with it because a record whose account is gone has no balance to belong to and nothing to name its currency, and their labels and planned payments follow for the same reason
 */
export async function deleteAccount(id: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .update(schema.accounts)
      .set({ deleted: true })
      .where(eq(schema.accounts.id, id))

    const recordIds = (
      await tx
        .select({ id: schema.records.id })
        .from(schema.records)
        .where(eq(schema.records.accountId, id))
    ).map((row) => row.id)
    if (recordIds.length > 0) {
      await tx
        .update(schema.records)
        .set({ deleted: true })
        .where(inArray(schema.records.id, recordIds))
      await tx
        .update(schema.recordLabels)
        .set({ deleted: true })
        .where(inArray(schema.recordLabels.recordId, recordIds))
    }

    const plannedIds = (
      await tx
        .select({ id: schema.planned.id })
        .from(schema.planned)
        .where(eq(schema.planned.accountId, id))
    ).map((row) => row.id)
    if (plannedIds.length > 0) {
      await tx
        .update(schema.planned)
        .set({ deleted: true })
        .where(inArray(schema.planned.id, plannedIds))
      await tx
        .update(schema.plannedLabels)
        .set({ deleted: true })
        .where(inArray(schema.plannedLabels.plannedId, plannedIds))
      await tx
        .update(schema.plannedEntries)
        .set({ deleted: true })
        .where(inArray(schema.plannedEntries.plannedId, plannedIds))
    }
  })
}
