import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'

/**
 * Default colour for new labels and imported labels without a colour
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
 * Soft delete a label and its links to records and planned payments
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
