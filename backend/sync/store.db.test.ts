import { eq } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db, ensureListening, Executor, subscriber } from '../db/database'
import { accounts } from '../db/schema'
import { getSyncTable } from './registry'
import { createDrizzleSyncStore } from './store'
import { accountsSync } from './tables/accounts'
import { createFixtures, LATER } from './tables/fixtures'
import { Changes } from './types'
import { DateTime } from 'luxon'

// runs the Postgres store against the real triggers, which stamp `synced_at` and send the notifications

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

const config = () => getSyncTable(accountsSync.name)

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
 * Settles with the first notification on `accounts_changes` that names `id`
 */
async function notified(id: string): Promise<Changes> {
  await ensureListening(config().channel)
  return new Promise((resolve) => {
    const listener = (payload: Changes) => {
      if (payload.ids.includes(id)) {
        subscriber.notifications.removeListener(config().channel, listener)
        resolve(payload)
      }
    }
    subscriber.notifications.addListener(config().channel, listener)
  })
}

describe('an upsert', () => {
  // notifications are only sent on commit, so these fixtures are committed and cleaned up
  it.each([
    ['names the origin it was written under', 'stream-1', 'stream-1'],
    ['names no origin when written without one', undefined, null],
  ])('notifies a change that %s', async (_, origin, expected) => {
    const fixtures = createFixtures()
    try {
      const ownerId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
      const account = await fixtures.account(walletId)
      const notification = notified(account.id)

      await createDrizzleSyncStore().upsert(
        config(),
        walletId,
        [{ ...account, payload: 'AQ==', opTime: LATER }],
        origin,
      )

      expect((await notification).origin).toBe(expected)
    } finally {
      await fixtures.cleanup()
    }
  })

  it('returns when its newest stored row was synced', async () => {
    await rollback(async (tx) => {
      const fixtures = createFixtures(tx)
      const walletId = await fixtures.wallet()
      const account = await fixtures.account(walletId)

      const syncedAt = await createDrizzleSyncStore(tx).upsert(
        config(),
        walletId,
        [{ ...account, payload: 'AQ==', opTime: LATER }],
      )

      const [stored] = await tx
        .select({ syncedAt: accounts.syncedAt })
        .from(accounts)
        .where(eq(accounts.id, account.id))
      expect(syncedAt).toEqual(stored!.syncedAt)
    })
  })

  it('returns no sync time when last-write-wins kept every stored row', async () => {
    await rollback(async (tx) => {
      const fixtures = createFixtures(tx)
      const walletId = await fixtures.wallet()
      const account = await fixtures.account(walletId)

      const syncedAt = await createDrizzleSyncStore(tx).upsert(
        config(),
        walletId,
        [{ ...account, payload: 'AQ==' }],
      )

      expect(syncedAt).toBeUndefined()
    })
  })
})

describe('an incremental sync', () => {
  it('also returns the deleted rows unchanged since the cursor, when asked for them', async () => {
    await rollback(async (tx) => {
      const fixtures = createFixtures(tx)
      const ownerId = await fixtures.user()
      const walletId = await fixtures.wallet()
      await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
      await fixtures.account(walletId)
      const deleted = await fixtures.account(walletId)
      await tx
        .update(accounts)
        .set({ deleted: true, opTime: LATER })
        .where(eq(accounts.id, deleted.id))
      // after every row was stored, so only the deleted rows can match
      const since = DateTime.utc().plus({ minutes: 1 }).toJSDate()
      const store = createDrizzleSyncStore(tx)

      const ids = async (withDeleted: boolean) =>
        (
          await store.selectInitial(config(), walletId, { since, withDeleted })
        ).map((row) => row.id)

      expect(await ids(true)).toEqual([deleted.id])
      expect(await ids(false)).toEqual([])
    })
  })
})
