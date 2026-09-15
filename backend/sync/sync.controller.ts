import { api, APIError, ErrCode } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import log from 'encore.dev/log'
import { getSyncTable } from './registry'
import {
  runSyncStream,
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage,
  toSyncError,
} from './engine'
import { createDrizzleSyncStore } from './store'
import { createPgSyncEvents } from './events'
// registers every sync table as an import side effect
import './tables'

log.info('Loading Sync Service')

export const syncStream = api.streamInOut<
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage
>(
  { expose: true, auth: true, path: '/api/sync' },
  async (handshake, stream) => {
    // auth: true guarantees auth data
    const { userID, sessionId } = getAuthData()!
    const config = getSyncTable(handshake.table)
    const deps = {
      store: createDrizzleSyncStore(config),
      events: createPgSyncEvents(config.channel),
    }
    try {
      await runSyncStream(
        config,
        { userId: userID, sessionId },
        handshake,
        stream,
        deps,
      )
    } catch (err) {
      // the client has already been told and the stream closed, this is for Encore's logs and traces
      const { code, message } = toSyncError(err)
      throw code === 'internal' ? err : new APIError(code as ErrCode, message)
    }
  },
)
