import { api, Query } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { Row } from '../sync/types'
import { findWallets } from './wallets.service'

interface FindParams {
  ids: Query<string[]>
}

interface FindResponse {
  rows: Row[] // Same shape as a wallet sync stream message
}

/**
 * Wallets among `ids` the caller holds a grant for, which the wallet stream cannot push when the grant is new (docs/architecture.md)
 */
export const find = api(
  { expose: true, auth: true, method: 'GET', path: '/api/wallets' },
  async ({ ids }: FindParams): Promise<FindResponse> => {
    // auth: true guarantees auth data
    return { rows: await findWallets(getAuthData()!.userID, ids) }
  },
)
