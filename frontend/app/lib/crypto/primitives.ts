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
 * Key derivation (docs/security-whitepaper.md, Section 4's `KDF`)
 */
export interface KdfSuite {
  cipherSuite: string
  /**
   * Stretches `x`, such as a password or a shared secret, into `L` bytes
   */
  KDF(x: Uint8Array, salt: Uint8Array, L: number): Uint8Array
}

/**
 * scrypt (RFC 7914), `N = 2^16`, `r = 8`, `p = 1`. Memory-hard, so this is the one to derive account keys from a password with
 */
export const SCRYPT: KdfSuite = {
  cipherSuite: 'scrypt',
  KDF: (x, salt, L) => scrypt(x, salt, { N: 2 ** 16, r: 8, p: 1, dkLen: L }),
}
/**
 * HKDF (RFC 5869) over SHA-512. Does no work to slow down an offline guess, so it belongs on an already-high-entropy input, such as a KEM's shared secret, rather than on a password
 */
export const HKDF_SHA512: KdfSuite = {
  cipherSuite: 'hkdf-sha512',
  KDF: (x, salt, L) => hkdf(sha512, x, salt, undefined, L),
}

/**
 * Every KDF this client can still reproduce existing key material with, by the name a `users` account or a wrapped domain key names it with
 */
export const kdfSuites = registerSuites([SCRYPT, HKDF_SHA512])

/**
 * The KDF new account and domain key material is derived under. Existing material keeps whatever suite it was derived with — see `kdfSuites`
 */
export const CURRENT_KDF_SUITE = SCRYPT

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
 * Every symmetric suite this client can still open a sealed `payload` with, by the name its `cipherSuite` column names it with. Deleting an entry here is what actually retires a suite — an existing row tagged with a removed name can no longer be opened
 */
export const aeadSuites = registerSuites([XCHACHA20POLY1305, AES256GCMSIV])

/**
 * The suite new rows are sealed under. An existing row keeps whatever suite it was sealed with, named in its own `cipherSuite` column — see `aeadSuites`
 */
export const CURRENT_AEAD_SUITE = XCHACHA20POLY1305
