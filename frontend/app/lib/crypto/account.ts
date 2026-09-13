import { Buffer } from 'buffer'
import {
  ML_DSA_87,
  ML_DSA_87_P521_CONCAT,
  ML_KEM_1024,
  ML_KEM_1024_P521_QSF,
  P521_ECDH,
  P521_ECDSA,
  type KemSuite,
  type SignerSuite,
} from './publicKey'
import { CURRENT_KDF_SUITE, type KdfSuite } from './primitives'
import { registerSuites } from './registry'

/**
 * The paired KEM and signer a `users` account's four public keys were generated under, named by joining both suites' own names
 */
export interface AccountSuite {
  cipherSuite: string
  crypt: KemSuite
  sign: SignerSuite
}

function accountSuite(crypt: KemSuite, sign: SignerSuite): AccountSuite {
  return {
    cipherSuite: `${crypt.cipherSuite}_${sign.cipherSuite}`,
    crypt,
    sign,
  }
}

const HYBRID = accountSuite(ML_KEM_1024_P521_QSF, ML_DSA_87_P521_CONCAT)

/**
 * Every account suite this client can still derive keys under, by the name a `users` account names its `cipherSuite` column with. Deleting an entry here is what actually retires a suite — an account still tagged with a removed name can no longer log in
 */
export const accountSuites = registerSuites([
  accountSuite(ML_KEM_1024, ML_DSA_87),
  accountSuite(P521_ECDH, P521_ECDSA),
  HYBRID,
])

/**
 * The suite a new registration derives its keys under. An existing account keeps whatever suite it registered with, named in its own `cipherSuite` column — see `accountSuites`
 */
export const CURRENT_ACCOUNT_SUITE = HYBRID

export interface AccountKeys {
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
   * Seals the user's own `known_user` rows (docs/security-whitepaper.md, Section 7.3)
   */
  knownUserKey: Uint8Array
}

/**
 * Derives a user's entire cryptographic identity from their password and salt (docs/security-whitepaper.md, Section 5.1). Nothing returned here is reconstructible without the password
 *
 * @param password UTF-8 encoded
 * @param salt Unique per account, generated at registration and never secret
 * @param suite The account's own suite: `CURRENT_ACCOUNT_SUITE` when registering, whatever `accountSuites[account.cipherSuite]` resolves to when logging in
 * @param kdf The account's own KDF, the same way: `CURRENT_KDF_SUITE` when registering, whatever the account was registered with when logging in
 */
export function deriveAccountKeys(
  password: Uint8Array,
  salt: Uint8Array,
  suite: AccountSuite = CURRENT_ACCOUNT_SUITE,
  kdf: KdfSuite = CURRENT_KDF_SUITE,
): AccountKeys {
  const K = kdf.KDF(password, salt, 128)
  const masterKey = K.slice(0, 64)
  const authKey = K.slice(64, 128)

  const crypt = suite.crypt.KGenE(
    kdf.KDF(
      domainSeparate(masterKey, 'encryption-pair'),
      salt,
      suite.crypt.lengths.seed,
    ),
  )
  const sign = suite.sign.KGenS(
    kdf.KDF(
      domainSeparate(masterKey, 'signing-pair'),
      salt,
      suite.sign.lengths.seed,
    ),
  )
  const knownUserKey = kdf.KDF(
    domainSeparate(masterKey, 'known-user-key'),
    salt,
    32,
  )

  return {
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
