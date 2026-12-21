import { inArray } from 'drizzle-orm'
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
import { signupInvites, users } from '../db/schema'
import { SALT_LENGTH } from '../lib/shared'
import { createUser } from '../users/users.service'
import { createInvite, type Invite } from './invites.service'

// runs the invites against Postgres
// each test commits, and deletes the accounts and invites it made

vi.mock('../deposits/payrexx', async (importOriginal) => ({
  PAGE_VALIDITY: (await importOriginal<typeof import('../deposits/payrexx')>())
    .PAGE_VALIDITY,
  payrexxConfigured: vi.fn(() => false),
  deleteToken: vi.fn(),
}))

const usernames: string[] = []

beforeEach(() => {
  vi.stubEnv('OPEN_REGISTRATION', '')
})

afterEach(async () => {
  vi.unstubAllEnvs()
  await db.delete(users).where(inArray(users.username, usernames))
  await db
    .delete(signupInvites)
    .where(inArray(signupInvites.username, usernames))
  usernames.length = 0
})

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

function username() {
  const name = `user-${crypto.randomUUID()}`
  usernames.push(name)
  return name
}

function newUser(name: string) {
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

async function invite(forced: string | null, now?: Date): Promise<Invite> {
  const created = await createInvite(forced, now)
  if (created === 'usernameTaken') {
    throw new Error('the username is taken')
  }
  return created
}

describe('signing up', () => {
  it('refuses an account without an invite while registration is closed', async () => {
    expect(await createUser(newUser(username()))).toBe('registrationClosed')
  })

  it('accepts an account without an invite while registration is open', async () => {
    vi.stubEnv('OPEN_REGISTRATION', 'true')

    expect(await createUser(newUser(username()))).toEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
  })

  it('accepts an account with an invite while registration is closed', async () => {
    const name = username()
    const { token } = await invite(name)

    expect(await createUser(newUser(name), token)).toEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
  })

  it('signs up only the username an invite forces', async () => {
    const forced = username()
    const { token } = await invite(forced)

    expect(await createUser(newUser(username()), token)).toBe('inviteInvalid')
    expect(await createUser(newUser(forced), token)).toEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
  })

  it('accepts any username with an invite that forces none', async () => {
    const { token } = await invite(null)

    expect(await createUser(newUser(username()), token)).toEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
  })

  it('signs up one account per invite, even when two signups use it at once', async () => {
    const { token } = await invite(null)

    const results = await Promise.all([
      createUser(newUser(username()), token),
      createUser(newUser(username()), token),
    ])

    expect(results).toContainEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
    expect(results).toContain('inviteInvalid')
  })

  it('refuses an expired invite', async () => {
    const name = username()
    const { token } = await invite(
      name,
      DateTime.utc().minus({ days: 15 }).toJSDate(),
    )

    expect(await createUser(newUser(name), token)).toBe('inviteInvalid')
  })

  it('refuses an unknown invite, even while registration is open', async () => {
    vi.stubEnv('OPEN_REGISTRATION', 'true')

    expect(await createUser(newUser(username()), 'unknown')).toBe(
      'inviteInvalid',
    )
  })

  it('keeps the invite when its username was taken another way', async () => {
    const name = username()
    const { token } = await invite(name)
    await db.insert(users).values({
      ...newUser(name),
      authKeyHash: 'hash',
    })

    expect(await createUser(newUser(name), token)).toBe('usernameTaken')
    await db.delete(users).where(inArray(users.username, [name]))
    expect(await createUser(newUser(name), token)).toEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
  })

  it('keeps an invite used with the username another invite forces', async () => {
    const forced = username()
    await invite(forced)
    const { token } = await invite(null)

    expect(await createUser(newUser(forced), token)).toBe('usernameTaken')
    expect(await createUser(newUser(username()), token)).toEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
  })

  it('keeps the username an invite forces for that invite', async () => {
    vi.stubEnv('OPEN_REGISTRATION', 'true')
    const name = username()
    await invite(name)

    expect(await createUser(newUser(name))).toBe('usernameTaken')
  })
})

describe('creating an invite', () => {
  it('refuses a username an account has', async () => {
    vi.stubEnv('OPEN_REGISTRATION', 'true')
    const name = username()
    await createUser(newUser(name))

    expect(await createInvite(name)).toBe('usernameTaken')
  })

  it('refuses a username another invite forces', async () => {
    const name = username()
    await invite(name)

    expect(await createInvite(name)).toBe('usernameTaken')
  })

  it('gives the username of an expired invite to a new one', async () => {
    const name = username()
    await invite(name, DateTime.utc().minus({ days: 15 }).toJSDate())

    const { token } = await invite(name)

    expect(await createUser(newUser(name), token)).toEqual({
      userId: expect.any(String),
      freeMonths: null,
    })
  })
})
