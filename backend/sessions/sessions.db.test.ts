import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { subscriber } from '../db/database'
import { GRACE_PERIOD } from '../lib/shared'
import { createFixtures, type Fixtures } from '../sync/tables/fixtures'
import { AccountInactiveError, SessionEndedError } from '../sync/types'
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

describe('checkCaller', () => {
  it("passes a session that exists and hasn't expired", async () => {
    const sessionId = await fixtures.session(await fixtures.user())

    await expect(checkCaller(sessionId)).resolves.toBeUndefined()
  })

  it('refuses a session that has expired', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user(),
      DateTime.utc().minus({ seconds: 1 }).toJSDate(),
    )

    await expect(checkCaller(sessionId)).rejects.toThrow(SessionEndedError)
  })

  it('refuses a session that logging out deleted', async () => {
    const sessionId = await fixtures.session(await fixtures.user())
    await deleteSession(sessionId)

    await expect(checkCaller(sessionId)).rejects.toThrow(SessionEndedError)
  })

  it('passes an account that never paid, since reading needs no payment', async () => {
    const sessionId = await fixtures.session(await fixtures.user({}))

    await expect(checkCaller(sessionId)).resolves.toBeUndefined()
  })
})

describe('checkWriter', () => {
  it('refuses a session that has expired', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user(),
      DateTime.utc().minus({ seconds: 1 }).toJSDate(),
    )

    await expect(checkWriter(sessionId)).rejects.toThrow(SessionEndedError)
  })

  it('refuses an account that never paid', async () => {
    const sessionId = await fixtures.session(await fixtures.user({}))

    await expect(checkWriter(sessionId)).rejects.toThrow(AccountInactiveError)
  })

  it('refuses an account whose grace period ended, even while its session holds a rotation lock', async () => {
    const userId = await fixtures.user({
      paidUntil: DateTime.utc()
        .minus(GRACE_PERIOD)
        .minus({ seconds: 1 })
        .toJSDate(),
    })
    const sessionId = await fixtures.session(userId)
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId, walletId, grantedBy: userId })
    await fixtures.lockRow(walletId, sessionId)

    await expect(checkWriter(sessionId)).rejects.toThrow(AccountInactiveError)
  })

  it('passes an account during its grace period', async () => {
    const paidUntil = DateTime.utc()
      .minus(GRACE_PERIOD)
      .plus({ minutes: 1 })
      .toJSDate()
    const sessionId = await fixtures.session(await fixtures.user({ paidUntil }))

    await expect(checkWriter(sessionId)).resolves.toBeUndefined()
  })
})

describe('deleteOtherSessions', () => {
  it("leaves the caller's session alone and ends every other one of that user", async () => {
    const userId = await fixtures.user()
    const caller = await fixtures.session(userId)
    const otherDevice = await fixtures.session(userId)
    const anotherUser = await fixtures.session(await fixtures.user())

    await deleteOtherSessions(userId, caller)

    await expect(checkCaller(caller)).resolves.toBeUndefined()
    await expect(checkCaller(otherDevice)).rejects.toThrow(SessionEndedError)
    await expect(checkCaller(anotherUser)).resolves.toBeUndefined()
  })
})
