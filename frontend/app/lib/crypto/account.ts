import { Buffer } from 'buffer'
import {
  ML_DSA_87,
  ML_DSA_87_P521_CONCAT,
  ML_KEM_1024,
  ML_KEM_1024_P521_QSF,
  P521,
  kemSuites,
  signerSuites,
  type Kem,
  type Signer,
} from './publicKey'
import { CURRENT_KDF, kdfSuites, type Kdf } from './primitives'
import { resolveSuite } from './registry'

/**
 * The paired KEM and signer a `users` account's four public keys were generated under, named by joining both suites' own names
 */
export interface AccountSuite {
  cipherSuite: string
  crypt: Kem
  sign: Signer
}

function accountSuite(cryptSuite: string, signSuite: string): AccountSuite {
  return {
    cipherSuite: `${cryptSuite}_${signSuite}`,
    crypt: resolveSuite(kemSuites, cryptSuite, 'KEM'),
    sign: resolveSuite(signerSuites, signSuite, 'signer'),
  }
}

const HYBRID = accountSuite(ML_KEM_1024_P521_QSF, ML_DSA_87_P521_CONCAT)

const suites = [
  accountSuite(ML_KEM_1024, ML_DSA_87),
  accountSuite(P521, P521),
  HYBRID,
]

/**
 * Every account suite this client can still derive keys under, by the name a `users` account names its `cipherSuite` column with. Deleting an entry here is what actually retires a suite — an account still tagged with a removed name can no longer log in
 */
export const accountSuites: Record<string, AccountSuite> = Object.fromEntries(
  suites.map((suite) => [suite.cipherSuite, suite]),
)

/**
 * The suite a new registration derives its keys under. An existing account keeps whatever suite it registered with, named in its own `cipherSuite` column — see `accountSuites`
 */
export const CURRENT_ACCOUNT_SUITE = HYBRID

export interface AccountKeys {
  /**
   * Never sent to the server. Everything else here is derived from it
   */
  masterKey: Uint8Array
  /**
   * Sent to the server at registration and login; the server stores only `sHASH` of it (docs/security-whitepaper.md, Section 5.3)
   */
  authenticationKey: Uint8Array
  encryption: { publicKey: Uint8Array; secretKey: Uint8Array }
  signing: { publicKey: Uint8Array; secretKey: Uint8Array }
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
 * @param kdf The account's own KDF, the same way: `kdfSuites[CURRENT_KDF]` when registering, whatever the account was registered with when logging in
 */
export function deriveAccountKeys(
  password: Uint8Array,
  salt: Uint8Array,
  suite: AccountSuite = CURRENT_ACCOUNT_SUITE,
  kdf: Kdf = kdfSuites[CURRENT_KDF]!,
): AccountKeys {
  const k = kdf(password, salt, 128)
  const masterKey = k.slice(0, 64)
  const authenticationKey = k.slice(64, 128)

  const encryption = suite.crypt.keygen(
    kdf(
      domainSeparate(masterKey, 'encryption-pair'),
      salt,
      suite.crypt.lengths.seed,
    ),
  )
  const signing = suite.sign.keygen(
    kdf(
      domainSeparate(masterKey, 'signing-pair'),
      salt,
      suite.sign.lengths.seed,
    ),
  )
  const knownUserKey = kdf(
    domainSeparate(masterKey, 'known-user-key'),
    salt,
    32,
  )

  return {
    masterKey,
    authenticationKey,
    encryption: {
      publicKey: encryption.publicKey,
      secretKey: encryption.secretKey,
    },
    signing: { publicKey: signing.publicKey, secretKey: signing.secretKey },
    knownUserKey,
  }
}

function domainSeparate(key: Uint8Array, label: string): Uint8Array {
  return Buffer.concat([key, Buffer.from(label)])
}
