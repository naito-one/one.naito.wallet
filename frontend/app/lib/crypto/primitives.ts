import { Buffer } from 'buffer'
import { gcmsiv } from '@noble/ciphers/aes.js'
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { managedNonce, type CipherWithNonce } from '@noble/ciphers/utils.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { hmac } from '@noble/hashes/hmac.js'
import { scrypt } from '@noble/hashes/scrypt.js'
import { sha256, sha512 } from '@noble/hashes/sha2.js'
import { randomBytes } from '@noble/hashes/utils.js'
import { registerSuites } from './registry'

/**
 * Get `L` cryptographically secure random bytes (docs/security-whitepaper.md, Section 4)
 */
export const PRG = randomBytes

/**
 * HMAC-SHA256 of `m` under `K` (docs/security-whitepaper.md, Section 4)
 */
export function PRF(K: Uint8Array, m: Uint8Array): Uint8Array {
  return hmac(sha256, K, m)
}

/**
 * Concatenate `fields`, each prefixed with its length as a big-endian `uint32` (docs/security-whitepaper.md, Section 4)
 *
 * The length prefix makes sure no bytes can move from one field to the next
 */
export function joinFields(fields: Uint8Array[]): Uint8Array {
  return Buffer.concat(
    fields.flatMap((field) => {
      const length = Buffer.alloc(4)
      length.writeUInt32BE(field.length)
      return [length, field]
    }),
  )
}

/**
 * Password-based key derivation (docs/security-whitepaper.md, Section 4)
 */
export interface PbkdfSuite {
  cipherSuite: string
  /**
   * Derive `L` bytes from `password`. Slow on purpose, so each password guess is expensive
   */
  PBKDF(password: Uint8Array, salt: Uint8Array, L: number): Uint8Array
}

/**
 * Key derivation from a high-entropy input, such as a shared secret (docs/security-whitepaper.md, Section 4)
 */
export interface KdfSuite {
  cipherSuite: string
  KDF(x: Uint8Array, salt: Uint8Array, L: number): Uint8Array
}

const scryptKdf = (x: Uint8Array, salt: Uint8Array, L: number) =>
  scrypt(x, salt, { N: 2 ** 16, r: 8, p: 1, dkLen: L })

/**
 * scrypt (RFC 7914), `N = 2^16`, `r = 8`, `p = 1`
 */
export const SCRYPT: PbkdfSuite & KdfSuite = {
  cipherSuite: 'scrypt',
  PBKDF: scryptKdf,
  KDF: scryptKdf, // old grants and greetings use scrypt as their `KDF`
}
/**
 * HKDF (RFC 5869) over SHA-512. Fast, so never use it on a password
 */
export const HKDF_SHA512: KdfSuite = {
  cipherSuite: 'hkdf-sha512',
  KDF: (x, salt, L) => hkdf(sha512, x, salt, undefined, L),
}

/**
 * Every supported KDF, by suite name
 */
export const kdfSuites = registerSuites([SCRYPT, HKDF_SHA512])

/**
 * Every supported PBKDF, by suite name
 *
 * Only slow functions belong here. The server sends the suite name before login, so a fast one would let a malicious server brute force the password from `authKey`
 */
export const pbkdfSuites = registerSuites<PbkdfSuite>([SCRYPT])

/**
 * KDF of new grants and greetings
 *
 * Neither needs a slow KDF. A grant derives from a KEM shared secret, and a fingerprint is 30 random bytes
 */
export const CURRENT_KDF_SUITE = HKDF_SHA512

/**
 * Authenticated symmetric encryption with associated data (docs/security-whitepaper.md, Section 4's `SymEnc`/`SymDec`)
 */
export interface AeadSuite {
  cipherSuite: string
  /**
   * Encrypt `m` with a random nonce, prepended to the returned ciphertext
   */
  SymEnc(K: Uint8Array, m: Uint8Array, ad?: Uint8Array): Uint8Array
  /**
   * Decrypt `c`
   *
   * @throws Error if `ad` or `K` is wrong
   */
  SymDec(K: Uint8Array, c: Uint8Array, ad?: Uint8Array): Uint8Array
}

function managedAead(cipherSuite: string, cipher: CipherWithNonce): AeadSuite {
  return {
    cipherSuite,
    SymEnc: (K, m, ad) => managedNonce(cipher)(K, ad).encrypt(m) as Uint8Array,
    SymDec: (K, c, ad) => managedNonce(cipher)(K, ad).decrypt(c) as Uint8Array,
  }
}

/**
 * XChaCha20-Poly1305 (RFC 8439, draft-irtf-cfrg-xchacha)
 */
export const XCHACHA20POLY1305 = managedAead(
  'xchacha20poly1305',
  xchacha20poly1305,
)
/**
 * AES-256-GCM-SIV. Unlike plain AES-GCM, a repeated nonce doesn't break confidentiality
 */
export const AES256GCMSIV = managedAead('aes256gcmsiv', gcmsiv)

/**
 * Every supported AEAD, by suite name
 *
 * Removing a suite here makes every row and grant encrypted with it impossible to decrypt
 */
export const aeadSuites = registerSuites([XCHACHA20POLY1305, AES256GCMSIV])

/**
 * AEAD of new rows and new grants
 */
export const CURRENT_AEAD_SUITE = XCHACHA20POLY1305
