import { and, eq } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, subscriber } from '../db/database'
import { apiKeys, apiKeyWallets, walletGrants } from '../db/schema'
import { checkCaller, checkWriter } from '../sessions/sessions.service'
import { canAccessWallet, canWriteWallet } from '../sync/tables/access'
import { accountsSync } from '../sync/tables/accounts'
import { userDomain } from '../sync/tables/domains'
import { getSyncTable } from '../sync/registry'
import {
  attempt,
  BEFORE,
  caller,
  createFixtures,
  keyCaller,
  LATER,
  type Fixtures,
} from '../sync/tables/fixtures'
import { HASH, PRG } from '../lib/crypto'
import { AccountSuspendedError } from '../sync/types'
import { lockWallet, unlockWallet } from '../wallets/wallets.service'
import {
  createApiKey,
  deleteApiKey,
  findApiKey,
  keyWallets,
  listApiKeys,
  type NewApiKey,
} from './apiKeys.service'

// the services use the module's own connection, so fixtures are committed and deleted after each test

let fixtures: Fixtures

beforeEach(() => {
  fixtures = createFixtures()
})

afterEach(async () => {
  await fixtures.cleanup()
})

afterAll(async () => {
  await subscriber.close()
})

const MATERIAL = Buffer.from([1]).toString('base64')

/**
 * Create a wallet owned by a new user, who holds a write grant on it
 */
async function owned() {
  const ownerId = await fixtures.user()
  const walletId = await fixtures.wallet()
  await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
  return { ownerId, walletId }
}

/**
 * Draw a token, the base64 of K_API as the SDK sends it
 */
const newToken = () => PRG(32).toString('base64')

function newKey(
  wallets: { walletId: string; accessLevel?: 'read' | 'write' }[],
  token = newToken(),
): NewApiKey {
  return {
    id: crypto.randomUUID(),
    keyHash: HASH(Buffer.from(token, 'base64')).toString('base64'),
    payload: MATERIAL,
    cipherSuite: 'suite',
    wallets: wallets.map(({ walletId, accessLevel }) => ({
      walletId,
      encDomainKey: MATERIAL,
      accessLevel: accessLevel ?? 'write',
      // when every fixture grant was issued
      grantedAt: BEFORE.toISOString(),
    })),
  }
}

async function copyOf(apiKeyId: string, walletId: string) {
  const [row] = await db
    .select({ encDomainKey: apiKeyWallets.encDomainKey })
    .from(apiKeyWallets)
    .where(
      and(
        eq(apiKeyWallets.apiKeyId, apiKeyId),
        eq(apiKeyWallets.walletId, walletId),
      ),
    )
  return row?.encDomainKey
}

describe('creating an API key', () => {
  it('stores the key with a copy of the domain key of each wallet', async () => {
    const { ownerId, walletId } = await owned()
    const key = newKey([{ walletId }])

    expect(await createApiKey(ownerId, key)).toBe('created')

    expect(await copyOf(key.id, walletId)).toBe(MATERIAL)
  })

  it('is refused for a wallet the user does not hold', async () => {
    const { ownerId } = await owned()
    const { walletId: otherWallet } = await owned()

    expect(
      await createApiKey(ownerId, newKey([{ walletId: otherWallet }])),
    ).toBe('not_held')
  })

  it('is refused for a wallet the user dropped', async () => {
    const ownerId = await fixtures.user()
    const holderId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    await fixtures.grant({
      userId: holderId,
      walletId,
      grantedBy: ownerId,
      deleted: true,
    })

    expect(await createApiKey(holderId, newKey([{ walletId }]))).toBe(
      'not_held',
    )
  })

  it('cannot give write access to a wallet the user can only read', async () => {
    const ownerId = await fixtures.user()
    const readerId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    await fixtures.grant({
      userId: readerId,
      walletId,
      grantedBy: ownerId,
      accessLevel: 'read',
    })

    expect(await createApiKey(readerId, newKey([{ walletId }]))).toBe(
      'not_held',
    )
    expect(
      await createApiKey(readerId, newKey([{ walletId, accessLevel: 'read' }])),
    ).toBe('created')
  })

  it('is refused while the wallet is being rotated, since its domain key is about to change', async () => {
    const { ownerId, walletId } = await owned()
    await lockWallet(caller(ownerId), walletId)

    expect(await createApiKey(ownerId, newKey([{ walletId }]))).toBe('locked')
  })

  it("is refused when the user's grant was issued again since the client unwrapped it", async () => {
    const { ownerId, walletId } = await owned()
    // a rotation that completed on another device reissued the grant
    await db
      .update(walletGrants)
      .set({ grantedAt: LATER, opTime: LATER })
      .where(
        and(
          eq(walletGrants.userId, ownerId),
          eq(walletGrants.walletId, walletId),
        ),
      )

    expect(await createApiKey(ownerId, newKey([{ walletId }]))).toBe('stale')
  })
})

