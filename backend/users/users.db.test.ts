import { eq, inArray, sql, TransactionRollbackError } from 'drizzle-orm'
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { db, subscriber } from '../db/database'
import { deleteToken, postFinanceConfigured } from '../deposits/postfinance'
import {
  deposits,
  postFinanceTokenDeletions,
  sessions,
  users,
  walletGrants,
  wallets,
} from '../db/schema'
import { sHASH } from '../lib/crypto'
import { GRACE_PERIOD, SALT_LENGTH } from '../lib/shared'
import {
  BEFORE,
  caller,
  createFixtures,
  LATER,
  type Fixtures,
} from '../sync/tables/fixtures'
import { InvalidRowError, Row } from '../sync/types'
import {
  AccountKeys,
  countPaidUsers,
  createUser,
  deleteAccount,
  replaceKeys,
  StaleRowError,
} from './users.service'
import { DateTime } from 'luxon'

// runs the accounts against Postgres
// each test commits and deletes what it wrote

vi.mock('../deposits/postfinance', () => ({
  postFinanceConfigured: vi.fn(),
  deleteToken: vi.fn(),
}))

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

const AUTH_KEY = 'current-auth-key'

function newKeys(authKey: string): AccountKeys {
  return {
    salt: Buffer.alloc(SALT_LENGTH, 1).toString('base64'),
    authKey,
    encryptionPublicKey: 'AQ==',
    signingPublicKey: 'AQ==',
    encryptionPublicKeySignature: 'AQ==',
    cipherSuite: 'suite',
  }
}

/**
 * Create a user with a wallet shared with a peer, two known-users entries, and two import templates of which one is deleted
 */
async function account() {
  const userId = await fixtures.user()
  await db
    .update(users)
    .set({ authKeyHash: await sHASH(AUTH_KEY) })
    .where(eq(users.id, userId))
  const peerId = await fixtures.user()
  const walletId = await fixtures.wallet()
  const own = await fixtures.grant({ userId, walletId, grantedBy: userId })
  const shared = await fixtures.grant({
    userId: peerId,
    walletId,
    grantedBy: userId,
  })
  // a password change doesn't need to send a deleted grant
  await fixtures.grant({
    userId: await fixtures.user(),
    walletId,
    grantedBy: userId,
    deleted: true,
  })
  const known = await fixtures.knownUser(userId)
  const replaced = await fixtures.knownUser(userId)
  const template = await fixtures.importTemplate(userId)
  const gone = await fixtures.importTemplate(userId, true)
  return {
    userId,
    rows: {
      grants: [own, shared],
      knownUsers: [known, replaced],
      importTemplates: [template, gone],
    },
  }
}

type UserRows = Awaited<ReturnType<typeof account>>['rows']

/**
 * The rows as the client sends them: grants signed again, the rest sealed again, all dated `opTime`
 */
function rekeyed(rows: UserRows, opTime = LATER) {
  const resealed = (rows: Row[]) =>
    rows.map((row) => ({ ...row, payload: 'AQ==', opTime }))
  return {
    grants: rows.grants.map((row) => ({ ...row, signature: 'AQ==', opTime })),
    knownUsers: resealed(rows.knownUsers),
    importTemplates: resealed(rows.importTemplates),
  }
}

describe('replaceKeys', () => {
  it('refuses a request that leaves out a grant the user issued', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)

    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        rekeyed({ ...rows, grants: rows.grants.slice(0, 1) }),
      ),
    ).rejects.toThrow(InvalidRowError)
  })

  it('refuses a request that leaves out a known-users entry', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)

    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        rekeyed({ ...rows, knownUsers: rows.knownUsers.slice(0, 1) }),
      ),
    ).rejects.toThrow(InvalidRowError)
  })

  it('refuses a request that leaves out an import template, even a deleted one', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)

    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        rekeyed({
          ...rows,
          importTemplates: rows.importTemplates.slice(0, 1),
        }),
      ),
    ).rejects.toThrow(InvalidRowError)
  })

  it("ends every session of the user except the caller's", async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    await fixtures.session(userId)

    expect(
      await replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        rekeyed(rows),
      ),
    ).toBe('replaced')

    const left = await db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.userId, userId))
    expect(left.map((s) => s.id)).toEqual([sessionId])
  })

  it('changes nothing when it fails after replacing the keys', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    const otherId = await fixtures.session(userId)
    const hash = () =>
      db
        .select({ authKeyHash: users.authKeyHash })
        .from(users)
        .where(eq(users.id, userId))
    const before = await hash()

    // the known-users entries are older than the stored ones. The change fails after writing the keys and grants
    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        {
          ...rekeyed(rows),
          knownUsers: rekeyed(rows, new Date(BEFORE.valueOf() - 1)).knownUsers,
        },
      ),
    ).rejects.toThrow(StaleRowError)

    expect(await hash()).toEqual(before)
    const left = await db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.userId, userId))
    expect(left.map((s) => s.id).sort()).toEqual([sessionId, otherId].sort())
  })

  it('accepts only one of two concurrent changes from the same password', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    const change = (next: string, opTime: Date) =>
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys(next),
        rekeyed(rows, opTime),
      )

    const results = await Promise.all([
      change('first-auth-key', LATER),
      change('second-auth-key', new Date(LATER.valueOf() + 1)),
    ])

    expect(results.filter((result) => result === 'replaced')).toHaveLength(1)
  })
  it('refuses an account in its grace period, since the change starts a rotation of every wallet it owns', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    await db
      .update(users)
      .set({
        lifetime: false,
        paidUntil: DateTime.utc().minus({ minutes: 1 }).toJSDate(),
      })
      .where(eq(users.id, userId))

    expect(
      await replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        rekeyed(rows),
      ),
    ).toBe('payment_required')
  })
})

