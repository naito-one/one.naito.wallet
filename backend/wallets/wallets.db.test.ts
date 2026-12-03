import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, subscriber } from '../db/database'
import { users, wallets } from '../db/schema'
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
import { GRACE_PERIOD } from '../lib/shared'
import { walletsSync } from '../sync/tables/wallets'
import { AccountSuspendedError } from '../sync/types'
import {
  findWallets,
  lockWallet,
  rotationLock,
  unlockWallet,
  type LockResult,
} from './wallets.service'
import { DateTime } from 'luxon'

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
 * Get the lease of a lock `lockWallet` gave the caller
 *
 * @throws Error if the caller didn't get the lock
 */
function leaseOf(lock: LockResult): string {
  if (typeof lock === 'string') {
    throw new Error(`The lock was not taken: ${lock}`)
  }
  return lock.leaseId
}

/**
 * Read the columns of a wallet that the flag must or must not change
 */
async function stored(walletId: string) {
  const [row] = await db
    .select({
      rotationLease: wallets.rotationLease,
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
  it('carries the lease of the lock a session takes', async () => {
    const { ownerId, walletId } = await shared()
    const before = await stored(walletId)

    const lock = await lockWallet(caller(ownerId), walletId)

    const after = await stored(walletId)
    expect(after.rotationLease).toBe(leaseOf(lock))
    expect(after.syncedAt.valueOf()).toBeGreaterThan(before.syncedAt.valueOf())
  })

  it('is cleared when the session holding the lock releases it', async () => {
    const { ownerId, walletId } = await shared()
    await lockWallet(caller(ownerId), walletId)
    const locked = await stored(walletId)

    expect(await unlockWallet(caller(ownerId), walletId)).toBe(true)

    const after = await stored(walletId)
    expect(after.rotationLease).toBeNull()
    expect(after.syncedAt.valueOf()).toBeGreaterThan(locked.syncedAt.valueOf())
  })

  it('stays set when a session that does not hold the lock releases it', async () => {
    const { ownerId, walletId } = await shared()
    const lock = await lockWallet(caller(ownerId), walletId)

    expect(await unlockWallet(caller(ownerId, OTHER_SESSION), walletId)).toBe(
      false,
    )

    expect((await stored(walletId)).rotationLease).toBe(leaseOf(lock))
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
    const lock = await lockWallet(caller(ownerId, OTHER_SESSION), walletId)

    const rows = await createDrizzleSyncStore().selectInitial(
      getSyncTable(walletsSync.name),
      holderId,
      { since: BEFORE },
    )

    expect(rows.find((row) => row.id === walletId)?.rotationLease).toBe(
      leaseOf(lock),
    )
  })

  it('keeps its lease when the session holding the lock takes it again, and gets a new one on a takeover', async () => {
    const { ownerId, walletId } = await shared()
    const first = leaseOf(
      await lockWallet(caller(ownerId, OTHER_SESSION), walletId),
    )
    const locked = await stored(walletId)

    expect(
      leaseOf(await lockWallet(caller(ownerId, OTHER_SESSION), walletId)),
    ).toBe(first)
    expect((await stored(walletId)).syncedAt).toEqual(locked.syncedAt)
    const takenOver = leaseOf(
      await lockWallet(caller(ownerId, SESSION), walletId, true),
    )

    expect(takenOver).not.toBe(first)
    expect((await stored(walletId)).rotationLease).toBe(takenOver)
  })

  it('is read without taking it, as held by the session, by another session or by nobody', async () => {
    const { ownerId, walletId } = await shared()

    expect(await rotationLock(caller(ownerId, SESSION), walletId)).toBe('free')
    expect(await stored(walletId)).toMatchObject({ rotationLease: null })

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
    const lock = await lockWallet(caller(ownerId, OTHER_SESSION), walletId)
    const locked = await stored(walletId)

    expect(await lockWallet(caller(ownerId, SESSION), walletId)).toBe(
      'held_elsewhere',
    )

    const after = await stored(walletId)
    expect(after.rotationLease).toBe(leaseOf(lock))
    // stamping the row again would push it to every holder for nothing
    expect(after.syncedAt).toEqual(locked.syncedAt)
  })

  // `protect` would replace the flag, so we write to the store directly to test the trigger alone
  it('survives a write that goes straight to the store with a newer op time', async () => {
    const { ownerId, walletId } = await shared()
    const lock = await lockWallet(caller(ownerId), walletId)
    const before = await stored(walletId)

    await createDrizzleSyncStore().upsert(
      getSyncTable(walletsSync.name),
      ownerId,
      [
        {
          id: walletId,
          rotationLease: null,
          payload: before.payload,
          cipherSuite: before.cipherSuite,
          opTime: new Date(),
          deleted: false,
        },
      ],
    )

    expect((await stored(walletId)).rotationLease).toBe(leaseOf(lock))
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

describe('an account without time paid', () => {
  async function setPaidUntil(userId: string, paidUntil: Date | null) {
    await db
      .update(users)
      .set({ lifetime: false, paidUntil })
      .where(eq(users.id, userId))
  }

  const IN_GRACE = DateTime.utc().minus({ minutes: 1 }).toJSDate()
  const GRACE_ENDED = DateTime.utc()
    .minus(GRACE_PERIOD)
    .minus({ minutes: 1 })
    .toJSDate()

  it('gets no wallets from findWallets once its grace period ended', async () => {
    const { holderId, walletId } = await shared()
    const sessionId = await fixtures.session(holderId)
    await setPaidUntil(holderId, GRACE_ENDED)

    await expect(
      findWallets(caller(holderId, sessionId), [walletId]),
    ).rejects.toBeInstanceOf(AccountSuspendedError)
  })

  it('starts no rotation during its grace period', async () => {
    const { ownerId, walletId } = await shared()
    await setPaidUntil(ownerId, IN_GRACE)

    expect(await lockWallet(caller(ownerId), walletId)).toBe('payment_required')
    expect(await rotationLock(caller(ownerId), walletId)).toBe('free')
  })

  it('takes over no rotation during its grace period', async () => {
    const { ownerId, walletId } = await shared()
    await lockWallet(caller(ownerId, OTHER_SESSION), walletId)
    await setPaidUntil(ownerId, IN_GRACE)

    expect(await lockWallet(caller(ownerId), walletId, true)).toBe(
      'payment_required',
    )
  })

  it('resumes a rotation its session already holds the lock of during its grace period', async () => {
    const { ownerId, walletId } = await shared()
    const lock = leaseOf(await lockWallet(caller(ownerId), walletId))
    await setPaidUntil(ownerId, IN_GRACE)

    expect(leaseOf(await lockWallet(caller(ownerId), walletId))).toBe(lock)
  })

  it('resumes no rotation once its grace period ended', async () => {
    const { ownerId, walletId } = await shared()
    await lockWallet(caller(ownerId), walletId)
    await setPaidUntil(ownerId, GRACE_ENDED)

    expect(await lockWallet(caller(ownerId), walletId)).toBe('payment_required')
  })
})
