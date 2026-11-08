import { eq, sql } from 'drizzle-orm'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, subscriber } from '../../db/database'
import { accounts, users, walletGrants, walletRotations } from '../../db/schema'
import { delay, MAX_CLOCK_SKEW } from '../../lib/shared'
import { lockWallet, type LockResult } from '../../wallets/wallets.service'
import { acceptWrites } from '../engine'
import { getSyncTable } from '../registry'
import { createDrizzleSyncStore } from '../store'
import {
  FutureRowError,
  InvalidRowError,
  ProtectionError,
  Row,
  SyncPermissionError,
} from '../types'
import { WalletLockedError } from './access'
import { accountsSync } from './accounts'
import {
  attempt,
  BEFORE,
  caller,
  createFixtures,
  LATER,
  OTHER_SESSION,
  SESSION,
  write,
  type Fixtures,
} from './fixtures'
import { recordsSync } from './records'
import { heldWalletGrantsSync, issuedWalletGrantsSync } from './walletGrants'
import { walletsSync } from './wallets'
import { DateTime, Duration } from 'luxon'

/**
 * Returns true if another connection is blocked on a lock in a query on `wallet_grants`. Both a write and a rotation lock query that table
 */
async function blockedOnAGrant(): Promise<boolean> {
  const { rows } = await db.execute<{ waiting: number }>(sql`
    SELECT count(*)::int AS waiting
    FROM pg_stat_activity
    WHERE pid <> pg_backend_pid()
      AND cardinality(pg_blocking_pids(pid)) > 0
      AND query ILIKE '%wallet_grants%'
  `)
  return (rows[0]?.waiting ?? 0) > 0
}

/**
 * Wait until another connection is blocked on a lock over `wallet_grants`
 *
 * Postgres pushes no event when a query starts waiting, so we poll. The blocked state lasts until the lock is released, so we can't miss it. The deadline is below vitest's, so a hung test reports what it waited for
 */
async function untilBlocked(
  timeoutMs = Duration.fromObject({ seconds: 3 }).toMillis(),
) {
  const deadline = Date.now() + timeoutMs
  while (!(await blockedOnAGrant())) {
    if (Date.now() > deadline) {
      throw new Error('timed out waiting for a query to block on a lock')
    }
    await delay(5)
  }
}

// runs the server's whole write path against Postgres: the access check, the merge onto the stored row and each table's `protect`
// fixtures are committed and deleted after each test, because the row lock tests need a second connection to see them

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
 * The sealed and sync columns of a new row as a client uploads it
 */
const sealedRow = {
  payload: 'AA==',
  cipherSuite: 'suite',
  opTime: LATER,
  deleted: false,
}

/**
 * A new grant as a client uploads it, before `protect` fixes it
 */
function newGrant(fields: Row): Row {
  return {
    id: crypto.randomUUID(),
    accessLevel: 'write',
    grantedAt: LATER,
    cipher: 'AA==',
    encDomainKey: 'AA==',
    cipherSuite: 'suite',
    signature: 'AA==',
    opTime: LATER,
    deleted: false,
    ...fields,
  }
}

/**
 * Dated further ahead of the server's clock than a grant may be
 */
const AHEAD = DateTime.utc()
  .plus(MAX_CLOCK_SKEW)
  .plus({ minutes: 1 })
  .toJSDate()

/**
 * Create a wallet its owner shared with one other user at `accessLevel`
 */
async function shared(accessLevel: 'read' | 'write') {
  const ownerId = await fixtures.user()
  const holderId = await fixtures.user()
  const walletId = await fixtures.wallet()
  await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
  const held = await fixtures.grant({
    userId: holderId,
    walletId,
    grantedBy: ownerId,
    accessLevel,
  })
  return { ownerId, holderId, walletId, held }
}

