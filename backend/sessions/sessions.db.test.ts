import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { subscriber } from '../db/database'
import { createFixtures, type Fixtures } from '../sync/tables/fixtures'
import { deleteSession, sessionActive } from './sessions.service'

/**
 * Runs the session check a sync stream makes before each batch and push against Postgres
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

describe('sessionActive', () => {
  it('is true for a session that exists and hasn’t expired', async () => {
    const sessionId = await fixtures.session(await fixtures.user())

    expect(await sessionActive(sessionId)).toBe(true)
  })

  it('is false once the session has expired', async () => {
    const sessionId = await fixtures.session(
      await fixtures.user(),
      new Date(Date.now() - 1000),
    )

    expect(await sessionActive(sessionId)).toBe(false)
  })

  it('is false once logging out deleted the session', async () => {
    const sessionId = await fixtures.session(await fixtures.user())
    await deleteSession(sessionId)

    expect(await sessionActive(sessionId)).toBe(false)
  })
})
