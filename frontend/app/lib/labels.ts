import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * The colour a new label is given before the user picks one, which is also what an imported label with no colour of its own takes
 */
export const DEFAULT_LABEL_COLOR = '#206270'

export interface LabelInput {
  name: string
  color: string
}

/**
 * Store a label
 *
 * @returns The new label's id
 */
export async function createLabel(walletId: string, input: LabelInput) {
  const id = crypto.randomUUID()
  await db
    .insert(schema.labels)
    .values({ id, walletId, name: input.name, color: input.color })
  return id
}

export async function updateLabel(id: string, input: LabelInput) {
  await db
    .update(schema.labels)
    .set({ name: input.name, color: input.color })
    .where(eq(schema.labels.id, id))
}

/**
 * Soft delete a label and every attachment of it, so every device learns it is gone
 *
 * The attachments go with it because a row pointing at a deleted label would keep the label on the records and planned payments that carried it
 */
export async function deleteLabel(id: string): Promise<void> {
  await db.transaction(async (tx) => {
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
  })
}
