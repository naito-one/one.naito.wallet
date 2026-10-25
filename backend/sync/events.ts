import {
  ensureListening,
  lostNotificationHandlers,
  subscriber,
} from '../db/database'
import { SyncEvents } from './types'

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
  onLost(handler) {
    lostNotificationHandlers.add(handler)
  },
  offLost(handler) {
    lostNotificationHandlers.delete(handler)
  },
}
