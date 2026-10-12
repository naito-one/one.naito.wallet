import { equalBytes } from '@noble/ciphers/utils.js'
import { Buffer } from 'buffer'
import { fromBase64, toBase64Url } from '../../utils'
import { CURRENT_KDF_SUITE, PRG, kdfSuites, type KdfSuite } from './primitives'
import { resolveSuite } from './registry'

/**
 * Length of `salt_g`, in bytes
 */
const SALT_G_LENGTH = 32
/**
 * Length of `h`, in bytes
 */
const FINGERPRINT_LENGTH = 30
/**
 * Maximum length of a greeting nickname, in characters
 */
// the nickname is the only part of a greeting link the user chooses, and the link must fit a QR code small enough to scan off a screen
export const GREETING_NICKNAME_MAX_LENGTH = 64

/**
 * Content of a greeting link's fragment. A fragment never reaches a server (docs/security-whitepaper.md, Section 7.2)
 */
export interface Greeting {
  userId: string
  /**
   * `x`. Proposed to the recipient as the sender's nickname
   */
  nickname: string
  /**
   * `salt_g`
   */
  salt: Uint8Array
  /**
   * `h`
   */
  fingerprint: Uint8Array
  /**
   * KDF of `h`. Included in the link, so the KDF can change without breaking links already sent
   */
  kdf: KdfSuite
}

/**
 * Compute `h = KDF(user_id || PK_S || x, salt_g, 30)`, binding a signing key to a user and a nickname
 */
export function fingerprint(
  userId: string,
  PK_S: Uint8Array,
  nickname: string,
  salt: Uint8Array,
  kdf: KdfSuite,
): Uint8Array {
  return kdf.KDF(
    Buffer.concat([Buffer.from(userId), PK_S, Buffer.from(nickname)]),
    salt,
    FINGERPRINT_LENGTH,
  )
}

/**
 * Returns true if `PK_S` is the signing key `greeting` was created with
 */
export function introduces(greeting: Greeting, PK_S: Uint8Array): boolean {
  return equalBytes(
    fingerprint(
      greeting.userId,
      PK_S,
      greeting.nickname,
      greeting.salt,
      greeting.kdf,
    ),
    greeting.fingerprint,
  )
}

export function createGreeting(
  userId: string,
  PK_S: Uint8Array,
  nickname: string,
): Greeting {
  const salt = PRG(SALT_G_LENGTH)
  const kdf = CURRENT_KDF_SUITE
  return {
    userId,
    nickname,
    salt,
    fingerprint: fingerprint(userId, PK_S, nickname, salt, kdf),
    kdf,
  }
}

/**
 * Encode a greeting as a link fragment, without the `#`
 */
export function encodeGreeting(greeting: Greeting): string {
  return new URLSearchParams({
    u: greeting.userId,
    n: greeting.nickname,
    s: toBase64Url(greeting.salt),
    h: toBase64Url(greeting.fingerprint),
    k: greeting.kdf.cipherSuite,
  }).toString()
}

/**
 * Decode a greeting from a link fragment
 *
 * @param fragment With or without the `#`
 * @throws Error if a value is missing or malformed, or the KDF isn't supported
 */
export function decodeGreeting(fragment: string): Greeting {
  const params = new URLSearchParams(fragment.replace(/^#/, ''))
  const [userId, nickname, salt, h, kdf] = ['u', 'n', 's', 'h', 'k'].map(
    (key) => params.get(key),
  )
  if (!userId || !nickname || !salt || !h || !kdf) {
    throw new Error('Incomplete greeting link')
  }
  const greeting: Greeting = {
    userId,
    nickname,
    salt: fromBase64(salt),
    fingerprint: fromBase64(h),
    kdf: resolveSuite(kdfSuites, kdf, 'KDF'),
  }
  if (
    greeting.salt.length !== SALT_G_LENGTH ||
    greeting.fingerprint.length !== FINGERPRINT_LENGTH
  ) {
    throw new Error('Malformed greeting link')
  }
  return greeting
}
