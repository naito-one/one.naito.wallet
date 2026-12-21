import { eq, inArray } from 'drizzle-orm'
import { DateTime } from 'luxon'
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
import { paymentsOn } from '../deposits/providers'
import { openBeta, users } from '../db/schema'
import { MAX_EXTRA_DAYS } from '../lib/paidUntil'
import { SALT_LENGTH } from '../lib/shared'
import { createInvite } from '../invites/invites.service'
import { createUser } from './users.service'

// runs the open beta seats against Postgres
// each test commits, and deletes the accounts it made and the seat count

vi.mock('../deposits/payrexx', async (importOriginal) => ({
  PAGE_VALIDITY: (await importOriginal<typeof import('../deposits/payrexx')>())
    .PAGE_VALIDITY,
  payrexxConfigured: vi.fn(() => true),
  deleteToken: vi.fn(),
}))

const usernames: string[] = []
const SEATS = 2

beforeEach(() => {
  vi.stubEnv('OPEN_REGISTRATION', 'true')
  vi.stubEnv('OPEN_BETA', 'true')
  vi.stubEnv('OPEN_BETA_END_DATE', DateTime.utc().plus({ months: 1 }).toISO()!)
  vi.stubEnv('OPEN_BETA_SEATS', String(SEATS))
  vi.stubEnv('OPEN_BETA_FREE_MONTHS', '3')
})

afterEach(async () => {
  vi.unstubAllEnvs()
  await db.delete(users).where(inArray(users.username, usernames))
  await db.delete(openBeta)
  usernames.length = 0
})

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

function newUser(name = `user-${crypto.randomUUID()}`) {
  usernames.push(name)
  return {
    username: name,
    salt: Buffer.alloc(SALT_LENGTH, 1).toString('base64'),
    authKey: 'auth-key',
    encryptionPublicKey: 'AQ==',
    signingPublicKey: 'AQ==',
    encryptionPublicKeySignature: 'AQ==',
    cipherSuite: 'suite',
  }
}

async function signUp(name?: string, invite?: string) {
  const created = await createUser(newUser(name), invite)
  if (typeof created === 'string') {
    throw new Error(`signup refused: ${created}`)
  }
  const [account] = await db
    .select({ paidUntil: users.paidUntil, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, created.userId))
  return { freeMonths: created.freeMonths, ...account! }
}

describe('open beta seats', () => {
  it('give the first accounts free months', async () => {
    const seatHolder = await signUp()

    const threeMonths = DateTime.utc().plus({ months: 3 })
    expect(seatHolder.freeMonths).toBe(3)
    expect(seatHolder.paidUntil!.getTime()).toBeGreaterThanOrEqual(
      threeMonths.startOf('day').toMillis(),
    )
    expect(seatHolder.paidUntil!.getTime()).toBeLessThanOrEqual(
      threeMonths.plus({ days: MAX_EXTRA_DAYS + 1 }).toMillis(),
    )
    // as a payment does, so nothing keeps when the account signed up
    expect(seatHolder.createdAt).toBeNull()
  })

  it('once all taken, refuse signups until the open beta ends', async () => {
    await signUp()
    await signUp()

    expect(await createUser(newUser())).toBe('openBetaFull')
    vi.stubEnv('OPEN_BETA_END_DATE', DateTime.utc().minus({ days: 1 }).toISO()!)
    expect((await signUp()).freeMonths).toBeNull()
  })

  it('once all taken, still let an invite sign up, without free months', async () => {
    await signUp()
    await signUp()
    const invite = await createInvite(null)
    if (invite === 'usernameTaken') {
      throw new Error('the invite was refused')
    }

    expect(await signUp(undefined, invite.token)).toEqual({
      freeMonths: null,
      paidUntil: null,
      createdAt: expect.any(Date),
    })
  })

  it('are not taken by a signup that fails on a taken username', async () => {
    const name = `user-${crypto.randomUUID()}`
    await signUp(name)

    expect(await createUser(newUser(name))).toBe('usernameTaken')
    expect((await signUp()).freeMonths).toBe(3)
    expect(await createUser(newUser())).toBe('openBetaFull')
  })

  it('never go to more accounts than there are seats, even when they sign up at once', async () => {
    const created = await Promise.all(
      Array.from({ length: SEATS + 2 }, () => createUser(newUser())),
    )

    const seatHolders = created.filter(
      (result) => typeof result !== 'string' && result.freeMonths !== null,
    )
    expect(seatHolders).toHaveLength(SEATS)
    expect(created.filter((result) => result === 'openBetaFull')).toHaveLength(
      2,
    )
  })

  it('are no longer given once the open beta ended', async () => {
    vi.stubEnv('OPEN_BETA_END_DATE', DateTime.utc().minus({ days: 1 }).toISO()!)

    expect((await signUp()).freeMonths).toBeNull()
  })

  it('are not given outside the open beta', async () => {
    vi.stubEnv('OPEN_BETA', '')

    expect((await signUp()).freeMonths).toBeNull()
  })

  it('are not taken on a server without a payment provider, since nobody pays there', async () => {
    vi.mocked(paymentsOn).mockReturnValue(false)
    expect((await signUp()).freeMonths).toBeNull()
    vi.mocked(paymentsOn).mockReturnValue(true)

    expect((await signUp()).freeMonths).toBe(3)
    expect((await signUp()).freeMonths).toBe(3)
  })
})
