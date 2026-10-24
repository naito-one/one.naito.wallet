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
import { sessionActive } from '../sessions/sessions.service'
import { SyncTableConfig } from './types'
import { holdsRotations } from './tables/access'
import type { Executor } from '../db/database'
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
    let config: SyncTableConfig
    try {
      config = getSyncTable(handshake.table)
    } catch (err) {
      const error = toSyncError(err)
      await stream.send({ rows: [], error }).catch(() => {})
      stream.close()
      throw new APIError(error.code as ErrCode, error.message)
    }
    const deps = {
      store: createDrizzleSyncStore(config),
      events: createPgSyncEvents(config.channel),
      sessionActive: (executor: Executor) => sessionActive(sessionId, executor),
      holdsRotations: (walletIds: string[], executor: Executor) =>
        holdsRotations({ userId: userID, sessionId }, walletIds, executor),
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
      // runSyncStream already told the client and closed the stream. we only rethrow for Encore's logs and traces
      const { code, message } = toSyncError(err)
      throw code === 'internal' ? err : new APIError(code as ErrCode, message)
    }
  },
)
