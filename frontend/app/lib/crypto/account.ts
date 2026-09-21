import { Buffer } from 'buffer'
import {
  hybridKemSuites,
  hybridSignerSuites,
  kemSuites,
  signerSuites,
  type KemSuite,
  type SignerSuite,
} from './publicKey'
import {
  kdfSuites,
  pbkdfSuites,
  type KdfSuite,
  type PbkdfSuite,
} from './primitives'
import { composeSuite, resolveSuite, splitSuite } from './registry'

/**
 * The suites a `users` account derives its keys under, named `PBKDF_KDF_KGenE_KGenS` in its `cipherSuite` column (docs/security-whitepaper.md, Section 4)
 */
export interface AccountSuite {
  cipherSuite: string
  pbkdf: PbkdfSuite
  kdf: KdfSuite
  crypt: KemSuite
  sign: SignerSuite
}

export function accountSuite(
  pbkdf: PbkdfSuite,
  kdf: KdfSuite,
  crypt: KemSuite,
  sign: SignerSuite,
): AccountSuite {
  return {
    cipherSuite: composeSuite(pbkdf, kdf, crypt, sign),
    pbkdf,
    kdf,
    crypt,
    sign,
  }
}

/**
 * The account suite a `users` row's `cipherSuite` names. Its PBKDF must be in `pbkdfSuites`, since the server supplies this name before login
 *
 * @throws If the name doesn't have four components, or any of them isn't registered
 */
export function resolveAccountSuite(cipherSuite: string): AccountSuite {
  const [pbkdf, kdf, crypt, sign] = splitSuite(cipherSuite, 4)
  return accountSuite(
    resolveSuite(pbkdfSuites, pbkdf!, 'PBKDF'),
    resolveSuite(kdfSuites, kdf!, 'KDF'),
    resolveSuite(kemSuites, crypt!, 'KEM'),
    resolveSuite(signerSuites, sign!, 'signer'),
  )
}

/**
 * The current user's own account suite, as the server names it before login. Its KEM and signer must be hybrid too, so the server can't have the client derive classical-only keys and forfeit post-quantum confidentiality (docs/security-whitepaper.md, Section 5.3)
 *
 * @throws If `resolveAccountSuite` would, or the KEM or the signer isn't hybrid
 */
export function resolveLoginSuite(cipherSuite: string): AccountSuite {
  const suite = resolveAccountSuite(cipherSuite)
  resolveSuite(hybridKemSuites, suite.crypt.cipherSuite, 'hybrid KEM')
  resolveSuite(hybridSignerSuites, suite.sign.cipherSuite, 'hybrid signer')
  return suite
}

/**
 * The suite a new registration derives its keys under. An existing account keeps whatever suite its own `cipherSuite` names — see `resolveAccountSuite`
 */
export const CURRENT_ACCOUNT_SUITE = resolveAccountSuite(
  'scrypt_hkdf-sha512_ml-kem1024-p521-qsf_ml-dsa87-p521-concat',
)

export interface AccountKeys {
  /**
   * What every key below was derived under, and what signing and encapsulating to this account use
   */
  suite: AccountSuite
  /**
   * What every key below was derived with, beside the password. Not secret
   */
  salt: Uint8Array
  /**
   * `MK`. Never sent to the server. Everything else here is derived from it
   */
  masterKey: Uint8Array
  /**
   * `AK`. Sent to the server at registration and login; the server stores only `sHASH` of it (docs/security-whitepaper.md, Section 5.3)
   */
  authKey: Uint8Array
  crypt: { publicKey: Uint8Array; secretKey: Uint8Array }
  sign: { publicKey: Uint8Array; secretKey: Uint8Array }
  /**
   * Seals the user's own `known_users` rows (docs/security-whitepaper.md, Section 7.3)
   */
  knownUserKey: Uint8Array
}

/**
 * Derives a user's entire cryptographic identity from their password and salt (docs/security-whitepaper.md, Section 5.1). Nothing returned here is reconstructible without the password
 *
 * @param password UTF-8 encoded
 * @param username Mixed into every salt, so a salt the server hands several accounts still makes each one derive its own keys (Section 5.1)
 * @param salt Unique per account, generated at registration and never secret
 * @param suite `CURRENT_ACCOUNT_SUITE` when registering, the account's own `cipherSuite` resolved with `resolveLoginSuite` when logging in
 */
export function deriveAccountKeys(
  password: Uint8Array,
  username: string,
  salt: Uint8Array,
  suite: AccountSuite = CURRENT_ACCOUNT_SUITE,
): AccountKeys {
  const { PBKDF } = suite.pbkdf
  const { KDF } = suite.kdf
  // `s` of Section 5.1. the salt has a fixed length, so the username before it needs no delimiter
  const s = Buffer.concat([Buffer.from(username), salt])
  const K = PBKDF(password, s, 128)
  const masterKey = K.slice(0, 64)
  const authKey = K.slice(64, 128)

  const crypt = suite.crypt.KGenE(
    KDF(
      domainSeparate(masterKey, 'encryption-pair'),
      s,
      suite.crypt.lengths.seed,
    ),
  )
  const sign = suite.sign.KGenS(
    KDF(domainSeparate(masterKey, 'signing-pair'), s, suite.sign.lengths.seed),
  )
  const knownUserKey = KDF(domainSeparate(masterKey, 'known-user-key'), s, 32)

  return {
    suite,
    salt,
    masterKey,
    authKey,
    crypt: { publicKey: crypt.publicKey, secretKey: crypt.secretKey },
    sign: { publicKey: sign.publicKey, secretKey: sign.secretKey },
    knownUserKey,
  }
}

function domainSeparate(key: Uint8Array, label: string): Uint8Array {
  return Buffer.concat([key, Buffer.from(label)])
}
