import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { subscriber } from '../db/database'
import { paymentsOn } from '../deposits/providers'
import { GRACE_PERIOD } from '../lib/shared'
import { createFixtures, type Fixtures } from '../sync/tables/fixtures'
import {
  AccountInactiveError,
  AccountSuspendedError,
  SessionEndedError,
} from '../sync/types'
import {
  checkCaller,
  checkWriter,
  deleteOtherSessions,
  deleteSession,
} from './sessions.service'
import { DateTime } from 'luxon'

// runs the session queries against Postgres
// each test commits and deletes what it wrote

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
 * A `paidUntil` whose grace period ended a second ago
 */
function afterGrace(): Date {
  return DateTime.utc().minus(GRACE_PERIOD).minus({ seconds: 1 }).toJSDate()
}

describe('checkCaller', () => {
  it("passes a session that exists and hasn't expired", async () => {
    const sessionId = await fixtures.session(await fixtures.user())

    await expect(checkCaller({ sessionId })).resolves.toBeUndefined()
  })

  it('refuses a session that has expired', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user(),
      DateTime.utc().minus({ seconds: 1 }).toJSDate(),
    )

    await expect(checkCaller({ sessionId })).rejects.toThrow(SessionEndedError)
  })

  it('refuses a session that logging out deleted', async () => {
    const sessionId = await fixtures.session(await fixtures.user())
    await deleteSession(sessionId)

    await expect(checkCaller({ sessionId })).rejects.toThrow(SessionEndedError)
  })

  it('refuses an account that never paid, since reading needs time paid', async () => {
    const sessionId = await fixtures.session(await fixtures.user({}))

    await expect(checkCaller({ sessionId })).rejects.toThrow(
      AccountSuspendedError,
    )
  })

  it('refuses an account whose grace period ended', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user({ paidUntil: afterGrace() }),
    )

    await expect(checkCaller({ sessionId })).rejects.toThrow(
      AccountSuspendedError,
    )
  })

  it('passes an account whose grace period ended while support lets it read', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user({
        paidUntil: afterGrace(),
        readableUntil: DateTime.utc().plus({ days: 1 }).toJSDate(),
      }),
    )

    await expect(checkCaller({ sessionId })).resolves.toBeUndefined()
  })

  it('refuses an account whose read window ended', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user({
        paidUntil: afterGrace(),
        readableUntil: DateTime.utc().minus({ seconds: 1 }).toJSDate(),
      }),
    )

    await expect(checkCaller({ sessionId })).rejects.toThrow(
      AccountSuspendedError,
    )
  })
})

describe('checkWriter', () => {
  it('refuses a session that has expired', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user(),
      DateTime.utc().minus({ seconds: 1 }).toJSDate(),
    )

    await expect(checkWriter({ sessionId })).rejects.toThrow(SessionEndedError)
  })

  it('refuses an account that never paid as suspended', async () => {
    const sessionId = await fixtures.session(await fixtures.user({}))

    await expect(checkWriter({ sessionId })).rejects.toThrow(
      AccountSuspendedError,
    )
  })

  it('passes an account that never paid on a server without a payment provider', async () => {
    const sessionId = await fixtures.session(await fixtures.user({}))
    vi.mocked(paymentsOn).mockReturnValue(false)

    await expect(checkWriter({ sessionId })).resolves.toBeUndefined()
  })

  it('refuses an account whose grace period ended as suspended, even while its session holds a rotation lock', async () => {
    const userId = await fixtures.user({ paidUntil: afterGrace() })
    const sessionId = await fixtures.session(userId)
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId, walletId, grantedBy: userId })
    await fixtures.lockRow(walletId, sessionId)

    await expect(checkWriter({ sessionId })).rejects.toThrow(
      AccountSuspendedError,
    )
  })

  it('refuses uploads, but not as suspended, while support lets an expired account read', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user({
        paidUntil: afterGrace(),
        readableUntil: DateTime.utc().plus({ days: 1 }).toJSDate(),
      }),
    )

    const refusal = await checkWriter({ sessionId }).catch(
      (err: unknown) => err,
    )
    expect(refusal).toBeInstanceOf(AccountInactiveError)
    expect(refusal).not.toBeInstanceOf(AccountSuspendedError)
  })

  it('passes an account during its grace period', async () => {
    const paidUntil = DateTime.utc()
      .minus(GRACE_PERIOD)
      .plus({ minutes: 1 })
      .toJSDate()
    const sessionId = await fixtures.session(await fixtures.user({ paidUntil }))

    await expect(checkWriter({ sessionId })).resolves.toBeUndefined()
  })
})

describe('deleteOtherSessions', () => {
  it("leaves the caller's session alone and ends every other one of that user", async () => {
    const userId = await fixtures.user()
    const caller = await fixtures.session(userId)
    const otherDevice = await fixtures.session(userId)
    const anotherUser = await fixtures.session(await fixtures.user())

    await deleteOtherSessions(userId, caller)

    await expect(checkCaller({ sessionId: caller })).resolves.toBeUndefined()
    await expect(checkCaller({ sessionId: otherDevice })).rejects.toThrow(
      SessionEndedError,
    )
    await expect(
      checkCaller({ sessionId: anotherUser }),
    ).resolves.toBeUndefined()
  })
})
