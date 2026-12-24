import { and, eq, inArray, isNull, lt, or } from 'drizzle-orm'
import { Duration } from 'luxon'
import { db } from '../db/database'
import { apiKeys, apiKeyWallets, walletGrants } from '../db/schema'
import { HASH } from '../lib/crypto'
import { findWallets } from '../wallets/wallets.service'
import { rotationLocks } from '../sync/tables/access'
import { Caller, Row } from '../sync/types'

/**
 * How precisely we record when a key was last used, in ms. This way an active key writes at most once per interval
 */
const LAST_USED_PRECISION = Duration.fromObject({ minutes: 1 }).toMillis()

export type AccessLevel = 'read' | 'write'

/**
 * An API key as its user's client creates it (docs/security-whitepaper.md, Section 8.4)
 */
export interface NewApiKey {
  /**
   * Drawn by the client, which binds it into each wrapped domain key
   */
  id: string
  /**
   * HASH(K_API), base64
   */
  keyHash: string
  /**
   * SymEnc(K_U, JSON{name, hint, createdAt}), base64
   */
  payload: string
  cipherSuite: string
  wallets: {
    walletId: string
    /**
     * SymEnc(K_wrap, DOM_KEY_W, JSON{walletId, keyId}), base64
     */
    encDomainKey: string
    accessLevel: AccessLevel
    /**
     * `granted_at` of the user's grant the client unwrapped the domain key from, in ISO 8601
     */
    grantedAt: string
  }[]
}

/**
 * Result of `createApiKey`
 *
 * - `created`
 * - `not_held`: the user doesn't hold one of the wallets, or can only read it and asked for write access
 * - `locked`: one of the wallets is being rotated, so the domain key the client wrapped is about to change
 * - `stale`: the user's grant on one of the wallets was issued again since the client unwrapped it. A rotation may have retired the domain key the client wrapped (docs/security-whitepaper.md, Section 8.3)
 */
export type CreateResult = 'created' | 'not_held' | 'locked' | 'stale'

/**
 * Store a new API key of `userId`
 */
export function createApiKey(
  userId: string,
  key: NewApiKey,
): Promise<CreateResult> {
  return db.transaction(async (tx) => {
    const walletIds = key.wallets.map((wallet) => wallet.walletId)
    // locked like a write, so `lockWallet` waits for the key to be stored before it drops the copies
    const grants =
      walletIds.length === 0
        ? []
        : await tx
            .select({
              walletId: walletGrants.walletId,
              accessLevel: walletGrants.accessLevel,
              grantedAt: walletGrants.grantedAt,
            })
            .from(walletGrants)
            .where(
              and(
                eq(walletGrants.userId, userId),
                inArray(walletGrants.walletId, walletIds),
                eq(walletGrants.deleted, false),
              ),
            )
            .for('share')
    const held = new Map(grants.map((grant) => [grant.walletId, grant]))
    for (const wallet of key.wallets) {
      const grant = held.get(wallet.walletId)
      if (
        !grant ||
        (wallet.accessLevel === 'write' && grant.accessLevel !== 'write')
      ) {
        return 'not_held'
      }
    }
    if (
      key.wallets.some(
        (wallet) =>
          held.get(wallet.walletId)!.grantedAt.valueOf() !==
          new Date(wallet.grantedAt).valueOf(),
      )
    ) {
      return 'stale'
    }
    if ((await rotationLocks(walletIds, tx)).length > 0) {
      return 'locked'
    }

    await tx.insert(apiKeys).values({
      id: key.id,
      userId,
      keyHash: Buffer.from(key.keyHash, 'base64'),
      payload: key.payload,
      cipherSuite: key.cipherSuite,
    })
    if (key.wallets.length > 0) {
      await tx.insert(apiKeyWallets).values(
        key.wallets.map((wallet) => ({
          apiKeyId: key.id,
          walletId: wallet.walletId,
          encDomainKey: wallet.encDomainKey,
          accessLevel: wallet.accessLevel,
        })),
      )
    }
    return 'created'
  })
}

/**
 * An API key as its user's app lists it
 */
export interface ApiKeyInfo {
  id: string
  /**
   * SymEnc(K_U, JSON{name, hint, createdAt}), base64
   */
  payload: string
  cipherSuite: string
  lastUsedAt: Date | null
  wallets: {
    walletId: string
    accessLevel: AccessLevel
    /**
     * True once the key lost its copy of the wallet's domain key, after a rotation or when the user lost the wallet
     */
    lost: boolean
  }[]
}

