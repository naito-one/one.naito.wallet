import { eq } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db, Executor, subscriber } from '../../db/database'
import { walletGrants, wallets } from '../../db/schema'
import { getSyncTable } from '../registry'
import { createDrizzleSyncStore } from '../store'
import { Row } from '../types'
import { BEFORE, createFixtures } from './fixtures'
import { walletsSync } from './wallets'

/**
 * Runs the real store of the `wallets` registration against Postgres, since its `visible` condition is SQL that nothing else can answer
 *
 * `encore test` gives the run a database of its own, and every write here goes in a transaction that is rolled back, so no test sees what another one wrote
 */

// the database module opens a listener connection when it is imported, which would hold the process open after the last test
afterAll(async () => {
  await subscriber.close()
})

/**
 * Run `use` against the real database and undo everything it writes, so a test leaves nothing behind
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
 * A wallet its owner shared with one other user, each holding a grant on it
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
 * Whether the `wallets` stream of `userId` carries `walletId`, in both reads a stream makes of its own domain
 */
async function carries(tx: Executor, userId: string, walletId: string) {
  const store = createDrizzleSyncStore(getSyncTable(walletsSync.name), tx)
  const holds = (rows: Row[]) => rows.some((row) => row.id === walletId)
  return {
    // what the stream sends when it reconnects
    incremental: holds(await store.selectInitial(userId, { since: BEFORE })),
    // what it reads to push a change live
    push: holds(await store.selectByIdsInDomain(userId, [walletId])),
  }
}

const CARRIED = { incremental: true, push: true }
const LEFT_OUT = { incremental: false, push: false }

describe('the wallets stream', () => {
  it('carries a deleted wallet to its owner only', async () => {
    await rollback(async (tx) => {
      const { ownerId, holderId, walletId } = await shared(tx)
      expect(await carries(tx, holderId, walletId)).toEqual(CARRIED)

      // deleting a wallet soft deletes the wallet row before its grants. this is the state in between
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

      // the push read is what a live change goes through, so a change made while the grant is deleted reaches the holder on no stream and in no later sync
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
