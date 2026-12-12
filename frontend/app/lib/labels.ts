import { and, eq, isNull, ne, not, notExists } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalDb, LocalTx } from '~/sync/store'
import { removeBudgets } from './budgets'

export const LABEL_NAME_MAX = 25

export interface LabelInput {
  name: string
  color: string
}

/**
 * A label the user typed in a form, stored only when the form is saved
 */
export type NewLabel = LabelInput & { id: string }

/**
 * Store labels inside the caller's transaction
 */
export async function insertLabels(
  tx: LocalTx,
  walletId: string,
  labels: NewLabel[],
) {
  if (labels.length === 0) {
    return
  }
  const created = new Date()
  await tx
    .insert(schema.labels)
    .values(labels.map((label) => ({ ...label, walletId, created })))
}

/**
 * Store a label
 *
 * @returns The new label's id
 */
export async function createLabel(walletId: string, input: LabelInput) {
  const id = crypto.randomUUID()
  await db.insert(schema.labels).values({
    id,
    walletId,
    name: input.name,
    color: input.color,
    created: new Date(),
  })
  return id
}

export async function updateLabel(id: string, input: LabelInput) {
  await db
    .update(schema.labels)
    .set({ name: input.name, color: input.color })
    .where(eq(schema.labels.id, id))
}

/**
 * Get the budgets whose only rule is `labelId`: they have no category and no other label
 */
export async function budgetsOnlyOn(
  tx: LocalDb | LocalTx,
  labelId: string,
): Promise<string[]> {
  const other = alias(schema.budgetLabels, 'other')
  const rows = await tx
    .select({ id: schema.budgets.id })
    .from(schema.budgetLabels)
    .innerJoin(
      schema.budgets,
      eq(schema.budgets.id, schema.budgetLabels.budgetId),
    )
    .where(
      and(
        eq(schema.budgetLabels.labelId, labelId),
        not(schema.budgetLabels.deleted),
        not(schema.budgets.deleted),
        isNull(schema.budgets.categoryId),
        notExists(
          tx
            .select({ id: other.id })
            .from(other)
            .where(
              and(
                eq(other.budgetId, schema.budgets.id),
                ne(other.labelId, labelId),
                not(other.deleted),
              ),
            ),
        ),
      ),
    )
  return rows.map(({ id }) => id)
}

/**
 * Soft delete a label and its links to records, planned payments and budgets, inside the caller's transaction
 *
 * A budget left with neither category nor label would count every record, so it is deleted too
 */
export async function removeLabel(tx: LocalTx, id: string): Promise<void> {
  await removeBudgets(tx, await budgetsOnlyOn(tx, id))
  await tx
    .update(schema.labels)
    .set({ deleted: true })
    .where(eq(schema.labels.id, id))
  await tx
    .update(schema.recordLabels)
    .set({ deleted: true })
    .where(eq(schema.recordLabels.labelId, id))
  await tx
    .update(schema.plannedLabels)
    .set({ deleted: true })
    .where(eq(schema.plannedLabels.labelId, id))
  await tx
    .update(schema.budgetLabels)
    .set({ deleted: true })
    .where(eq(schema.budgetLabels.labelId, id))
}

/**
 * Soft delete a label, see `removeLabel`
 */
export async function deleteLabel(id: string): Promise<void> {
  await db.transaction((tx) => removeLabel(tx, id))
}