/**
 * List the API keys of `userId`
 */
export async function listApiKeys(userId: string): Promise<ApiKeyInfo[]> {
  const keys = await db
    .select({
      id: apiKeys.id,
      payload: apiKeys.payload,
      cipherSuite: apiKeys.cipherSuite,
      lastUsedAt: apiKeys.lastUsedAt,
    })
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
  if (keys.length === 0) {
    return []
  }
  const wallets = await db
    .select({
      apiKeyId: apiKeyWallets.apiKeyId,
      walletId: apiKeyWallets.walletId,
      accessLevel: apiKeyWallets.accessLevel,
      encDomainKey: apiKeyWallets.encDomainKey,
    })
    .from(apiKeyWallets)
    .where(
      inArray(
        apiKeyWallets.apiKeyId,
        keys.map((key) => key.id),
      ),
    )
  return keys.map((key) => ({
    ...key,
    wallets: wallets
      .filter((wallet) => wallet.apiKeyId === key.id)
      .map((wallet) => ({
        walletId: wallet.walletId,
        accessLevel: wallet.accessLevel as AccessLevel,
        lost: wallet.encDomainKey === null,
      })),
  }))
}

/**
 * Delete the API key `id` of `userId`
 *
 * Whoever copied the key may have kept the domain keys it unwrapped, so the client then rotates the wallets it reached (docs/security-whitepaper.md, Section 8.4)
 *
 * @returns False if `userId` has no such key
 */
export async function deleteApiKey(
  userId: string,
  id: string,
): Promise<boolean> {
  const deleted = await db
    .delete(apiKeys)
    .where(and(eq(apiKeys.id, id), eq(apiKeys.userId, userId)))
    .returning({ id: apiKeys.id })
  return deleted.length > 0
}

/**
 * Find the API key of `token`, the base64 of K_API, and record that it was used
 */
export async function findApiKey(
  token: string,
): Promise<{ id: string; userId: string } | undefined> {
  const [found] = await db
    .select({ id: apiKeys.id, userId: apiKeys.userId })
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, HASH(Buffer.from(token, 'base64'))))
  if (!found) {
    return undefined
  }
  const now = Date.now()
  const minute = new Date(now - (now % LAST_USED_PRECISION))
  await db
    .update(apiKeys)
    .set({ lastUsedAt: minute })
    .where(
      and(
        eq(apiKeys.id, found.id),
        or(isNull(apiKeys.lastUsedAt), lt(apiKeys.lastUsedAt, minute)),
      ),
    )
  return found
}

/**
 * A wallet an API key reaches, with the key's copy of its domain key
 */
export interface KeyWallet {
  walletId: string
  /**
   * SymEnc(K_wrap, DOM_KEY_W, JSON{walletId, keyId}), base64
   */
  encDomainKey: string
  accessLevel: AccessLevel
  /**
   * The wallet's row, as the `wallets` stream sends it
   */
  wallet: Row
}

/**
 * Get the wallets the API key of `caller` reaches, each with the key's copy of its domain key. A wallet the user no longer holds is left out
 *
 * @throws SessionEndedError if the key was deleted
 * @throws AccountSuspendedError if the account may not download
 */
export async function keyWallets(caller: Caller): Promise<KeyWallet[]> {
  const copies = await db
    .select({
      walletId: apiKeyWallets.walletId,
      encDomainKey: apiKeyWallets.encDomainKey,
      accessLevel: apiKeyWallets.accessLevel,
    })
    .from(apiKeyWallets)
    .where(eq(apiKeyWallets.apiKeyId, caller.apiKeyId!))
  const held = copies.filter((copy) => copy.encDomainKey !== null)
  const rows = await findWallets(
    caller,
    held.map((copy) => copy.walletId),
  )
  const byId = new Map(rows.map((row) => [row.id as string, row]))
  return held.flatMap((copy) => {
    const wallet = byId.get(copy.walletId)
    return wallet
      ? [
          {
            walletId: copy.walletId,
            encDomainKey: copy.encDomainKey!,
            accessLevel: copy.accessLevel as AccessLevel,
            wallet,
          },
        ]
      : []
  })
}
