import { equalBytes } from '@noble/ciphers/utils.js'
import { Buffer } from 'buffer'
import { fromBase64, toBase64Url } from '../../utils'
import { CURRENT_KDF_SUITE, PRG, kdfSuites, type KdfSuite } from './primitives'
import { resolveSuite } from './registry'

/**
 * `salt_g`, in bytes
 */
const SALT_G_LENGTH = 32
/**
 * `h`, in bytes
 */
const FINGERPRINT_LENGTH = 30
/**
 * How long a nickname a greeting link introduces someone under may be, in characters
 *
 * The nickname is the only part of a link whose length the user chooses, and the link has to fit the QR code the recipient scans. A QR code holds a few thousand characters at most, and one this long already keeps the code small enough to scan off a screen
 */
export const GREETING_NICKNAME_MAX_LENGTH = 64

/**
 * What a greeting link carries in its fragment, which never reaches a server (docs/security-whitepaper.md, Section 7.2)
 */
export interface Greeting {
  userId: string
  /**
   * `x`, suggested to the recipient as their label for the sender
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
   * What `h` was derived with, named in the link so it can change without breaking links already sent
   */
  kdf: KdfSuite
}

/**
 * `h = KDF(user_id || PK_S || x, salt_g, 30)`, binding a signing key to the user and nickname it was introduced under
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
 * Whether `greeting` introduces its user under the signing key `PK_S`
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
 * A greeting as a link fragment, without its `#`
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
 * @param fragment With or without its `#`
 * @throws If a value is missing or malformed, or its KDF isn't registered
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
