import { eq, TransactionRollbackError } from 'drizzle-orm'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, subscriber } from '../../db/database'
import { accounts, walletGrants, walletRotations } from '../../db/schema'
import { delay } from '../../lib/shared'
import { lockWallet } from '../../wallets/wallets.service'
import { acceptWrites } from '../engine'
import { getSyncTable } from '../registry'
import { createDrizzleSyncStore } from '../store'
import {
  Caller,
  ProtectionError,
  Row,
  SyncPermissionError,
  SyncTableConfig,
  WalletLockedError,
} from '../types'
import { accountsSync } from './accounts'
import { createFixtures, type Fixtures } from './fixtures'
import { recordsSync } from './records'
import { heldWalletGrantsSync, issuedWalletGrantsSync } from './walletGrants'
import { walletsSync } from './wallets'

/**
 * Runs the server's whole write path against Postgres: the access check a batch goes through, the merge onto the stored row, and each table's own `protect`
 *
 * This is what decides whether one user's write can reach another user's data, and every answer it gives comes from a query, so none of it can be covered without a database. `acceptWrites` is the entry point a stream and an endpoint both write through
 *
 * Fixtures are committed and deleted after each test, since the tests of row locks need a second connection to see them. Each write is rolled back
 */

const SESSION = '55555555-5555-4555-8555-555555555555'
const OTHER_SESSION = '66666666-6666-4666-8666-666666666666'
const LATER = new Date('2026-06-01T00:00:00.000Z')

let fixtures: Fixtures

beforeEach(() => {
  fixtures = createFixtures()
})

afterEach(async () => {
  await fixtures.cleanup()
})

// the database module opens a listener connection when it is imported, which would hold the process open after the last test
afterAll(async () => {
  await subscriber.close()
})

const caller = (userId: string, sessionId = SESSION): Caller => ({
  userId,
  sessionId,
})

/**
 * What a stream does with one incoming batch, rolled back once stored
 *
 * @returns The rows stored
 */
async function write(
  config: SyncTableConfig,
  who: Caller,
  domainId: string,
  rows: Row[],
): Promise<Row[]> {
  let written: Row[] = []
  try {
    await db.transaction(async (tx) => {
      written = await acceptWrites(
        config,
        who,
        domainId,
        rows,
        createDrizzleSyncStore(config, tx),
      )
      tx.rollback()
    })
  } catch (err) {
    if (!(err instanceof TransactionRollbackError)) {
      throw err
    }
  }
  return written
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
 * A wallet its owner shared with `accessLevel`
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

describe('a batch as a whole', () => {
  it('is refused before any row is read when the caller may only read the wallet', async () => {
    const { holderId, walletId } = await shared('read')
    const account = await fixtures.account(walletId)

    await expect(
      write(getSyncTable(recordsSync.name), caller(holderId), walletId, [
        { id: crypto.randomUUID(), accountId: account.id, opTime: LATER },
      ]),
    ).rejects.toThrow(SyncPermissionError)
  })

  it('holds a rotation flag back until a write that already passed its checks is stored', async () => {
    const { ownerId, walletId } = await shared('write')
    const account = await fixtures.account(walletId)
    const config = getSyncTable(accountsSync.name)
    let settled = false
    let locking: Promise<string> | undefined

    await db.transaction(async (tx) => {
      await acceptWrites(
        config,
        caller(ownerId),
        walletId,
        // newer than the fixture, so last-write-wins stores it
        [{ id: account.id, payload: 'AQ==', opTime: new Date() }],
        createDrizzleSyncStore(config, tx),
      )
      locking = lockWallet(caller(ownerId, OTHER_SESSION), walletId)
      void locking.finally(() => (settled = true))
      await delay(200)
      expect(settled).toBe(false)
    })

    expect(await locking).toBe('held')
    const [stored] = await db
      .select({ payload: accounts.payload })
      .from(accounts)
      .where(eq(accounts.id, account.id))
    expect(stored!.payload).toBe('AQ==')
  })

  it('refuses a write that waited on a rotation flag being set', async () => {
    const { holderId, walletId } = await shared('write')
    const account = await fixtures.account(walletId)
    let writing: Promise<Row[]> | undefined

    // what `lockWallet` does, held open while the write arrives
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
      await delay(200)
    })

    await expect(writing).rejects.toThrow(WalletLockedError)
  })
})

