import { eq, inArray } from 'drizzle-orm'
import { randomBytes } from 'node:crypto'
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
import { deleteToken } from '../deposits/payrexx'
import {
  deposits,
  domainStorage,
  payrexxTokenDeletions,
  sessions,
  storeSubscriptions,
  users,
  walletGrants,
  wallets,
} from '../db/schema'
import { findApiKey } from '../apiKeys/apiKeys.service'
import { PRG, sHASH } from '../lib/crypto'
import { GRACE_PERIOD, SALT_LENGTH } from '../lib/shared'
import { checkCaller, checkWriter } from '../sessions/sessions.service'
import { acceptWrites } from '../sync/engine'
import { storageUsage } from '../sync/storage'
import { createDrizzleSyncStore } from '../sync/store'
import { userDomain } from '../sync/tables/domains'
import { knownUsersSync } from '../sync/tables/knownUsers'
import {
  BEFORE,
  caller,
  createFixtures,
  LATER,
  untilBlocked,
  type Fixtures,
} from '../sync/tables/fixtures'
import {
  AccountInactiveError,
  AccountSuspendedError,
  InvalidRowError,
  Row,
  SessionEndedError,
  StorageFullError,
} from '../sync/types'
import {
  AccountKeys,
  claimProof,
  createUser,
  deleteAccount,
  endPaidTime,
  openReadWindow,
  replaceKeys,
  StaleRowError,
  takeProof,
  watchPayment,
} from './users.service'
import type { Payment } from './payments'
import { DateTime } from 'luxon'

// runs the accounts against Postgres
// each test commits and deletes what it wrote

