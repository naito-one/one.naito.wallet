import { inArray } from 'drizzle-orm'
import { db } from '../db/database'
import * as schema from '../db/schema'
import type { AccessLevel } from './crypto/grant'
import {
  apiKeyHash,
  apiKeyHint,
  createApiKey as drawApiKey,
  deriveApiKeySecrets,
  openApiKeyRecord,
  sealApiKeyRecord,
  wrapForApiKey,
  type ApiKeyRecord,
} from './crypto/apiKey'
import { getDomainKey, getUserKey } from './keyring'
import { setPreferences } from './preferences'
import { authenticatedClient } from './session'
import { fromBase64, toBase64 } from '../utils'

/**
 * An API key of the user (docs/security-whitepaper.md, Section 8.4)
 */
export interface ApiKey {
  id: string
  /**
   * Null if the record doesn't open under the user key, which only a server tampering with it causes
   */
  record: ApiKeyRecord | null
  lastUsedAt: Date | null
  wallets: {
    walletId: string
    accessLevel: AccessLevel
    /**
     * True once the key lost its copy of the domain key, after the wallet was rotated or the user lost it
     */
    lost: boolean
  }[]
}

function userKey(): Uint8Array {
  const key = getUserKey()
  if (!key) {
    throw new Error('No user key to open the API keys')
  }
  return key
}

/**
 * Get the user's API keys from the server. Turns API access on when the user has any
 */
export async function listApiKeys(): Promise<ApiKey[]> {
  const { keys } = await authenticatedClient().apiKeys.list()
  // a key created on another device turns API access on here too
  if (keys.length) {
    setPreferences({ apiAccess: true })
  }
  const K_U = userKey()
  return keys.map((key) => {
    let record: ApiKeyRecord | null = null
    try {
      record = openApiKeyRecord(K_U, key.id, {
        payload: fromBase64(key.payload),
        cipherSuite: key.cipherSuite,
      })
    } catch {
      // shown as unreadable, so the user can still delete it
    }
    return {
      id: key.id,
      record,
      lastUsedAt: key.lastUsedAt ? new Date(key.lastUsedAt) : null,
      wallets: key.wallets,
    }
  })
}

/**
 * Create an API key reaching `wallets`
 *
 * We send each copy with the `grantedAt` of the grant its domain key came from. The server refuses the key if that grant was issued again since, because a rotation may have retired the domain key (docs/security-whitepaper.md, Section 8.3)
 *
 * @param wallets Each with an access level no higher than the user's own
 *
 * @returns The key, which the user copies now: it is never stored
 * @throws Error if a wallet's domain key isn't held, or the server refused, such as during a rotation of one of the wallets
 */
export async function createApiKey(
  name: string,
  wallets: { walletId: string; accessLevel: AccessLevel }[],
): Promise<string> {
  const id = crypto.randomUUID()
  const apiKey = drawApiKey()
  const { K_API, K_wrap } = deriveApiKeySecrets(apiKey)
  const sources = await db
    .select({
      walletId: schema.keySources.walletId,
      grantedAt: schema.keySources.grantedAt,
    })
    .from(schema.keySources)
    .where(
      inArray(
        schema.keySources.walletId,
        wallets.map(({ walletId }) => walletId),
      ),
    )
  const sealed = sealApiKeyRecord(userKey(), id, {
    name,
    hint: apiKeyHint(apiKey),
    createdAt: new Date(),
  })
  await authenticatedClient().apiKeys.create({
    id,
    keyHash: toBase64(apiKeyHash(K_API)),
    payload: toBase64(sealed.payload),
    cipherSuite: sealed.cipherSuite,
    wallets: wallets.map(({ walletId, accessLevel }) => {
      const DOM_KEY_W = getDomainKey(walletId)
      const source = sources.find((s) => s.walletId === walletId)
      if (!DOM_KEY_W || !source) {
        throw new Error(`No key held for wallet ${walletId}`)
      }
      return {
        walletId,
        encDomainKey: toBase64(wrapForApiKey(K_wrap, DOM_KEY_W, walletId, id)),
        accessLevel,
        grantedAt: source.grantedAt.toISOString(),
      }
    }),
  })
  return apiKey
}

/**
 * Delete the API key `id` on the server. Revoking a key rotates the wallets it reached first, see `pages/share/api.vue`
 */
export async function deleteApiKey(id: string): Promise<void> {
  await authenticatedClient().apiKeys.remove(id)
}