describe('a batch', () => {
  it('has every row refused when the caller may only read the wallet', async () => {
    const { holderId, walletId } = await shared('read')
    const account = await fixtures.account(walletId)
    const ids = [crypto.randomUUID(), crypto.randomUUID()]

    const { stored, refused } = await attempt(
      getSyncTable(recordsSync.name),
      caller(holderId),
      walletId,
      ids.map((id) => ({ id, accountId: account.id, opTime: LATER })),
    )

    expect(stored).toEqual([])
    expect(refused).toEqual(
      ids.map((id) => ({
        table: 'records',
        id,
        error: expect.any(SyncPermissionError),
      })),
    )
  })

  it('makes a rotation lock wait until a write in progress is stored', async () => {
    const { ownerId, walletId } = await shared('write')
    const account = await fixtures.account(walletId)
    const config = getSyncTable(accountsSync.name)
    let settled = false
    let locking: Promise<LockResult> | undefined

    await db.transaction(async (tx) => {
      await acceptWrites(
        config.domainType,
        caller(ownerId),
        walletId,
        // newer than the fixture, so last-write-wins stores it
        [
          {
            table: config.name,
            rows: [{ id: account.id, payload: 'AQ==', opTime: new Date() }],
          },
        ],
        createDrizzleSyncStore(tx),
      )
      locking = lockWallet(caller(ownerId, OTHER_SESSION), walletId)
      void locking.finally(() => (settled = true))
      // the lock request is waiting on the grant this write holds, so it cannot have settled
      await untilBlocked()
      expect(settled).toBe(false)
    })

    expect(await locking).toEqual({ leaseId: expect.any(String) })
    const [stored] = await db
      .select({ payload: accounts.payload })
      .from(accounts)
      .where(eq(accounts.id, account.id))
    expect(stored!.payload).toBe('AQ==')
  })

  it('is refused when it waited on a rotation lock being taken', async () => {
    const { holderId, walletId } = await shared('write')
    const account = await fixtures.account(walletId)
    let writing: Promise<Row[]> | undefined

    // the queries `lockWallet` makes, in a transaction we hold open while the write arrives
    await db.transaction(async (tx) => {
      await tx
        .select({ id: walletGrants.id })
        .from(walletGrants)
        .where(eq(walletGrants.walletId, walletId))
        .for('update')
      await tx
        .insert(walletRotations)
        .values({ walletId, sessionId: OTHER_SESSION })
      writing = write(
        getSyncTable(accountsSync.name),
        caller(holderId),
        walletId,
        [{ id: account.id, payload: 'AQ==', opTime: LATER }],
      )
      writing.catch(() => {})
      // the write waits on the grant this transaction locked. It sees the rotation once we commit
      await untilBlocked()
    })

    await expect(writing).rejects.toThrow(WalletLockedError)
  })

  it("sealed under a rotation's new key is stored while the session holds the wallet's rotation lock", async () => {
    const { ownerId, walletId } = await shared('write')
    const account = await fixtures.account(walletId)
    await fixtures.lockRow(walletId, SESSION)

    const [stored] = await write(
      getSyncTable(accountsSync.name),
      caller(ownerId),
      walletId,
      [{ id: account.id, payload: 'AQ==', opTime: LATER, rotating: true }],
    )

    expect(stored!.payload).toBe('AQ==')
  })

  it("sealed under a rotation's new key is refused once the session no longer holds the wallet's rotation lock", async () => {
    const { ownerId, walletId } = await shared('write')
    const account = await fixtures.account(walletId)

    await expect(
      write(getSyncTable(accountsSync.name), caller(ownerId), walletId, [
        { id: account.id, payload: 'AQ==', opTime: LATER, rotating: true },
      ]),
    ).rejects.toThrow(WalletLockedError)
  })

  it('refuses only the rows of a lost rotation when it carries rows of several rotations', async () => {
    const ownerId = await fixtures.user()
    const kept = await fixtures.wallet()
    const lost = await fixtures.wallet()
    for (const walletId of [kept, lost]) {
      await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    }
    await fixtures.lockRow(kept, SESSION)

    const { stored, refused } = await attempt(
      getSyncTable(walletsSync.name),
      caller(ownerId),
      ownerId,
      [kept, lost].map((id) => ({
        id,
        payload: 'AQ==',
        opTime: LATER,
        deleted: false,
        rotating: true,
      })),
    )

    expect(stored).toEqual([expect.objectContaining({ id: kept })])
    expect(refused).toEqual([
      { table: 'wallets', id: lost, error: expect.any(WalletLockedError) },
    ])
    // nobody holds the lock of `lost`
    expect((refused[0]!.error as WalletLockedError).leaseId).toBeNull()
  })
})

