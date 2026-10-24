import {
  ensureListening,
  lostNotificationHandlers,
  subscriber,
} from '../db/database'
import { SyncEvents } from './types'

/**
 * Create the `SyncEvents` of `channel`, backed by Postgres LISTEN/NOTIFY
 */
export function createPgSyncEvents(channel: string): SyncEvents {
  return {
    ensureListening: () => ensureListening(channel),
    onChange(handler) {
      subscriber.notifications.addListener(channel, handler)
    },
    offChange(handler) {
      subscriber.notifications.removeListener(channel, handler)
    },
    onLost(handler) {
      lostNotificationHandlers.add(handler)
    },
    offLost(handler) {
      lostNotificationHandlers.delete(handler)
    },
  }
}
