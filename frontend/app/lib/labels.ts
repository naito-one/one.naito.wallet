import Color from 'colorjs.io'
import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { LocalTx } from '~/sync/store'

export const LABEL_NAME_MAX = 25

/**
 * Get a colour for a new label from its name. The same name always gets the same colour
 */
export function labelColor(name: string) {
  // FNV-1a
  let hash = 0x811c9dc5
  for (const char of name) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193)
  }
  const hue = (hash >>> 0) % 360
  return new Color('oklch', [0.6, 0.15, hue])
    .to('srgb')
    .toGamut()
    .toString({ format: 'hex' })
}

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
