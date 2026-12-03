import { eq, sql, TransactionRollbackError } from 'drizzle-orm'
import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { db, type Executor } from '../db/database'
import { users } from '../db/schema'
import { setStorageLimit } from '../users/users.service'
import { acceptWrites } from './engine'
import { getSyncTable } from './registry'
import { DEFAULT_STORAGE_LIMIT_MB, storageUsage } from './storage'
import { createDrizzleSyncStore } from './store'
import { accountsSync } from './tables/accounts'
import { caller, createFixtures, LATER } from './tables/fixtures'
import { knownUsersSync } from './tables/knownUsers'
import { Row, StorageFullError } from './types'

/**
 * Run `test` in a transaction, then roll it back
 */
async function rolledBack(test: (tx: Executor) => Promise<void>) {
  try {
    await db.transaction(async (tx) => {
      await test(tx)
      tx.rollback()
    })
  } catch (err) {
    if (!(err instanceof TransactionRollbackError)) {
      throw err
    }
  }
}

/**
 * Store one batch the way a stream does, with the storage limit checked
 */
async function upload(
  tx: Executor,
  registration: string,
  userId: string,
  domainId: string,
  rows: Row[],
) {
  const config = getSyncTable(registration)
  const { refused } = await acceptWrites(
    config.domainType,
    caller(userId),
    domainId,
    [{ table: config.name, rows }],
    createDrizzleSyncStore(tx),
    { storageUsage },
  )
  expect(refused).toEqual([])
}

/**
 * Bytes the accounts of `walletId` take on disk
 */
async function accountBytes(tx: Executor, walletId: string): Promise<number> {
  const { rows } = await tx.execute<{ bytes: number }>(
    sql`SELECT coalesce(sum(pg_column_size(a.*)), 0)::int AS bytes FROM accounts a WHERE wallet_id = ${walletId}`,
  )
  return rows[0]!.bytes
}

/**
 * A new row as a client uploads it, with a payload of `size` random bytes
 *
 * Random like real ciphertext, so Postgres can't compress it. The trigger measures a row before compression, so a compressible one counts for more than it takes
 */
function sealed(size: number, fields: Row = {}): Row {
  return {
    id: crypto.randomUUID(),
    payload: randomBytes(size).toString('base64'),
    cipherSuite: 'suite',
    opTime: LATER,
    deleted: false,
    ...fields,
  }
}

async function usernameOf(tx: Executor, userId: string): Promise<string> {
  const [user] = await tx
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, userId))
  return user!.username
}

/**
 * Create a wallet its owner shared with a writer
 */
async function sharedWallet(tx: Executor) {
  const fixtures = createFixtures(tx)
  const ownerId = await fixtures.user()
  const holderId = await fixtures.user()
  const walletId = await fixtures.wallet()
  await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
  await fixtures.grant({ userId: holderId, walletId, grantedBy: ownerId })
  return { ownerId, holderId, walletId }
}

describe('storage', () => {
  it('charges the rows of a wallet to its owner, whoever writes them', async () => {
    await rolledBack(async (tx) => {
      const { ownerId, holderId, walletId } = await sharedWallet(tx)

      await upload(tx, accountsSync.name, holderId, walletId, [
        sealed(100, { walletId }),
        sealed(2000, { walletId }),
      ])

      expect((await storageUsage(ownerId, tx)).used).toBe(
        await accountBytes(tx, walletId),
      )
      expect((await storageUsage(holderId, tx)).used).toBe(0)
    })
  })

  it('counts an update as the change in the size of the row', async () => {
    await rolledBack(async (tx) => {
      const { ownerId, walletId } = await sharedWallet(tx)
      const row = sealed(100, {
        walletId,
        opTime: new Date(LATER.getTime() - 1000),
      })
      await upload(tx, accountsSync.name, ownerId, walletId, [row])

      await upload(tx, accountsSync.name, ownerId, walletId, [
        { ...row, ...sealed(3000, { id: row.id }) },
      ])

      expect((await storageUsage(ownerId, tx)).used).toBe(
        await accountBytes(tx, walletId),
      )
    })
  })

  it('counts nothing for an update that last-write-wins drops', async () => {
    await rolledBack(async (tx) => {
      const { ownerId, walletId } = await sharedWallet(tx)
      const row = sealed(100, { walletId })
      await upload(tx, accountsSync.name, ownerId, walletId, [row])
      const before = await storageUsage(ownerId, tx)

      await upload(tx, accountsSync.name, ownerId, walletId, [
        {
          ...row,
          payload: randomBytes(3000).toString('base64'),
          opTime: new Date(LATER.getTime() - 1000),
        },
      ])

      expect((await storageUsage(ownerId, tx)).used).toBe(before.used)
    })
  })

  it("charges the rows of a user's own stream to that user", async () => {
    await rolledBack(async (tx) => {
      const userId = await createFixtures(tx).user()

      await upload(tx, knownUsersSync.name, userId, userId, [
        sealed(500, { ownerId: userId }),
      ])

      const { rows } = await tx.execute<{ bytes: number }>(
        sql`SELECT coalesce(sum(pg_column_size(k.*)), 0)::int AS bytes FROM known_users k WHERE owner_id = ${userId}`,
      )
      expect((await storageUsage(userId, tx)).used).toBe(rows[0]!.bytes)
    })
  })

  it('refuses a batch that would take the owner over their limit, and stores none of it', async () => {
    await rolledBack(async (tx) => {
      const { ownerId, holderId, walletId } = await sharedWallet(tx)
      await setStorageLimit(await usernameOf(tx, ownerId), 0, tx)

      const refused = upload(tx, accountsSync.name, holderId, walletId, [
        sealed(100, { walletId }),
      ])

      await expect(refused).rejects.toBeInstanceOf(StorageFullError)
      await expect(refused).rejects.toHaveProperty('ownerId', ownerId)
      expect(await accountBytes(tx, walletId)).toBe(0)
      expect((await storageUsage(ownerId, tx)).used).toBe(0)
    })
  })

  it('accepts a batch that adds no bytes while the owner is over their limit, such as a deletion or a rotation', async () => {
    await rolledBack(async (tx) => {
      const { ownerId, walletId } = await sharedWallet(tx)
      const deleted = sealed(2000, { walletId })
      const rotated = sealed(2000, { walletId })
      await upload(tx, accountsSync.name, ownerId, walletId, [deleted, rotated])
      await setStorageLimit(await usernameOf(tx, ownerId), 0, tx)
      const later = new Date(LATER.getTime() + 1000)

      await upload(tx, accountsSync.name, ownerId, walletId, [
        { ...deleted, payload: 'AA==', deleted: true, opTime: later },
        {
          ...rotated,
          payload: randomBytes(2000).toString('base64'),
          opTime: later,
        },
      ])

      expect((await storageUsage(ownerId, tx)).used).toBe(
        await accountBytes(tx, walletId),
      )
    })
  })

  it("applies an account's own limit, and the default once that limit is removed", async () => {
    await rolledBack(async (tx) => {
      const userId = await createFixtures(tx).user()
      const username = await usernameOf(tx, userId)

      await setStorageLimit(username, 500, tx)
      const raised = await storageUsage(userId, tx)
      await setStorageLimit(username, null, tx)

      expect(raised.limit).toBe(500_000_000)
      expect((await storageUsage(userId, tx)).limit).toBe(
        DEFAULT_STORAGE_LIMIT_MB * 1_000_000,
      )
    })
  })
})
