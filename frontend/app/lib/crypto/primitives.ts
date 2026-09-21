import { Buffer } from 'buffer'
import { gcmsiv } from '@noble/ciphers/aes.js'
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { managedNonce, type CipherWithNonce } from '@noble/ciphers/utils.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { scrypt } from '@noble/hashes/scrypt.js'
import { sha512 } from '@noble/hashes/sha2.js'
import { randomBytes } from '@noble/hashes/utils.js'
import { registerSuites } from './registry'

/**
 * The platform's cryptographically secure pseudo-random generator, returning `L` bytes (docs/security-whitepaper.md, Section 4's `PRG`)
 */
export const PRG = randomBytes

/**
 * `fields` joined with `||`, each prefixed with its length as a big-endian `uint32`, so no bytes can move from one field to the next (docs/security-whitepaper.md, Section 4)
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
 * Password-based key derivation (docs/security-whitepaper.md, Section 4's `PBKDF`)
 */
export interface PbkdfSuite {
  cipherSuite: string
  /**
   * Stretches `password` into `L` bytes, at a cost that makes each guess expensive
   */
  PBKDF(password: Uint8Array, salt: Uint8Array, L: number): Uint8Array
}

/**
 * Key derivation from an input that needs no stretching, such as a shared secret (docs/security-whitepaper.md, Section 4's `KDF`)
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
  KDF: scryptKdf, // grants and greetings made before HKDF name scrypt as their `KDF`
}
/**
 * HKDF (RFC 5869) over SHA-512. Does no work to slow down an offline guess, so it belongs on an already-high-entropy input, such as a KEM's shared secret, rather than on a password
 */
export const HKDF_SHA512: KdfSuite = {
  cipherSuite: 'hkdf-sha512',
  KDF: (x, salt, L) => hkdf(sha512, x, salt, undefined, L),
}

/**
 * Every KDF this client can still reproduce existing key material with, by the name a `wallet_grants` grant's `cipherSuite` names it with
 */
export const kdfSuites = registerSuites([SCRYPT, HKDF_SHA512])

/**
 * Every PBKDF a `users` account's `cipherSuite` may name. The server supplies that name before login, so accepting a `KDF` there would let it choose a fast one and receive an `AK` cheap enough to grind the password from
 */
export const pbkdfSuites = registerSuites<PbkdfSuite>([SCRYPT])

/**
 * The KDF a new grant wraps its domain key under and a new greeting derives its fingerprint with. An existing grant or greeting keeps whatever suite it names — see `kdfSuites`. A new account's PBKDF is part of `CURRENT_ACCOUNT_SUITE`
 *
 * Both inputs need no stretching: a grant's is a KEM's shared secret, and a fingerprint is protected by its 30-byte length
 */
export const CURRENT_KDF_SUITE = HKDF_SHA512

/**
 * Authenticated symmetric encryption with associated data (docs/security-whitepaper.md, Section 4's `SymEnc`/`SymDec`)
 */
export interface AeadSuite {
  cipherSuite: string
  /**
   * A fresh random nonce is generated and prepended to the returned ciphertext
   */
  SymEnc(K: Uint8Array, m: Uint8Array, ad?: Uint8Array): Uint8Array
  /**
   * @throws If `ad` does not match what `c` was sealed with, or `K` is wrong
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
 * AES-256-GCM-SIV. Nonce-misuse resistant, unlike plain AES-GCM, so a colliding random nonce degrades rather than breaks confidentiality
 */
export const AES256GCMSIV = managedAead('aes256gcmsiv', gcmsiv)

/**
 * Every symmetric suite this client can still open a sealed `payload` or a wrapped domain key with, by the name a sealed row's or a `wallet_grants` grant's `cipherSuite` names it with. Deleting an entry here is what actually retires a suite — anything still tagged with a removed name can no longer be opened
 */
export const aeadSuites = registerSuites([XCHACHA20POLY1305, AES256GCMSIV])

/**
 * The suite new rows are sealed and new domain keys are wrapped under. An existing row or grant keeps whatever suite its own `cipherSuite` names — see `aeadSuites`
 */
export const CURRENT_AEAD_SUITE = XCHACHA20POLY1305
