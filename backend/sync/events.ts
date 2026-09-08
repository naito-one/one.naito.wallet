import { ensureListening, subscriber } from "../db/database";
import { SyncEvents } from "./types";

/**
 * The real, Postgres LISTEN/NOTIFY-backed `SyncEvents`. Only imported by
 * production call sites (`sync.controller.ts`) — see the note in `store.ts`.
 */
export function createPgSyncEvents(channel: string): SyncEvents {
  return {
    ensureListening: () => ensureListening(channel),
    onChange(handler) {
      subscriber.notifications.addListener(channel, handler);
    },
    offChange(handler) {
      subscriber.notifications.removeListener(channel, handler);
    },
  };
}
