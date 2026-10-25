import { eq } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db, Executor, subscriber } from '../../db/database'
import { walletGrants, wallets } from '../../db/schema'
import { getSyncTable } from '../registry'
import { createDrizzleSyncStore } from '../store'
import { Row } from '../types'
import { BEFORE, createFixtures } from './fixtures'
import { walletsSync } from './wallets'

// runs the store of the `wallets` registration against Postgres, because its `visible` condition is SQL
// every write is rolled back, so no test sees another one's rows

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

/**
 * Run `use` in a transaction and roll it back
 */
async function rollback(use: (tx: Executor) => Promise<void>) {
  const undo = new Error('rollback')
  await db
    .transaction(async (tx) => {
      await use(tx)
      throw undo
    })
    .catch((err) => {
      if (err !== undo) {
        throw err
      }
    })
}

/**
 * Create a wallet shared by its owner with one other user. Both hold a grant
 */
async function shared(tx: Executor) {
  const fixtures = createFixtures(tx)
  const ownerId = await fixtures.user()
  const holderId = await fixtures.user()
  const walletId = await fixtures.wallet()
  for (const userId of [ownerId, holderId]) {
    await fixtures.grant({ userId, walletId, grantedBy: ownerId })
  }
  return { ownerId, holderId, walletId }
}

/**
 * Check whether each read of the `wallets` stream of `userId` includes `walletId`
 */
async function carries(tx: Executor, userId: string, walletId: string) {
  const store = createDrizzleSyncStore(tx)
  const config = getSyncTable(walletsSync.name)
  const holds = (rows: Row[]) => rows.some((row) => row.id === walletId)
  return {
    // read when the stream reconnects
    incremental: holds(
      await store.selectInitial(config, userId, { since: BEFORE }),
    ),
    // read to push a live change
    push: holds(await store.selectByIdsInDomain(config, userId, [walletId])),
  }
}

const CARRIED = { incremental: true, push: true }
const LEFT_OUT = { incremental: false, push: false }

describe('the wallets stream', () => {
  it('carries a deleted wallet to its owner only', async () => {
    await rollback(async (tx) => {
      const { ownerId, holderId, walletId } = await shared(tx)
      expect(await carries(tx, holderId, walletId)).toEqual(CARRIED)

      // deleting a wallet soft deletes the wallet row before its grants. We test the state in between
      await tx
        .update(wallets)
        .set({ deleted: true, opTime: new Date() })
        .where(eq(wallets.id, walletId))

      expect(await carries(tx, holderId, walletId)).toEqual(LEFT_OUT)
      expect(await carries(tx, ownerId, walletId)).toEqual(CARRIED)
    })
  })

  it('leaves a wallet out for a holder whose grant is deleted, and carries it to the owner', async () => {
    await rollback(async (tx) => {
      const { ownerId, holderId, walletId } = await shared(tx)

      await tx
        .update(walletGrants)
        .set({ deleted: true, opTime: new Date() })
        .where(eq(walletGrants.userId, holderId))

      expect(await carries(tx, holderId, walletId)).toEqual(LEFT_OUT)
      expect(await carries(tx, ownerId, walletId)).toEqual(CARRIED)
    })
  })

  it('carries a wallet to no one once every grant on it is deleted', async () => {
    await rollback(async (tx) => {
      const { ownerId, holderId, walletId } = await shared(tx)

      await tx
        .update(walletGrants)
        .set({ deleted: true, opTime: new Date() })
        .where(eq(walletGrants.walletId, walletId))

      expect(await carries(tx, holderId, walletId)).toEqual(LEFT_OUT)
      expect(await carries(tx, ownerId, walletId)).toEqual(LEFT_OUT)
    })
  })
})