describe("an owner's own grant", () => {
  const held = getSyncTable(heldWalletGrantsSync.name)
  const issued = getSyncTable(issuedWalletGrantsSync.name)

  it('always lets them write, whichever registration writes it', async () => {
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

    const [claim] = await write(held, caller(userId), userId, [
      newGrant({
        walletId: claimed,
        userId,
        grantedBy: userId,
        accessLevel: 'read',
      }),
    ])
    const [viaHeld] = await write(held, caller(userId), userId, [downgrade])
    const [viaIssued] = await write(issued, caller(userId), userId, [downgrade])

    expect(claim).toMatchObject({ accessLevel: 'write' })
    expect(viaHeld).toMatchObject({ accessLevel: 'write' })
    expect(viaIssued).toMatchObject({ accessLevel: 'write' })
  })

  it('is rewritten only by the session rotating the wallet while it has the flag', async () => {
    const userId = await fixtures.user()
    const walletId = await fixtures.wallet()
    const own = await fixtures.grant({ userId, walletId, grantedBy: userId })
    await fixtures.lock(walletId, SESSION)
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

describe('the grants you hold', () => {
  const held = getSyncTable(heldWalletGrantsSync.name)

  it('claim a wallet nobody holds, for the caller alone, whoever the client named', async () => {
    const userId = await fixtures.user()
    const otherId = await fixtures.user()
    const walletId = await fixtures.wallet()

    const [stored] = await write(held, caller(userId), userId, [
      {
        id: crypto.randomUUID(),
        walletId,
        // a client claiming the wallet for someone else, or in someone else's name
        userId: otherId,
        grantedBy: otherId,
        accessLevel: 'write',
        grantedAt: LATER,
        cipher: 'AA==',
        encDomainKey: 'AA==',
        cipherSuite: 'suite',
        signature: 'AA==',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({ userId, grantedBy: userId, walletId })
  })

  it('cannot claim a wallet someone already holds', async () => {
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

  it('cannot claim a wallet everyone has left, whose only grants are dropped', async () => {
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

  it('are dropped by a read-only holder leaving the wallet, and nothing else about them changes', async () => {
    const { holderId, walletId, held: grant } = await shared('read')

    const [stored] = await write(held, caller(holderId), holderId, [
      {
        id: grant.id,
        deleted: true,
        opTime: LATER,
        // a client trying to raise its own access level on the way out
        accessLevel: 'write',
        walletId,
      },
    ])

    expect(stored).toMatchObject({
      id: grant.id,
      deleted: true,
      opTime: LATER,
      accessLevel: 'read',
      encDomainKey: grant.encDomainKey,
    })
  })

  it('keep the key material whoever issued them wrapped, since only they manage a grant', async () => {
    const { holderId, walletId, held: grant } = await shared('read')

    const [stored] = await write(held, caller(holderId), holderId, [
      {
        id: grant.id,
        walletId,
        // a holder trying to point their own grant at a key they chose
        encDomainKey: 'AQ==',
        cipher: 'AQ==',
        accessLevel: 'write',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({
      encDomainKey: grant.encDomainKey,
      cipher: grant.cipher,
      accessLevel: 'read',
      opTime: LATER,
    })
  })

  it('cannot be moved to another wallet or another user', async () => {
    const ownerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    const elsewhere = await fixtures.wallet()
    const victimId = await fixtures.user()
    const grant = await fixtures.grant({
      userId: ownerId,
      walletId,
      grantedBy: ownerId,
    })

    const [stored] = await write(held, caller(ownerId), ownerId, [
      {
        id: grant.id,
        walletId: elsewhere,
        userId: victimId,
        grantedBy: victimId,
        encDomainKey: 'AQ==',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({
      walletId,
      userId: ownerId,
      grantedBy: ownerId,
      // the rewrapped key is the one change a rotation makes here
      encDomainKey: 'AQ==',
    })
  })
})

describe('the grants you issued', () => {
  const issued = getSyncTable(issuedWalletGrantsSync.name)

  it('cannot be handed out on a wallet the caller may only read', async () => {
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

  it('name the caller as the grantor, whoever the client named', async () => {
    const { ownerId, walletId } = await shared('write')
    const strangerId = await fixtures.user()
    const someoneElse = await fixtures.user()

    const [stored] = await write(issued, caller(ownerId), ownerId, [
      {
        id: crypto.randomUUID(),
        walletId,
        userId: strangerId,
        grantedBy: someoneElse,
        accessLevel: 'read',
        grantedAt: LATER,
        cipher: 'AA==',
        encDomainKey: 'AA==',
        cipherSuite: 'suite',
        signature: 'AA==',
        opTime: LATER,
        deleted: false,
      },
    ])

    expect(stored).toMatchObject({ grantedBy: ownerId, userId: strangerId })
  })

  it('are dropped by an owner who already left the wallet and holds no write access left', async () => {
    const { ownerId, walletId, held: grant } = await shared('write')
    // leaving drops the owner's own grant first, so by now they can no longer write to the wallet
    await fixtures.grant({
      userId: await fixtures.user(),
      walletId: await fixtures.wallet(),
      grantedBy: ownerId,
    })

    const [stored] = await write(issued, caller(ownerId), ownerId, [
      { id: grant.id, deleted: true, opTime: LATER, walletId },
    ])

    expect(stored).toMatchObject({ id: grant.id, deleted: true })
  })
})

describe('the wallet row', () => {
  const wallet = getSyncTable(walletsSync.name)

  it('is deleted by its owner even while another session is rotating it', async () => {
    const ownerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    await fixtures.lock(walletId, OTHER_SESSION)

    const [stored] = await write(wallet, caller(ownerId), ownerId, [
      { id: walletId, deleted: true, opTime: LATER },
    ])

    expect(stored).toMatchObject({ id: walletId, deleted: true })
  })

  it('cannot be renamed by a holder who may only read it', async () => {
    const { holderId, walletId } = await shared('read')

    await expect(
      write(wallet, caller(holderId), holderId, [
        { id: walletId, payload: 'AQ==', opTime: LATER, deleted: false },
      ]),
    ).rejects.toThrow(ProtectionError)
  })
})

describe('a record', () => {
  const record = getSyncTable(recordsSync.name)

  it('cannot be created in an account of another wallet', async () => {
    const { ownerId, walletId } = await shared('write')
    const elsewhere = await fixtures.wallet()
    const foreign = await fixtures.account(elsewhere)

    await expect(
      write(record, caller(ownerId), walletId, [
        {
          id: crypto.randomUUID(),
          accountId: foreign.id,
          categoryId: (await fixtures.category(walletId)).id,
          debtId: null,
          plannedId: null,
          payload: 'AA==',
          cipherSuite: 'suite',
          opTime: LATER,
          deleted: false,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('keeps the category it was stored with when an edit points at another wallet\u2019s one', async () => {
    const { ownerId, walletId } = await shared('write')
    const account = await fixtures.account(walletId)
    const category = await fixtures.category(walletId)
    const foreign = await fixtures.category(await fixtures.wallet())
    const stored = await fixtures.record(account.id, category.id)

    const [merged] = await write(record, caller(ownerId), walletId, [
      { id: stored.id, categoryId: foreign.id, opTime: LATER },
    ])

    expect(merged).toMatchObject({ categoryId: category.id })
  })
})
