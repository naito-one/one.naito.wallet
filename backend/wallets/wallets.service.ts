import { getSyncTable } from '../sync/registry'
import { createDrizzleSyncStore } from '../sync/store'
import { walletSync } from '../sync/tables/wallet'
import { Row } from '../sync/types'

// scoped by the wallet sync registration, so this never returns a wallet the stream wouldn't
const store = createDrizzleSyncStore(getSyncTable(walletSync.name))

export function findWallets(userId: string, ids: string[]): Promise<Row[]> {
  return store.selectByIdsInDomain(userId, ids)
}