describe("an owner's own grant", () => {
  const held = getSyncTable(heldWalletGrantsSync.name)
  const issued = getSyncTable(issuedWalletGrantsSync.name)

  it('is refused when it gives less than write access', async () => {
    const userId = await fixtures.user()
    const claimed = await fixtures.wallet()
    const walletId = await fixtures.wallet()
    const own = await fixtures.grant({ userId, walletId, grantedBy: userId })
    const downgrade = {
      id: own.id,
      walletId,
      accessLevel: 'read',
      opTime: LATER,
      deleted: false,
    }

    await expect(
      write(held, caller(userId), userId, [
        newGrant({
          walletId: claimed,
          userId,
          grantedBy: userId,
          accessLevel: 'read',
        }),
      ]),
    ).rejects.toThrow(ProtectionError)
    await expect(
      write(held, caller(userId), userId, [downgrade]),
    ).rejects.toThrow(ProtectionError)
    await expect(
      write(issued, caller(userId), userId, [downgrade]),
    ).rejects.toThrow(ProtectionError)
  })

  it('can only be rewritten by the rotating session during a rotation', async () => {
    const userId = await fixtures.user()
    const walletId = await fixtures.wallet()
    const own = await fixtures.grant({ userId, walletId, grantedBy: userId })
    await fixtures.lockRow(walletId, SESSION)
    const rewrap = {
      id: own.id,
      encDomainKey: 'AQ==',
      opTime: LATER,
      deleted: false,
    }

    await expect(
      write(held, caller(userId, OTHER_SESSION), userId, [rewrap]),
    ).rejects.toThrow(WalletLockedError)
    const [stored] = await write(held, caller(userId), userId, [rewrap])

    expect(stored).toMatchObject({ encDomainKey: 'AQ==' })
  })
})

