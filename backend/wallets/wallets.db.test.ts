import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, subscriber } from '../db/database'
import { wallets } from '../db/schema'
import { getSyncTable } from '../sync/registry'
import { createDrizzleSyncStore } from '../sync/store'
import {
  BEFORE,
  caller,
  createFixtures,
  OTHER_SESSION,
  SESSION,
  type Fixtures,
} from '../sync/tables/fixtures'
import { walletsSync } from '../sync/tables/wallets'
import { lockWallet, rotationLock, unlockWallet } from './wallets.service'

// runs the rotation flag against Postgres, because a trigger and a stream query carry it to other sessions
// `lockWallet` and `unlockWallet` use the module's own connection, so fixtures are committed and deleted after each test

let fixtures: Fixtures

beforeEach(() => {
  fixtures = createFixtures()
})

afterEach(async () => {
  await fixtures.cleanup()
})

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

/**
 * Create a wallet shared by its owner with one other user. Both hold a grant
 */
async function shared() {
  const ownerId = await fixtures.user()
  const holderId = await fixtures.user()
  const walletId = await fixtures.wallet()
  for (const userId of [ownerId, holderId]) {
    await fixtures.grant({ userId, walletId, grantedBy: ownerId })
  }
  return { ownerId, holderId, walletId }
}

/**
 * Read the columns of a wallet that the flag must or must not change
 */
async function stored(walletId: string) {
  const [row] = await db
    .select({
      rotating: wallets.rotating,
      opTime: wallets.opTime,
      syncedAt: wallets.syncedAt,
      payload: wallets.payload,
      cipherSuite: wallets.cipherSuite,
      deleted: wallets.deleted,
    })
    .from(wallets)
    .where(eq(wallets.id, walletId))
  return row!
}

describe('the rotation flag on the wallet row', () => {
  it('is set when a session takes the rotation lock', async () => {
    const { ownerId, walletId } = await shared()
    const before = await stored(walletId)

    expect(await lockWallet(caller(ownerId), walletId)).toBe('acquired')

    const after = await stored(walletId)
    expect(after.rotating).toBe(true)
    expect(after.syncedAt.valueOf()).toBeGreaterThan(before.syncedAt.valueOf())
  })

  it('is cleared when the session holding the lock releases it', async () => {
    const { ownerId, walletId } = await shared()
    await lockWallet(caller(ownerId), walletId)
    const locked = await stored(walletId)

    expect(await unlockWallet(caller(ownerId), walletId)).toBe(true)

    const after = await stored(walletId)
    expect(after.rotating).toBe(false)
    expect(after.syncedAt.valueOf()).toBeGreaterThan(locked.syncedAt.valueOf())
  })

  it('stays set when a session that does not hold the lock releases it', async () => {
    const { ownerId, walletId } = await shared()
    await lockWallet(caller(ownerId), walletId)

    expect(await unlockWallet(caller(ownerId, OTHER_SESSION), walletId)).toBe(
      false,
    )

    expect((await stored(walletId)).rotating).toBe(true)
  })

  // `op_time` and `payload` are part of the seal's associated data. Changing either breaks the seal
  it('changes without touching the sealed payload or its op time', async () => {
    const { ownerId, walletId } = await shared()
    const before = await stored(walletId)

    await lockWallet(caller(ownerId), walletId)

    const after = await stored(walletId)
    expect(after.opTime).toEqual(before.opTime)
    expect(after.payload).toEqual(before.payload)
    expect(after.cipherSuite).toEqual(before.cipherSuite)
    expect(after.deleted).toEqual(before.deleted)
  })

  it('reaches a holder whose own streams on the wallet are refused', async () => {
    const { ownerId, holderId, walletId } = await shared()
    await lockWallet(caller(ownerId, OTHER_SESSION), walletId)

    const store = createDrizzleSyncStore(getSyncTable(walletsSync.name))
    const rows = await store.selectInitial(holderId, { since: BEFORE })

    expect(rows.find((row) => row.id === walletId)?.rotating).toBe(true)
  })

  it('tells a lock taken from nobody or another session apart from one the session already held', async () => {
    const { ownerId, walletId } = await shared()

    expect(await lockWallet(caller(ownerId, OTHER_SESSION), walletId)).toBe(
      'acquired',
    )
    expect(await lockWallet(caller(ownerId, OTHER_SESSION), walletId)).toBe(
      'held',
    )
    expect(await lockWallet(caller(ownerId, SESSION), walletId, true)).toBe(
      'acquired',
    )
  })

  it('is read without taking it, as held by the session, by another session or by nobody', async () => {
    const { ownerId, walletId } = await shared()

    expect(await rotationLock(caller(ownerId, SESSION), walletId)).toBe('free')
    expect(await stored(walletId)).toMatchObject({ rotating: false })

    await lockWallet(caller(ownerId, OTHER_SESSION), walletId)
    expect(await rotationLock(caller(ownerId, SESSION), walletId)).toBe(
      'held_elsewhere',
    )
    expect(await rotationLock(caller(ownerId, OTHER_SESSION), walletId)).toBe(
      'held',
    )
  })

  it('is not written again by a second session failing to take the lock', async () => {
    const { ownerId, walletId } = await shared()
    expect(await lockWallet(caller(ownerId, OTHER_SESSION), walletId)).toBe(
      'acquired',
    )
    const locked = await stored(walletId)

    expect(await lockWallet(caller(ownerId, SESSION), walletId)).toBe(
      'held_elsewhere',
    )

    const after = await stored(walletId)
    expect(after.rotating).toBe(true)
    // stamping the row again would push it to every holder for nothing
    expect(after.syncedAt).toEqual(locked.syncedAt)
  })

  // `protect` would replace the flag, so we write to the store directly to test the trigger alone
  it('survives a write that goes straight to the store with a newer op time', async () => {
    const { ownerId, walletId } = await shared()
    await lockWallet(caller(ownerId), walletId)
    const before = await stored(walletId)

    const store = createDrizzleSyncStore(getSyncTable(walletsSync.name))
    await store.upsert([
      {
        id: walletId,
        rotating: false,
        payload: before.payload,
        cipherSuite: before.cipherSuite,
        opTime: new Date(),
        deleted: false,
      },
    ])

    expect((await stored(walletId)).rotating).toBe(true)
  })

  it('is not written again by a session releasing a lock it does not hold', async () => {
    const { ownerId, holderId, walletId } = await shared()
    await lockWallet(caller(ownerId), walletId)
    const locked = await stored(walletId)

    expect(await unlockWallet(caller(holderId, OTHER_SESSION), walletId)).toBe(
      false,
    )

    expect((await stored(walletId)).syncedAt).toEqual(locked.syncedAt)
  })
})