describe('authenticating with an API key', () => {
  it('finds the key of a token', async () => {
    const { ownerId, walletId } = await owned()
    const token = newToken()
    const id = await fixtures.apiKey(ownerId, [{ walletId }], token)

    expect(await findApiKey(token)).toEqual({ id, userId: ownerId })
    expect(await findApiKey(newToken())).toBeUndefined()
  })

  it('records when the key was last used, to the minute', async () => {
    const { ownerId, walletId } = await owned()
    const token = newToken()
    const id = await fixtures.apiKey(ownerId, [{ walletId }], token)
    const lastUsed = async () =>
      (
        await db
          .select({ lastUsedAt: apiKeys.lastUsedAt })
          .from(apiKeys)
          .where(eq(apiKeys.id, id))
      )[0]!.lastUsedAt

    await findApiKey(token)
    const first = await lastUsed()
    await findApiKey(token)

    expect(first).not.toBeNull()
    expect(await lastUsed()).toEqual(first)
  })

  it('stops working once the key is deleted', async () => {
    const { ownerId, walletId } = await owned()
    const token = newToken()
    const id = await fixtures.apiKey(ownerId, [{ walletId }], token)

    expect(await deleteApiKey(ownerId, id)).toBe(true)

    expect(await findApiKey(token)).toBeUndefined()
  })

  it('cannot be deleted by another user', async () => {
    const { ownerId, walletId } = await owned()
    const otherId = await fixtures.user()
    const id = await fixtures.apiKey(ownerId, [{ walletId }])

    expect(await deleteApiKey(otherId, id)).toBe(false)
  })
})