describe('deleteAccount', () => {
  /**
   * Give `userId` a recurring card deposit, and return its token id
   */
  async function recurringDeposit(userId: string): Promise<number> {
    const tokenId = Math.floor(Math.random() * 1e12)
    await db.insert(deposits).values({
      userId,
      transactionId: crypto.randomUUID(),
      recurringInterval: 3,
      tokenId,
      nextChargeOn: '2099-01-01',
    })
    return tokenId
  }

  async function queued(tokenIds: number[]) {
    const rows = await db
      .select({ tokenId: postFinanceTokenDeletions.tokenId })
      .from(postFinanceTokenDeletions)
      .where(inArray(postFinanceTokenDeletions.tokenId, tokenIds))
    return rows.map((row) => row.tokenId)
  }

  it('deletes the wallets the user owns for everyone, and only their own access to wallets others shared with them', async () => {
    const userId = await fixtures.user()
    const peerId = await fixtures.user()
    const owned = await fixtures.wallet()
    await fixtures.grant({ userId, walletId: owned, grantedBy: userId })
    await fixtures.grant({ userId: peerId, walletId: owned, grantedBy: userId })
    const theirs = await fixtures.wallet()
    await fixtures.grant({
      userId: peerId,
      walletId: theirs,
      grantedBy: peerId,
    })
    await fixtures.grant({ userId, walletId: theirs, grantedBy: peerId })

    expect(await deleteAccount(userId)).toBe(true)

    const left = await db
      .select({ id: wallets.id })
      .from(wallets)
      .where(inArray(wallets.id, [owned, theirs]))
    expect(left.map((row) => row.id)).toEqual([theirs])
    const grants = await db
      .select({ userId: walletGrants.userId })
      .from(walletGrants)
      .where(eq(walletGrants.walletId, theirs))
    expect(grants.map((row) => row.userId)).toEqual([peerId])
    expect(await db.select().from(users).where(eq(users.id, userId))).toEqual(
      [],
    )
  })

  it('deletes the PostFinance token of a recurring payment', async () => {
    const userId = await fixtures.user()
    const tokenId = await recurringDeposit(userId)

    expect(await deleteAccount(userId)).toBe(true)

    expect(deleteToken).toHaveBeenCalledWith(tokenId)
    expect(await queued([tokenId])).toEqual([])
  })

  it('deletes the account even when PostFinance fails, and keeps the token queued for the next try', async () => {
    const userId = await fixtures.user()
    const tokenId = await recurringDeposit(userId)
    vi.mocked(deleteToken).mockRejectedValueOnce(
      new Error('PostFinance is down'),
    )

    try {
      expect(await deleteAccount(userId)).toBe(false)

      expect(await db.select().from(users).where(eq(users.id, userId))).toEqual(
        [],
      )
      expect(await queued([tokenId])).toEqual([tokenId])
    } finally {
      await db
        .delete(postFinanceTokenDeletions)
        .where(eq(postFinanceTokenDeletions.tokenId, tokenId))
    }
  })
})

describe('countPaidUsers', () => {
  it('counts lifetime accounts and accounts paid beyond now, but not unpaid, expired or grace-period ones', async () => {
    let added: number | undefined
    try {
      await db.transaction(async (tx) => {
        // other suites create users at the same time. the lock keeps them out between the two counts
        await tx.execute(sql`LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE`)
        const before = await countPaidUsers(tx)
        const rows = createFixtures(tx)
        const now = DateTime.utc()
        await rows.user({ lifetime: true })
        await rows.user({ paidUntil: now.plus({ minutes: 1 }).toJSDate() })
        await rows.user({})
        await rows.user({ paidUntil: now.minus({ minutes: 1 }).toJSDate() })
        await rows.user({
          paidUntil: now.minus(GRACE_PERIOD).minus({ seconds: 1 }).toJSDate(),
        })
        added = (await countPaidUsers(tx)) - before
        tx.rollback()
      })
    } catch (err) {
      if (!(err instanceof TransactionRollbackError)) {
        throw err
      }
    }

    expect(added).toBe(2)
  })
})

describe('createUser', () => {
  it.each([
    [
      'gives every account lifetime while no payment provider is configured',
      false,
      true,
    ],
    ['makes an account pay once a payment provider is configured', true, false],
  ])('%s', async (_, configured, lifetime) => {
    vi.mocked(postFinanceConfigured).mockReturnValue(configured)

    const userId = await createUser({
      ...newKeys(AUTH_KEY),
      username: `user-${crypto.randomUUID()}`,
    })

    try {
      const [created] = await db
        .select({ lifetime: users.lifetime })
        .from(users)
        .where(eq(users.id, userId!))
      expect(created).toEqual({ lifetime })
    } finally {
      await db.delete(users).where(eq(users.id, userId!))
    }
  })
})
