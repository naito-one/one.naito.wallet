import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { subscriber } from '../../db/database'
import { Caller, WalletLockedError, WalletNotFoundError } from '../types'
import { canAccessWallet } from './access'
import { createFixtures, type Fixtures } from './fixtures'

/**
 * Runs `access.ts` against Postgres, since every answer it gives comes from a query
 *
 * These read through the module-level `db` rather than an executor, so nothing here can run inside a transaction that is rolled back. Each test commits and deletes what it wrote
 */

const SESSION = '55555555-5555-4555-8555-555555555555'
const OTHER_SESSION = '66666666-6666-4666-8666-666666666666'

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

describe('canAccessWallet', () => {
  it('says the wallet is gone rather than refused, so a device that was offline deletes its copy', async () => {
    const userId = await fixtures.user()
    const walletId = await fixtures.goneWallet()

    await expect(canAccessWallet(caller(userId), walletId)).rejects.toThrow(
      WalletNotFoundError,
    )
  })

  it('refuses a wallet that exists but was never shared with the caller', async () => {
    const [userId, ownerId] = [await fixtures.user(), await fixtures.user()]
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })

    expect(await canAccessWallet(caller(userId), walletId)).toBe(false)
  })

  it('refuses a wallet whose grant was dropped, instead of reporting it gone', async () => {
    const userId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({
      userId,
      walletId,
      grantedBy: userId,
      deleted: true,
    })

    expect(await canAccessWallet(caller(userId), walletId)).toBe(false)
  })

  it('serves the session rotating the wallet and holds every other one back', async () => {
    const userId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId, walletId, grantedBy: userId })
    await fixtures.lock(walletId, SESSION)

    expect(await canAccessWallet(caller(userId), walletId)).toBe(true)
    await expect(
      canAccessWallet(caller(userId, OTHER_SESSION), walletId),
    ).rejects.toThrow(WalletLockedError)
  })
})