describe('what an API key reaches', () => {
  it('reaches only the wallets it holds a copy of the domain key of', async () => {
    const { ownerId, walletId } = await owned()
    const otherWallet = await fixtures.wallet()
    await fixtures.grant({
      userId: ownerId,
      walletId: otherWallet,
      grantedBy: ownerId,
    })
    const id = await fixtures.apiKey(ownerId, [{ walletId }])
    const key = keyCaller(ownerId, id)

    expect(await canAccessWallet(key, walletId, db)).toBe(true)
    expect(await canAccessWallet(key, otherWallet, db)).toBe(false)
  })

  it("never reaches the user's own domain, which holds what is sealed under the user key", async () => {
    const { ownerId, walletId } = await owned()
    const id = await fixtures.apiKey(ownerId, [{ walletId }])

    expect(
      await userDomain.canAccess(keyCaller(ownerId, id), ownerId, db),
    ).toBe(false)
  })

  it('writes only while both the key and the user may write', async () => {
    const ownerId = await fixtures.user()
    const holderId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    const grant = await fixtures.grant({
      userId: holderId,
      walletId,
      grantedBy: ownerId,
    })
    const writer = keyCaller(
      holderId,
      await fixtures.apiKey(holderId, [{ walletId }]),
    )
    const reader = keyCaller(
      holderId,
      await fixtures.apiKey(holderId, [{ walletId, accessLevel: 'read' }]),
    )

    expect(await canWriteWallet(writer, walletId, db)).toBe(true)
    expect(await canWriteWallet(reader, walletId, db)).toBe(false)

    await db
      .update(walletGrants)
      .set({ accessLevel: 'read', opTime: LATER })
      .where(eq(walletGrants.id, grant.id))

    expect(await canWriteWallet(writer, walletId, db)).toBe(false)
  })

  it("writes the wallet's rows through the sync engine", async () => {
    const { ownerId, walletId } = await owned()
    const key = keyCaller(
      ownerId,
      await fixtures.apiKey(ownerId, [{ walletId }]),
    )

    const { refused } = await attempt(
      getSyncTable(accountsSync.name),
      key,
      walletId,
      [
        {
          id: crypto.randomUUID(),
          walletId,
          payload: MATERIAL,
          cipherSuite: 'suite',
          opTime: BEFORE,
          deleted: false,
        },
      ],
    )

    expect(refused).toEqual([])
  })

  it('lets the key read and write while the account is paid, like a session', async () => {
    const { ownerId, walletId } = await owned()
    const id = await fixtures.apiKey(ownerId, [{ walletId }])

    await expect(checkCaller(keyCaller(ownerId, id))).resolves.toBeUndefined()
    await expect(checkWriter(keyCaller(ownerId, id))).resolves.toBeUndefined()
  })

  it("is checked against its own account, even when its id matches the id of another account's session", async () => {
    const paidSession = await fixtures.session(await fixtures.user())
    const unpaidId = await fixtures.user({})
    await createApiKey(unpaidId, { ...newKey([]), id: paidSession })

    await expect(checkWriter(keyCaller(unpaidId, paidSession))).rejects.toThrow(
      AccountSuspendedError,
    )
  })

  it('ends the stream of a deleted key', async () => {
    const { ownerId, walletId } = await owned()
    const id = await fixtures.apiKey(ownerId, [{ walletId }])
    await deleteApiKey(ownerId, id)

    await expect(checkCaller(keyCaller(ownerId, id))).rejects.toThrow()
  })

  it('serves the key its copies of the domain keys, with the wallet rows', async () => {
    const { ownerId, walletId } = await owned()
    const id = await fixtures.apiKey(ownerId, [
      { walletId, accessLevel: 'read' },
    ])

    const wallets = await keyWallets(keyCaller(ownerId, id))

    expect(wallets).toEqual([
      expect.objectContaining({
        walletId,
        encDomainKey: Buffer.from([0]).toString('base64'),
        accessLevel: 'read',
        wallet: expect.objectContaining({ id: walletId }),
      }),
    ])
  })
})

describe('losing a wallet', () => {
  it("drops every key's copy of the domain key when the wallet's rotation starts", async () => {
    const { ownerId, walletId } = await owned()
    const id = await fixtures.apiKey(ownerId, [{ walletId }])

    const owner = caller(ownerId)
    await lockWallet(owner, walletId)
    await unlockWallet(owner, walletId)

    expect(await copyOf(id, walletId)).toBeNull()
    expect(await canAccessWallet(keyCaller(ownerId, id), walletId, db)).toBe(
      false,
    )
  })

  it("drops the user's keys on a wallet when the user's grant is dropped, so sharing it again doesn't revive them", async () => {
    const ownerId = await fixtures.user()
    const holderId = await fixtures.user()
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    const grant = await fixtures.grant({
      userId: holderId,
      walletId,
      grantedBy: ownerId,
    })
    const ownersKey = await fixtures.apiKey(ownerId, [{ walletId }])
    const holdersKey = await fixtures.apiKey(holderId, [{ walletId }])

    await db
      .update(walletGrants)
      .set({ deleted: true, opTime: LATER })
      .where(eq(walletGrants.id, grant.id))
    await db
      .update(walletGrants)
      .set({
        deleted: false,
        opTime: DateTime.fromJSDate(LATER).plus({ seconds: 1 }).toJSDate(),
      })
      .where(eq(walletGrants.id, grant.id))

    expect(await copyOf(holdersKey, walletId)).toBeNull()
    expect(await copyOf(ownersKey, walletId)).toBe(
      Buffer.from([0]).toString('base64'),
    )
  })

  it('lists the wallets each key lost', async () => {
    const { ownerId, walletId } = await owned()
    const id = await fixtures.apiKey(ownerId, [{ walletId }])
    await lockWallet(caller(ownerId), walletId)

    const [key] = await listApiKeys(ownerId)

    expect(key).toEqual(
      expect.objectContaining({
        id,
        wallets: [{ walletId, accessLevel: 'write', lost: true }],
      }),
    )
  })
})
