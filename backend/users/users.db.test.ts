import { eq } from 'drizzle-orm'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, subscriber } from '../db/database'
import { sessions, users } from '../db/schema'
import { sHASH } from '../lib/crypto'
import { SALT_LENGTH } from '../lib/shared'
import {
  BEFORE,
  caller,
  createFixtures,
  LATER,
  type Fixtures,
} from '../sync/tables/fixtures'
import { InvalidRowError, Row } from '../sync/types'
import { AccountKeys, replaceKeys, StaleRowError } from './users.service'

/**
 * Runs the password change against Postgres, since what it must refuse and what it must do atomically are both decided by queries
 *
 * Each test commits and deletes what it wrote
 */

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
 * A user with a wallet they shared with a peer, and two known-users entries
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
  // a deleted grant, which a password change doesn't need to send
  await fixtures.grant({
    userId: await fixtures.user(),
    walletId,
    grantedBy: userId,
    deleted: true,
  })
  const known = await fixtures.knownUser(userId)
  const replaced = await fixtures.knownUser(userId)
  return { userId, grants: [own, shared], knownUsers: [known, replaced] }
}

/**
 * Grants as the client sends them signed again, dated `opTime`
 */
const resigned = (rows: Row[], opTime = LATER) =>
  rows.map((row) => ({ ...row, signature: 'AQ==', opTime }))

/**
 * Known-users entries as the client sends them sealed again, dated `opTime`
 */
const resealed = (rows: Row[], opTime = LATER) =>
  rows.map((row) => ({ ...row, payload: 'AQ==', opTime }))

describe('replaceKeys', () => {
  it('refuses a request that leaves out a grant the user issued', async () => {
    const { userId, grants, knownUsers } = await account()
    const sessionId = await fixtures.session(userId)

    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        resigned(grants.slice(0, 1)),
        resealed(knownUsers),
      ),
    ).rejects.toThrow(InvalidRowError)
  })

  it('refuses a request that leaves out a known-users entry', async () => {
    const { userId, grants, knownUsers } = await account()
    const sessionId = await fixtures.session(userId)

    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        resigned(grants),
        resealed(knownUsers.slice(0, 1)),
      ),
    ).rejects.toThrow(InvalidRowError)
  })

  it("ends every session of the user except the caller's", async () => {
    const { userId, grants, knownUsers } = await account()
    const sessionId = await fixtures.session(userId)
    await fixtures.session(userId)

    expect(
      await replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        resigned(grants),
        resealed(knownUsers),
      ),
    ).toBe(true)

    const left = await db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.userId, userId))
    expect(left.map((s) => s.id)).toEqual([sessionId])
  })

  it('changes nothing when it fails after replacing the keys', async () => {
    const { userId, grants, knownUsers } = await account()
    const sessionId = await fixtures.session(userId)
    const otherId = await fixtures.session(userId)
    const hash = () =>
      db
        .select({ authKeyHash: users.authKeyHash })
        .from(users)
        .where(eq(users.id, userId))
    const before = await hash()

    // the known-users entries are older than the stored ones, which fails the change after the keys and grants were written
    await expect(
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys('next-auth-key'),
        resigned(grants),
        resealed(knownUsers, new Date(BEFORE.valueOf() - 1)),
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
    const { userId, grants, knownUsers } = await account()
    const sessionId = await fixtures.session(userId)
    const change = (next: string, opTime: Date) =>
      replaceKeys(
        caller(userId, sessionId),
        AUTH_KEY,
        newKeys(next),
        resigned(grants, opTime),
        resealed(knownUsers, opTime),
      )

    const results = await Promise.all([
      change('first-auth-key', LATER),
      change('second-auth-key', new Date(LATER.valueOf() + 1)),
    ])

    expect(results.filter(Boolean)).toHaveLength(1)
  })
})
