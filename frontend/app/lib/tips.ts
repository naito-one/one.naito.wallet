import { and, eq, not } from 'drizzle-orm'
import { reactive, shallowReactive, type MaybeRefOrGetter } from 'vue'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { NaitoOnePage } from '~/composables/useNaitoOne'
import { lockedSession, session } from './session'

/**
 * Every tip of the app. Stored in `seen_tips` once the user closed it
 */
export const TIPS = [
  'first-wallet',
  'first-account',
  'account-rate',
  'record-split',
  'record-move-part',
  'planned-saved',
  'planned-open',
  'planned-form',
  'record-auto-validate',
  'debts-open',
  'debts-form',
  'debt-details',
  'categories-labels',
  'statistics',
  'statistics-projections',
  'known-user-version',
  'apple-pay',
] as const

export type TipId = (typeof TIPS)[number]

/**
 * Stored in `seen_tips` in place of a tip id while the user has turned tips off
 */
export const TIPS_OFF = 'all'

/**
 * One popover of a tip
 */
export interface TipStep {
  /**
   * `data-tip` value of the element the step points at. When several elements carry it, we use the first one the user can see and reach
   */
  target: MaybeRefOrGetter<string>
  title: string
  body: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  /**
   * Documentation page offered under the text
   */
  link?: NaitoOnePage
}

/**
 * A tip the user sees once, registered by the component that owns its targets
 */
export interface Tip {
  id: TipId
  steps: MaybeRefOrGetter<TipStep[]>
  /**
   * True while the tip applies, such as once the list it points at has items
   */
  when: () => boolean
}

/**
 * Tips of the mounted components, in the order they registered. Two instances of a component register the same id, and we show the one whose `when` holds
 */
export const registeredTips = shallowReactive(new Set<Tip>())

/**
 * Tips waiting for an event that happened on the current page, such as saving a planned payment. Cleared when the route changes
 */
export const triggeredTips = reactive(new Set<TipId>())

/**
 * Show the tip of `id` once it can, for a tip that follows an event rather than a state
 */
export function triggerTip(id: TipId) {
  triggeredTips.add(id)
}

// a locked session still owns what the user does, so the row syncs once it's unlocked
function ownerId() {
  return (session.value ?? lockedSession.value)?.userId ?? null
}

/**
 * Remember that the user closed the tip of `id`, or turned every tip off with `TIPS_OFF`
 */
export async function closeTip(id: TipId | typeof TIPS_OFF) {
  await db.transaction(async (tx) => {
    const [stored] = await tx
      .select({ id: schema.seenTips.id })
      .from(schema.seenTips)
      .where(and(eq(schema.seenTips.tip, id), not(schema.seenTips.deleted)))
    if (!stored) {
      await tx.insert(schema.seenTips).values({ ownerId: ownerId(), tip: id })
    }
  })
}

/**
 * Turn tips back on, keeping the ones the user closed. Two devices may each have turned them off, so we delete every `TIPS_OFF` row
 */
export async function turnTipsOn() {
  await db
    .update(schema.seenTips)
    .set({ deleted: true })
    .where(and(eq(schema.seenTips.tip, TIPS_OFF), not(schema.seenTips.deleted)))
}

/**
 * Show every tip again, and turn tips back on
 */
export async function showAllTipsAgain() {
  await db
    .update(schema.seenTips)
    .set({ deleted: true })
    .where(not(schema.seenTips.deleted))
}
