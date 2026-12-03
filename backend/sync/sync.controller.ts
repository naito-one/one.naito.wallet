import { api, APIError, ErrCode } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import log from 'encore.dev/log'
import { getSyncDomainType } from './registry'
import {
  runSyncStream,
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage,
  toSyncError,
} from './engine'
import { storageUsage } from './storage'
import { createDrizzleSyncStore } from './store'
import { pgSyncEvents } from './events'
import { checkCaller, checkWriter } from '../sessions/sessions.service'
import { SyncDomainType } from './types'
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
    let domainType: SyncDomainType
    try {
      domainType = getSyncDomainType(handshake.domainType)
    } catch (err) {
      const error = toSyncError(err)
      await stream.send({ rows: [], error }).catch(() => {})
      stream.close()
      throw new APIError(error.code as ErrCode, error.message)
    }
    const deps = {
      store: createDrizzleSyncStore(),
      events: pgSyncEvents,
      checkCaller: (executor: Executor) => checkCaller(sessionId, executor),
      checkWriter: (executor: Executor) => checkWriter(sessionId, executor),
      storageUsage,
    }
    try {
      await runSyncStream(
        domainType,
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
