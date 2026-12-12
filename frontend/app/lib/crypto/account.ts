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
 * Suites of an account, named `PBKDF_KDF_KGenE_KGenS` (docs/security-whitepaper.md, Section 4)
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
 * Get the account suite of a `cipherSuite` name
 *
 * @throws Error if the name doesn't have four components, or a component isn't supported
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
 * Get the account suite the server sent before login (docs/security-whitepaper.md, Section 5.3)
 *
 * The KEM and the signer must be hybrid, so a malicious server can't make the client derive keys that aren't post-quantum
 *
 * @throws Error if the name isn't supported, or the KEM or the signer isn't hybrid
 */
export function resolveLoginSuite(cipherSuite: string): AccountSuite {
  const suite = resolveAccountSuite(cipherSuite)
  resolveSuite(hybridKemSuites, suite.crypt.cipherSuite, 'hybrid KEM')
  resolveSuite(hybridSignerSuites, suite.sign.cipherSuite, 'hybrid signer')
  return suite
}

/**
 * Account suite of new registrations
 */
export const CURRENT_ACCOUNT_SUITE = resolveAccountSuite(
  'scrypt_hkdf-sha512_ml-kem1024-p521-qsf_ml-dsa87-p521-concat',
)

export interface AccountKeys {
  /**
   * Suites the keys were derived with
   */
  suite: AccountSuite
  /**
   * Salt the keys were derived with. Not secret
   */
  salt: Uint8Array
  /**
   * `MK`. Every other key is derived from it. Never sent to the server
   */
  masterKey: Uint8Array
  /**
   * `AK`. Sent to the server at registration and login. The server only stores `sHASH` of it (docs/security-whitepaper.md, Section 5.3)
   */
  authKey: Uint8Array
  crypt: { publicKey: Uint8Array; secretKey: Uint8Array }
  sign: { publicKey: Uint8Array; secretKey: Uint8Array }
  /**
   * Key of the rows only the user reads, such as `known_users`, `import_templates` and `seen_tips` (docs/security-whitepaper.md, Section 7.3)
   */
  userKey: Uint8Array
}

/**
 * Derive every key of a user from their password (docs/security-whitepaper.md, Section 5.1)
 *
 * @param password UTF-8 encoded
 * @param username Mixed into the salt, so a server reusing a salt for several accounts still gets different keys for each
 * @param salt Random salt of the account. Not secret
 * @param suite `CURRENT_ACCOUNT_SUITE` when registering, `resolveLoginSuite` of the account when logging in
 */
export function deriveAccountKeys(
  password: Uint8Array,
  username: string,
  salt: Uint8Array,
  suite: AccountSuite = CURRENT_ACCOUNT_SUITE,
): AccountKeys {
  const { PBKDF } = suite.pbkdf
  const K = PBKDF(password, mixedSalt(username, salt), 128)
  return expandAccountKeys(
    K.slice(0, 64),
    K.slice(64, 128),
    username,
    salt,
    suite,
  )
}

/**
 * Derive every key of a user from `masterKey` and `authKey`, the part of `deriveAccountKeys` that comes after the slow password derivation
 *
 * @param username Same as given to `deriveAccountKeys`
 * @param salt Same as given to `deriveAccountKeys`
 * @param suite Same as given to `deriveAccountKeys`
 */
export function expandAccountKeys(
  masterKey: Uint8Array,
  authKey: Uint8Array,
  username: string,
  salt: Uint8Array,
  suite: AccountSuite,
): AccountKeys {
  const { KDF } = suite.kdf
  const s = mixedSalt(username, salt)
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
  // the label predates the import templates sealed under the same key, and changing it would make every stored row unreadable
  const userKey = KDF(domainSeparate(masterKey, 'known-user-key'), s, 32)

  return {
    suite,
    salt,
    masterKey,
    authKey,
    crypt: { publicKey: crypt.publicKey, secretKey: crypt.secretKey },
    sign: { publicKey: sign.publicKey, secretKey: sign.secretKey },
    userKey,
  }
}

/**
 * Get `s` of Section 5.1
 */
function mixedSalt(username: string, salt: Uint8Array): Buffer {
  // the salt has a fixed length, so no delimiter is needed
  return Buffer.concat([Buffer.from(username), salt])
}

function domainSeparate(key: Uint8Array, label: string): Uint8Array {
  return Buffer.concat([key, Buffer.from(label)])
}