vi.mock('../deposits/payrexx', async (importOriginal) => ({
  PAGE_VALIDITY: (await importOriginal<typeof import('../deposits/payrexx')>())
    .PAGE_VALIDITY,
  payrexxConfigured: vi.fn(),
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
 * Create a user with a wallet shared with a peer, two known-users entries, two import templates of which one is deleted, two seen tips of which one is deleted, and an API key reaching the wallet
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
  const tip = await fixtures.seenTip(userId)
  const shownAgain = await fixtures.seenTip(userId, true)
  const apiKeyToken = PRG(32).toString('base64')
  await fixtures.apiKey(userId, [{ walletId }], apiKeyToken)
  return {
    userId,
    apiKeyToken,
    rows: {
      grants: [own, shared],
      knownUsers: [known, replaced],
      importTemplates: [template, gone],
      seenTips: [tip, shownAgain],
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
    seenTips: resealed(rows.seenTips),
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

  it('refuses a request that leaves out a seen tip, even a deleted one', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)

    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        rekeyed({ ...rows, seenTips: rows.seenTips.slice(0, 1) }),
      ),
    ).rejects.toThrow(InvalidRowError)
  })

  it('deletes every API key of the user', async () => {
    const { userId, apiKeyToken, rows } = await account()
    const sessionId = await fixtures.session(userId)

    await replaceKeys(
      caller(userId, sessionId),
      AUTH_KEY,
      newKeys('next-auth-key'),
      rekeyed(rows),
    )

    expect(await findApiKey(apiKeyToken)).toBeUndefined()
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

  it("refuses a change that grows the user's rows past their storage limit", async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    await db
      .update(users)
      .set({ storageLimitMb: 0 })
      .where(eq(users.id, userId))
    const resealed = rekeyed(rows)

    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        {
          ...resealed,
          knownUsers: resealed.knownUsers.map((row) => ({
            ...row,
            payload: Buffer.alloc(1000, 1).toString('base64'),
          })),
        },
      ),
    ).rejects.toBeInstanceOf(StorageFullError)
  })

  it('accepts a change from a user over their storage limit when the rows keep their size', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    await db
      .update(users)
      .set({ storageLimitMb: 0 })
      .where(eq(users.id, userId))

    expect(
      await replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        rekeyed(rows),
      ),
    ).toBe('replaced')
  })

  it('ends a session that uploads at the same time, rather than deadlocking with it', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    const otherId = await fixtures.session(userId)
    let changing: Promise<unknown> | undefined
    let uploading: Promise<unknown> | undefined

    // we hold the user's storage counter, so the password change stops at its first write
    await db.transaction(async (holder) => {
      await holder
        .insert(domainStorage)
        .values({ domainId: userId })
        .onConflictDoNothing()
      const resealed = rekeyed(rows)
      changing = replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        {
          ...resealed,
          // a row that grows makes the change write the counter
          knownUsers: resealed.knownUsers.map((row) => ({
            ...row,
            payload: 'AQIDBA==',
          })),
        },
      )
      await untilBlocked(holder)
      uploading = db.transaction((tx) =>
        acceptWrites(
          userDomain,
          caller(userId, otherId),
          userId,
          [
            {
              table: knownUsersSync.name,
              rows: [{ ...rows.knownUsers[0]!, id: crypto.randomUUID() }],
            },
          ],
          createDrizzleSyncStore(tx),
          {
            checkWriter: (executor) =>
              checkWriter({ sessionId: otherId }, executor),
            storageUsage,
          },
        ),
      )
      await untilBlocked(holder, 2)
    })

    expect(await changing).toBe('replaced')
    await expect(uploading).rejects.toBeInstanceOf(SessionEndedError)
  })

  it('refuses an account in its grace period, since the change starts a rotation of every wallet it owns', async () => {
    const { userId, rows } = await account()
    const sessionId = await fixtures.session(userId)
    await db
      .update(users)
      .set({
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
    .select({ tokenId: payrexxTokenDeletions.tokenId })
    .from(payrexxTokenDeletions)
    .where(inArray(payrexxTokenDeletions.tokenId, tokenIds))
  return rows.map((row) => row.tokenId)
}

/**
 * A `paidUntil` whose grace period ended `days` days ago
 */
function expired(days = 1): Date {
  return DateTime.utc().minus(GRACE_PERIOD).minus({ days }).toJSDate()
}

/**
 * A fresh proof code, as support gives it out
 */
function proofCode(): string {
  return randomBytes(10).toString('hex').toUpperCase()
}

describe('support proofs', () => {
  it('links a code to the account that entered it, however it was typed, until support takes it', async () => {
    const paidUntil = DateTime.utc().plus({ days: 3 }).toJSDate()
    const userId = await fixtures.user({ paidUntil, username: 'proven-user' })
    const code = proofCode()
    const typed = ` ${code.slice(0, 4)}-${code.slice(4).toLowerCase()} `

    expect(await claimProof(userId, typed)).toBe('claimed')

    expect(await takeProof(code)).toEqual({
      username: 'proven-user',
      paidUntil,
      readableUntil: null,
      storageLimitMb: null,
    })
    expect(await takeProof(code)).toBeUndefined()
  })

  it('accepts a code again from the account that entered it, and refuses it from any other', async () => {
    const userId = await fixtures.user()
    const code = proofCode()
    await claimProof(userId, code)

    expect(await claimProof(userId, code)).toBe('claimed')
    expect(await claimProof(await fixtures.user(), code)).toBe('taken')
  })

  it('refuses a code of another length than support gives out', async () => {
    const userId = await fixtures.user()

    expect(await claimProof(userId, proofCode().slice(1))).toBe('malformed')
  })
})

describe('openReadWindow', () => {
  it('lets an expired account read, but not upload, for two weeks', async () => {
    const username = crypto.randomUUID()
    const sessionId = await fixtures.session(
      await fixtures.user({ paidUntil: expired(), username }),
    )

    const until = await openReadWindow(username)

    expect(until!.getTime()).toBeGreaterThan(
      DateTime.utc().plus({ days: 13 }).toMillis(),
    )
    await expect(checkCaller({ sessionId })).resolves.toBeUndefined()
    await expect(checkWriter({ sessionId })).rejects.toThrow(
      AccountInactiveError,
    )
  })
})

describe('endPaidTime', () => {
  it('suspends a paid account at once, closing its read window', async () => {
    const paid = crypto.randomUUID()
    const paidSession = await fixtures.session(
      await fixtures.user({
        username: paid,
        paidUntil: DateTime.utc().plus({ years: 1 }).toJSDate(),
        readableUntil: DateTime.utc().plus({ days: 3 }).toJSDate(),
      }),
    )

    expect(await endPaidTime(paid)).toBe(true)

    await expect(checkCaller({ sessionId: paidSession })).rejects.toThrow(
      AccountSuspendedError,
    )
  })

  it('keeps the paid time of an account that already expired, so its deletion date stays', async () => {
    const username = crypto.randomUUID()
    const paidUntil = expired(200)
    const userId = await fixtures.user({ username, paidUntil })

    await endPaidTime(username)

    const [user] = await db
      .select({ paidUntil: users.paidUntil })
      .from(users)
      .where(eq(users.id, userId))
    expect(user!.paidUntil).toEqual(paidUntil)
  })

  it('cancels the recurring payments of the account and deletes their Payrexx tokens', async () => {
    const username = crypto.randomUUID()
    const userId = await fixtures.user({ username, paidUntil: new Date() })
    const tokenId = await recurringDeposit(userId)

    await endPaidTime(username)

    expect(deleteToken).toHaveBeenCalledWith(tokenId)
    expect(await queued([tokenId])).toEqual([])
    expect(
      await db.select().from(deposits).where(eq(deposits.userId, userId)),
    ).toEqual([])
  })
})

describe('deleteAccount', () => {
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

    expect((await deleteAccount(userId)).tokensDeleted).toBe(true)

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

  it('deletes the Payrexx token of a recurring payment', async () => {
    const userId = await fixtures.user()
    const tokenId = await recurringDeposit(userId)

    expect((await deleteAccount(userId)).tokensDeleted).toBe(true)

    expect(deleteToken).toHaveBeenCalledWith(tokenId)
    expect(await queued([tokenId])).toEqual([])
  })

  it('deletes the account even when Payrexx fails, and keeps the token queued for the next try', async () => {
    const userId = await fixtures.user()
    const tokenId = await recurringDeposit(userId)
    vi.mocked(deleteToken).mockRejectedValueOnce(new Error('Payrexx is down'))

    try {
      expect((await deleteAccount(userId)).tokensDeleted).toBe(false)

      expect(await db.select().from(users).where(eq(users.id, userId))).toEqual(
        [],
      )
      expect(await queued([tokenId])).toEqual([tokenId])
    } finally {
      await db
        .delete(payrexxTokenDeletions)
        .where(eq(payrexxTokenDeletions.tokenId, tokenId))
    }
  })
})

describe('watchPayment', () => {
  /**
   * Watch the payment of `userId` through `sessionId`. `next` waits for the next payment sent, `leave` stops like a client disconnecting
   */
  function watch(userId: string, sessionId: string) {
    const sent: Payment[] = []
    let arrived = () => {}
    let leave = () => {}
    const left = new Promise<void>((resolve) => (leave = resolve))
    const done = watchPayment(
      userId,
      sessionId,
      async (payment) => {
        sent.push(payment)
        arrived()
      },
      left,
    )
    return {
      sent,
      leave,
      done,
      async next(): Promise<Payment> {
        while (sent.length === 0) {
          await new Promise<void>((resolve) => (arrived = resolve))
        }
        return sent.shift()!
      },
    }
  }

  it('sends the payment at once, then again when the paid time changes', async () => {
    const username = crypto.randomUUID()
    const userId = await fixtures.user({ paidUntil: expired(), username })
    const watching = watch(userId, await fixtures.session(userId))

    expect((await watching.next()).readableUntil).toBeNull()
    await openReadWindow(username)
    expect((await watching.next()).readableUntil).not.toBeNull()

    watching.leave()
    await watching.done
  })

  it('sends the payment again when a store subscription is claimed', async () => {
    const userId = await fixtures.user({ paidUntil: expired() })
    const watching = watch(userId, await fixtures.session(userId))
    expect((await watching.next()).store).toBeNull()

    const id = crypto.randomUUID()
    try {
      await db.insert(storeSubscriptions).values({
        id,
        store: 'google',
        userId,
        expiresAt: DateTime.utc().plus({ months: 1 }).toJSDate(),
      })
      expect((await watching.next()).store).toBe('google')
    } finally {
      watching.leave()
      await watching.done
      await db.delete(storeSubscriptions).where(eq(storeSubscriptions.id, id))
    }
  })

  it('sends the payment again when a deposit is created, with the last day the cleanup keeps it', async () => {
    const userId = await fixtures.user({ paidUntil: expired() })
    const watching = watch(userId, await fixtures.session(userId))
    expect((await watching.next()).depositsExpireOn).toBeNull()

    const transactionId = crypto.randomUUID()
    try {
      await db.insert(deposits).values({ userId, transactionId })
      expect((await watching.next()).depositsExpireOn).toBe(
        DateTime.utc().plus({ days: 90 }).toISODate(),
      )
    } finally {
      watching.leave()
      await watching.done
      await db.delete(deposits).where(eq(deposits.transactionId, transactionId))
    }
  })

  it('stops without sending once its session has ended', async () => {
    const username = crypto.randomUUID()
    const userId = await fixtures.user({ paidUntil: expired(), username })
    const sessionId = await fixtures.session(userId)
    const watching = watch(userId, sessionId)
    await watching.next()

    await db.delete(sessions).where(eq(sessions.id, sessionId))
    await openReadWindow(username)

    await watching.done
    expect(watching.sent).toEqual([])
  })
})