describe('a held grant', () => {
  const held = getSyncTable(heldWalletGrantsSync.name)

  it('can claim a wallet nobody holds, only for the caller', async () => {
    const userId = await fixtures.user()
    const otherId = await fixtures.user()
    const walletId = await fixtures.wallet()

    // a client claiming the wallet for another user, or in another user's name
    for (const someone of [
      { userId: otherId, grantedBy: userId },
      { userId, grantedBy: otherId },
    ]) {
      await expect(
        write(held, caller(userId), userId, [
          newGrant({ walletId, ...someone }),
        ]),
      ).rejects.toThrow(ProtectionError)
    }
    const [stored] = await write(held, caller(userId), userId, [
      newGrant({ walletId, userId, grantedBy: userId }),
    ])

    expect(stored).toMatchObject({ userId, grantedBy: userId, walletId })
  })

  it('cannot claim a wallet another user holds', async () => {
    const { walletId } = await shared('write')
    const intruderId = await fixtures.user()

    await expect(
      write(held, caller(intruderId), intruderId, [
        {
          id: crypto.randomUUID(),
          walletId,
          userId: intruderId,
          grantedBy: intruderId,
          accessLevel: 'write',
          grantedAt: LATER,
          cipher: 'AA==',
          encDomainKey: 'AA==',
          cipherSuite: 'suite',
          signature: 'AA==',
          opTime: LATER,
          deleted: false,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot claim a wallet whose grants are all deleted', async () => {
    const ownerId = await fixtures.user()
    const intruderId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({
      userId: ownerId,
      walletId,
      grantedBy: ownerId,
      deleted: true,
    })

    await expect(
      write(held, caller(intruderId), intruderId, [
        {
          id: crypto.randomUUID(),
          walletId,
          userId: intruderId,
          grantedBy: intruderId,
          accessLevel: 'write',
          grantedAt: LATER,
          cipher: 'AA==',
          encDomainKey: 'AA==',
          cipherSuite: 'suite',
          signature: 'AA==',
          opTime: LATER,
          deleted: false,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('can be deleted by a read-only holder, losing its key material and keeping every other column', async () => {
    const { holderId, walletId, held: grant } = await shared('read')

    const [stored] = await write(held, caller(holderId), holderId, [
      {
        id: grant.id,
        deleted: true,
        opTime: LATER,
        // a client trying to raise its access level while leaving
        accessLevel: 'write',
        walletId,
      },
    ])

    expect(stored).toMatchObject({
      id: grant.id,
      deleted: true,
      opTime: LATER,
      accessLevel: 'read',
      cipher: '',
      encDomainKey: '',
      signature: '',
    })
  })

  it("cannot claim a wallet when it is dated too far ahead of the server's clock", async () => {
    const userId = await fixtures.user()
    const walletId = await fixtures.wallet()

    await expect(
      write(held, caller(userId), userId, [
        newGrant({ walletId, userId, grantedBy: userId, grantedAt: AHEAD }),
      ]),
    ).rejects.toThrow(FutureRowError)
  })

  it('can be deleted whatever date the client sends with it', async () => {
    const { holderId, held: grant } = await shared('read')

    const [stored] = await write(held, caller(holderId), holderId, [
      { id: grant.id, deleted: true, opTime: LATER, grantedAt: AHEAD },
    ])

    expect(stored).toMatchObject({
      deleted: true,
      grantedAt: grant.grantedAt,
    })
  })

  it('cannot be rewritten by its holder when another user issued it', async () => {
    const { holderId, walletId, held: grant } = await shared('read')

    await expect(
      write(held, caller(holderId), holderId, [
        {
          id: grant.id,
          walletId,
          // a holder trying to point their grant at a key they chose
          encDomainKey: 'AQ==',
          cipher: 'AQ==',
          accessLevel: 'write',
          opTime: LATER,
          deleted: false,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot be restored by its holder once deleted', async () => {
    const ownerId = await fixtures.user()
    const holderId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    const revoked = await fixtures.grant({
      userId: holderId,
      walletId,
      grantedBy: ownerId,
      deleted: true,
    })

    await expect(
      write(held, caller(holderId), holderId, [
        { id: revoked.id, walletId, opTime: LATER, deleted: false },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('can be deleted by its holder once its issuer deleted it', async () => {
    const ownerId = await fixtures.user()
    const holderId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    const revoked = await fixtures.grant({
      userId: holderId,
      walletId,
      grantedBy: ownerId,
      deleted: true,
    })

    const [stored] = await write(held, caller(holderId), holderId, [
      { id: revoked.id, walletId, opTime: LATER, deleted: true },
    ])

    expect(stored).toMatchObject({ id: revoked.id, deleted: true })
  })

  it('cannot be moved to another wallet or user', async () => {
    const ownerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    const elsewhere = await fixtures.wallet()
    const victimId = await fixtures.user()
    const grant = await fixtures.grant({
      userId: ownerId,
      walletId,
      grantedBy: ownerId,
    })

    for (const moved of [
      { walletId: elsewhere },
      { userId: victimId },
      { grantedBy: victimId },
    ]) {
      await expect(
        write(held, caller(ownerId), ownerId, [
          { id: grant.id, ...moved, opTime: LATER, deleted: false },
        ]),
      ).rejects.toThrow(ProtectionError)
    }
  })
})

describe('an issued grant', () => {
  const issued = getSyncTable(issuedWalletGrantsSync.name)

  it('cannot be issued on a wallet the caller may only read', async () => {
    const { holderId, walletId } = await shared('read')
    const strangerId = await fixtures.user()

    await expect(
      write(issued, caller(holderId), holderId, [
        {
          id: crypto.randomUUID(),
          walletId,
          userId: strangerId,
          grantedBy: holderId,
          accessLevel: 'read',
          grantedAt: LATER,
          cipher: 'AA==',
          encDomainKey: 'AA==',
          cipherSuite: 'suite',
          signature: 'AA==',
          opTime: LATER,
          deleted: false,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it("cannot be issued in another user's name", async () => {
    const { ownerId, walletId } = await shared('write')
    const strangerId = await fixtures.user()
    const someoneElse = await fixtures.user()

    await expect(
      write(issued, caller(ownerId), ownerId, [
        newGrant({
          walletId,
          userId: strangerId,
          grantedBy: someoneElse,
          accessLevel: 'read',
        }),
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it("cannot be issued by a holder who may write but doesn't own the wallet", async () => {
    const { holderId, walletId } = await shared('write')
    const strangerId = await fixtures.user()

    await expect(
      write(issued, caller(holderId), holderId, [
        newGrant({ walletId, userId: strangerId, grantedBy: holderId }),
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot be issued while another session rotates the wallet', async () => {
    const { ownerId, walletId } = await shared('write')
    const strangerId = await fixtures.user()
    const leaseId = await fixtures.lockRow(walletId, OTHER_SESSION)

    await expect(
      write(issued, caller(ownerId), ownerId, [
        newGrant({ walletId, userId: strangerId, grantedBy: ownerId }),
      ]),
    ).rejects.toMatchObject({ leaseId })
  })

  it("is refused when it is dated too far ahead of the server's clock", async () => {
    const { ownerId, walletId } = await shared('write')
    const strangerId = await fixtures.user()

    await expect(
      write(issued, caller(ownerId), ownerId, [
        newGrant({
          walletId,
          userId: strangerId,
          grantedBy: ownerId,
          grantedAt: AHEAD,
        }),
      ]),
    ).rejects.toThrow(FutureRowError)
  })

  it('cannot be moved to another wallet or grantee when rewritten', async () => {
    const { ownerId, held: grant } = await shared('read')
    const { walletId: elsewhere } = await shared('write')
    const strangerId = await fixtures.user()

    for (const moved of [{ walletId: elsewhere }, { userId: strangerId }]) {
      await expect(
        write(issued, caller(ownerId), ownerId, [
          {
            id: grant.id,
            ...moved,
            accessLevel: 'write',
            opTime: LATER,
            deleted: false,
          },
        ]),
      ).rejects.toThrow(ProtectionError)
    }
    const [stored] = await write(issued, caller(ownerId), ownerId, [
      { id: grant.id, accessLevel: 'write', opTime: LATER, deleted: false },
    ])

    expect(stored).toMatchObject({ accessLevel: 'write' })
  })

  it('is refused as invalid when its grantee already holds a grant on the wallet', async () => {
    const { ownerId, holderId, walletId } = await shared('read')

    await expect(
      write(issued, caller(ownerId), ownerId, [
        newGrant({ walletId, userId: holderId, grantedBy: ownerId }),
      ]),
    ).rejects.toThrow(InvalidRowError)
  })

  it('can be deleted by an owner who already left the wallet', async () => {
    const ownerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    // leaving deletes the owner's own grant first, so the owner can no longer write to the wallet
    await fixtures.grant({
      userId: ownerId,
      walletId,
      grantedBy: ownerId,
      deleted: true,
    })
    const grant = await fixtures.grant({
      userId: await fixtures.user(),
      walletId,
      grantedBy: ownerId,
    })

    const [stored] = await write(issued, caller(ownerId), ownerId, [
      { id: grant.id, deleted: true, opTime: LATER, walletId },
    ])

    expect(stored).toMatchObject({ id: grant.id, deleted: true })
  })

  it('loses its key material when it arrives already revoked', async () => {
    const ownerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })

    const [stored] = await write(issued, caller(ownerId), ownerId, [
      newGrant({
        walletId,
        userId: await fixtures.user(),
        grantedBy: ownerId,
        deleted: true,
      }),
    ])

    expect(stored).toMatchObject({
      deleted: true,
      cipher: '',
      encDomainKey: '',
      signature: '',
    })
  })
})

describe('an issued grant, while its owner is in the grace period', () => {
  const issued = getSyncTable(issuedWalletGrantsSync.name)

  async function sharedInGrace() {
    const wallet = await shared('read')
    await db
      .update(users)
      .set({
        lifetime: false,
        paidUntil: DateTime.utc().minus({ minutes: 1 }).toJSDate(),
      })
      .where(eq(users.id, wallet.ownerId))
    return wallet
  }

  it('cannot be issued to someone else', async () => {
    const { ownerId, walletId } = await sharedInGrace()

    await expect(
      write(issued, caller(ownerId), ownerId, [
        newGrant({
          walletId,
          userId: await fixtures.user(),
          grantedBy: ownerId,
        }),
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('can be rewrapped at the same access level by the session rotating the wallet', async () => {
    const { ownerId, walletId, held } = await sharedInGrace()
    await fixtures.lockRow(walletId, SESSION)

    const [stored] = await write(issued, caller(ownerId), ownerId, [
      {
        id: held.id,
        accessLevel: 'read',
        cipher: 'AQ==',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({ id: held.id, cipher: 'AQ==' })
  })

  it('cannot be rewrapped by a session that holds no rotation lock', async () => {
    const { ownerId, held } = await sharedInGrace()

    await expect(
      write(issued, caller(ownerId), ownerId, [
        {
          id: held.id,
          accessLevel: 'read',
          cipher: 'AQ==',
          opTime: LATER,
          deleted: false,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot have its access level changed, even by the session rotating the wallet', async () => {
    const { ownerId, walletId, held } = await sharedInGrace()
    await fixtures.lockRow(walletId, SESSION)

    await expect(
      write(issued, caller(ownerId), ownerId, [
        { id: held.id, accessLevel: 'write', opTime: LATER, deleted: false },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot be restored once deleted, even by the session rotating the wallet', async () => {
    const ownerId = await fixtures.user({
      paidUntil: DateTime.utc().minus({ minutes: 1 }).toJSDate(),
    })
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    const revoked = await fixtures.grant({
      userId: await fixtures.user(),
      walletId,
      grantedBy: ownerId,
      deleted: true,
    })
    await fixtures.lockRow(walletId, SESSION)

    await expect(
      write(issued, caller(ownerId), ownerId, [
        { id: revoked.id, accessLevel: 'write', opTime: LATER, deleted: false },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('can be deleted', async () => {
    const { ownerId, walletId, held } = await sharedInGrace()

    const [stored] = await write(issued, caller(ownerId), ownerId, [
      { id: held.id, deleted: true, opTime: LATER, walletId },
    ])

    expect(stored).toMatchObject({ id: held.id, deleted: true })
  })
})

describe('a wallet row', () => {
  const wallet = getSyncTable(walletsSync.name)

  it('can be deleted by its owner while another session rotates the wallet', async () => {
    const ownerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    await fixtures.lockRow(walletId, OTHER_SESSION)

    const [stored] = await write(wallet, caller(ownerId), ownerId, [
      { id: walletId, deleted: true, opTime: LATER },
    ])

    expect(stored).toMatchObject({ id: walletId, deleted: true })
  })

  it('can be created by any user', async () => {
    const userId = await fixtures.user()
    // the grant claiming the wallet is uploaded after the wallet row
    const walletId = crypto.randomUUID()

    const [stored] = await write(wallet, caller(userId), userId, [
      {
        id: walletId,
        payload: 'AQ==',
        cipherSuite: 'suite',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({ id: walletId, payload: 'AQ==' })
  })

  it('cannot be overwritten while nobody holds the wallet', async () => {
    const intruderId = await fixtures.user()
    const walletId = await fixtures.wallet()

    await expect(
      write(wallet, caller(intruderId), intruderId, [
        { id: walletId, payload: 'AQ==', opTime: LATER, deleted: false },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot be edited by a read-only holder', async () => {
    const { holderId, walletId } = await shared('read')

    await expect(
      write(wallet, caller(holderId), holderId, [
        { id: walletId, payload: 'AQ==', opTime: LATER, deleted: false },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot claim its wallet is being rotated', async () => {
    const userId = await fixtures.user()
    const walletId = crypto.randomUUID()

    const [stored] = await write(wallet, caller(userId), userId, [
      {
        id: walletId,
        rotationLease: crypto.randomUUID(),
        payload: 'AQ==',
        cipherSuite: 'suite',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({ id: walletId, rotationLease: null })
  })

  it('cannot clear the rotation flag of the wallet it is rotating', async () => {
    const ownerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    // the real lock, since only it publishes the flag onto the row this test writes to
    const lock = await lockWallet(caller(ownerId, SESSION), walletId)

    const [stored] = await write(wallet, caller(ownerId), ownerId, [
      {
        id: walletId,
        rotationLease: null,
        payload: 'AQ==',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({
      id: walletId,
      rotationLease: (lock as { leaseId: string }).leaseId,
    })
  })
})

describe('the rows of a batch', () => {
  const account = getSyncTable(accountsSync.name)

  it.each([
    ['older', -1],
    ['as old', 0],
  ])('keep the stored version when the incoming one is %s', async (_, ms) => {
    const { ownerId, walletId } = await shared('write')
    const stored = await fixtures.account(walletId)

    const [kept] = await write(account, caller(ownerId), walletId, [
      {
        id: stored.id,
        payload: 'AQ==',
        opTime: new Date(BEFORE.valueOf() + ms),
      },
    ])

    expect(kept).toMatchObject({ payload: stored.payload, opTime: BEFORE })
  })

  it('skip a row stored in another wallet', async () => {
    const { ownerId, walletId } = await shared('write')
    const { walletId: elsewhere } = await shared('write')
    const foreign = await fixtures.account(elsewhere)
    const own = await fixtures.account(walletId)

    const stored = await write(account, caller(ownerId), walletId, [
      { id: foreign.id, payload: 'AQ==', opTime: LATER },
      { id: own.id, payload: 'AQ==', opTime: LATER },
    ])

    expect(stored).toEqual([
      expect.objectContaining({ id: own.id, payload: 'AQ==' }),
    ])
  })

  it('include a row that other users can also see, such as a shared wallet', async () => {
    const { ownerId, walletId } = await shared('read')

    const [stored] = await write(
      getSyncTable(walletsSync.name),
      caller(ownerId),
      ownerId,
      [{ id: walletId, payload: 'AQ==', opTime: LATER, deleted: false }],
    )

    expect(stored).toMatchObject({ id: walletId, payload: 'AQ==' })
  })

  it('are refused as invalid when they leave a required column empty', async () => {
    const { ownerId, walletId } = await shared('write')

    await expect(
      write(account, caller(ownerId), walletId, [
        { ...sealedRow, id: crypto.randomUUID(), walletId, payload: null },
      ]),
    ).rejects.toThrow(InvalidRowError)
  })

  it('are refused as invalid when an id is not a UUID', async () => {
    const { ownerId, walletId } = await shared('write')

    await expect(
      write(account, caller(ownerId), walletId, [
        { id: 'not-a-uuid', walletId, ...sealedRow },
      ]),
    ).rejects.toThrow(InvalidRowError)
  })

  it('are stored except the refused ones, each listed with why it was refused', async () => {
    const { ownerId, walletId } = await shared('write')
    const own = await fixtures.account(walletId)
    const foreign = await fixtures.account(await fixtures.wallet())
    const categoryId = (await fixtures.category(walletId)).id
    const record = (fields: Row): Row => ({
      id: crypto.randomUUID(),
      accountId: own.id,
      categoryId,
      debtId: null,
      plannedId: null,
      ...sealedRow,
      ...fields,
    })
    const first = record({})
    const elsewhere = record({ accountId: foreign.id })
    const notUuid = record({ id: 'not-a-uuid' })
    const ahead = record({ opTime: AHEAD })
    const last = record({})

    const { stored, refused } = await attempt(
      getSyncTable(recordsSync.name),
      caller(ownerId),
      walletId,
      [first, elsewhere, notUuid, ahead, last],
    )

    expect(stored.map((row) => row.id)).toEqual([first.id, last.id])
    expect(refused).toHaveLength(3)
    expect(refused).toEqual(
      expect.arrayContaining([
        {
          table: 'records',
          id: elsewhere.id,
          error: expect.any(ProtectionError),
        },
        {
          table: 'records',
          id: notUuid.id,
          error: expect.any(InvalidRowError),
        },
        { table: 'records', id: ahead.id, error: expect.any(FutureRowError) },
      ]),
    )
  })
})
