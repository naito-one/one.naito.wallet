import {
  ensureListening,
  lostNotificationHandlers,
  subscriber,
} from '../db/database'
import { sql } from 'drizzle-orm'
import { db } from '../db/database'
import { WATERMARK } from './store'
import { SyncEvents, Watermark, WATERMARK_CHANNEL } from './types'

// one adapter per handler, so `offWatermark` finds the one `onWatermark` added
const watermarkListeners = new Map<
  (watermark: Watermark) => void | Promise<void>,
  (payload: { watermark: number; origin?: string }) => void
>()

/**
 * The `SyncEvents` backed by Postgres LISTEN/NOTIFY
 */
export const pgSyncEvents: SyncEvents = {
  ensureListening,
  onChange(channel, handler) {
    subscriber.notifications.addListener(channel, handler)
  },
  offChange(channel, handler) {
    subscriber.notifications.removeListener(channel, handler)
  },
  onWatermark(handler) {
    // the payload is JSON, so the watermark travels as milliseconds
    const listener = ({
      watermark,
      origin,
    }: {
      watermark: number
      origin?: string
    }) => void handler({ watermark: new Date(watermark), origin })
    watermarkListeners.set(handler, listener)
    subscriber.notifications.addListener(WATERMARK_CHANNEL, listener as never)
  },
  offWatermark(handler) {
    const listener = watermarkListeners.get(handler)
    if (listener) {
      subscriber.notifications.removeListener(
        WATERMARK_CHANNEL,
        listener as never,
      )
      watermarkListeners.delete(handler)
    }
  },
  async publishWatermark(origin) {
    // its own statement, outside any transaction, so it sees the transactions running now. Postgres delivers it after the notifications of every transaction committed before it
    await db.execute(
      sql`SELECT pg_notify(${WATERMARK_CHANNEL}, json_build_object('watermark', floor(extract(epoch FROM ${WATERMARK}) * 1000), 'origin', ${origin}::text)::text)`,
    )
  },
  onLost(handler) {
    lostNotificationHandlers.add(handler)
  },
  offLost(handler) {
    lostNotificationHandlers.delete(handler)
  },
}
