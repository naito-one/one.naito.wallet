import { Buffer } from 'buffer'
import { sha256 } from '@noble/hashes/sha2.js'
import { fromBase64, toBase64Url } from '../../utils'
import {
  CURRENT_AEAD_SUITE,
  HKDF_SHA512,
  PRG,
  XCHACHA20POLY1305,
  aeadSuites,
} from './primitives'
import { resolveSuite } from './registry'

/**
 * Prefix of an API key. It names the suites below, so a key of other suites gets another prefix
 */
const PREFIX = 'nt1_'
const KDF = HKDF_SHA512.KDF
const WRAP = XCHACHA20POLY1305

/**
 * Number of trailing characters of an API key shown to tell keys apart
 */
export const API_KEY_HINT_LENGTH = 4

/**
 * Secrets of an API key (docs/security-whitepaper.md, Section 8.4)
 */
export interface ApiKeySecrets {
  /**
   * Sent as the session token, as base64. The server stores `HASH(K_API)`
   */
  K_API: Uint8Array
  /**
   * Wraps the domain key of every wallet the key reaches. Never sent to the server
   */
  K_wrap: Uint8Array
}

/**
 * Draw a new API key, `"nt1_" || base64url(K_tok)`
 */
export function createApiKey(): string {
  return PREFIX + toBase64Url(PRG(32))
}

/**
 * Derive the secrets of `apiKey`
 *
 * @throws Error if `apiKey` isn't an API key of these suites
 */
export function deriveApiKeySecrets(apiKey: string): ApiKeySecrets {
  const encoded = apiKey.trim()
  const K_tok = encoded.startsWith(PREFIX)
    ? fromBase64(encoded.slice(PREFIX.length))
    : new Uint8Array()
  if (K_tok.length !== 32) {
    throw new Error('Not an API key')
  }
  return {
    K_API: KDF(
      Buffer.concat([K_tok, Buffer.from('auth')]),
      new Uint8Array(),
      32,
    ),
    K_wrap: KDF(
      Buffer.concat([K_tok, Buffer.from('wrap')]),
      new Uint8Array(),
      32,
    ),
  }
}

/**
 * Get `HASH(K_API)`, which the server stores and finds the key by
 */
export function apiKeyHash(K_API: Uint8Array): Uint8Array {
  return sha256(K_API)
}

/**
 * Get the hint shown for `apiKey`, its last characters
 */
export function apiKeyHint(apiKey: string): string {
  return apiKey.slice(-API_KEY_HINT_LENGTH)
}

function wrapAd(walletId: string, keyId: string): Uint8Array {
  return Buffer.from(JSON.stringify({ walletId, keyId }))
}

/**
 * Wrap `DOM_KEY_W` for the API key `keyId`
 */
export function wrapForApiKey(
  K_wrap: Uint8Array,
  DOM_KEY_W: Uint8Array,
  walletId: string,
  keyId: string,
): Uint8Array {
  return WRAP.SymEnc(K_wrap, DOM_KEY_W, wrapAd(walletId, keyId))
}

/**
 * Unwrap the domain key of `walletId` the API key `keyId` holds
 *
 * @throws Error if the copy wasn't wrapped under `K_wrap` for this wallet and key
 */
export function unwrapForApiKey(
  K_wrap: Uint8Array,
  encDomainKey: Uint8Array,
  walletId: string,
  keyId: string,
): Uint8Array {
  return WRAP.SymDec(K_wrap, encDomainKey, wrapAd(walletId, keyId))
}

/**
 * What the user's devices know about an API key, sealed under `K_U`
 */
export interface ApiKeyRecord {
  name: string
  hint: string
  createdAt: Date
}

function recordAd(id: string): Uint8Array {
  return Buffer.from(JSON.stringify({ table: 'api_keys', id }))
}

/**
 * Seal the record of the API key `id` under `userKey`
 */
export function sealApiKeyRecord(
  userKey: Uint8Array,
  id: string,
  record: ApiKeyRecord,
): { payload: Uint8Array; cipherSuite: string } {
  return {
    payload: CURRENT_AEAD_SUITE.SymEnc(
      userKey,
      Buffer.from(JSON.stringify(record)),
      recordAd(id),
    ),
    cipherSuite: CURRENT_AEAD_SUITE.cipherSuite,
  }
}

/**
 * Open the record of the API key `id`
 *
 * @throws Error if it wasn't sealed under `userKey` for this key
 */
export function openApiKeyRecord(
  userKey: Uint8Array,
  id: string,
  sealed: { payload: Uint8Array; cipherSuite: string },
): ApiKeyRecord {
  const aead = resolveSuite(aeadSuites, sealed.cipherSuite, 'AEAD')
  const record = JSON.parse(
    Buffer.from(aead.SymDec(userKey, sealed.payload, recordAd(id))).toString(),
  ) as { name: string; hint: string; createdAt: string }
  return { ...record, createdAt: new Date(record.createdAt) }
}
