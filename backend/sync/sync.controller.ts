import { api, APIError } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import log from 'encore.dev/log'
import { UserDto } from '../users/user.interface'
import { getSyncTable } from './registry'
import {
  runSyncStream,
  SyncHandshake,
  SyncInMessage,
  SyncOutMessage,
} from './engine'
import { createDrizzleSyncStore } from './store'
import { createPgSyncEvents } from './events'
import { ProtectionError, SyncPermissionError } from './types'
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
    const user: UserDto = getAuthData().user
    const config = getSyncTable(handshake.table)
    const deps = {
      store: createDrizzleSyncStore(config),
      events: createPgSyncEvents(config.channel),
    }
    try {
      await runSyncStream(config, user.id, handshake, stream, deps)
    } catch (err) {
      if (err instanceof SyncPermissionError) {
        throw APIError.permissionDenied(err.message)
      }
      if (err instanceof ProtectionError) {
        throw APIError.permissionDenied(err.message)
      }
      throw err
    }
  },
)
