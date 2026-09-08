import { api, APIError } from "encore.dev/api";
import { getAuthData } from "~encore/auth";
import log from "encore.dev/log";
import { UserDto } from "../users/user.interface";
import { getSyncTable } from "./registry";
import {
  runSyncStream,
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage,
} from "./engine";
import { createDrizzleSyncStore } from "./store";
import { createPgSyncEvents } from "./events";
import { SyncPermissionError } from "./types";
// Registers every sync table as a side effect of importing it, so this is the
// one place that needs to know the full set of synced tables.
import "./tables";

log.info("Loading Sync Service");

export const syncStream = api.streamInOut<
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage
>({ expose: true, auth: true, path: "/api/sync" }, async (handshake, stream) => {
  const user: UserDto = getAuthData().user;
  const config = getSyncTable(handshake.table);
  const deps = {
    store: createDrizzleSyncStore(config),
    events: createPgSyncEvents(config.channel),
  };
  try {
    await runSyncStream(config, user.id, handshake, stream, deps);
  } catch (err) {
    if (err instanceof SyncPermissionError) {
      throw APIError.permissionDenied(err.message);
    }
    throw err;
  }
});
