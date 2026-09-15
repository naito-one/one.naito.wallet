import { Buffer } from 'buffer'
import { CURRENT_ACCOUNT_CIPHER_SUITE } from '../shared'
import {
  kemSuites,
  signerSuites,
  type KemSuite,
  type SignerSuite,
} from './publicKey'
import { passwordKdfSuites, type KdfSuite } from './primitives'
import { composeSuite, resolveSuite, splitSuite } from './registry'

/**
 * The suites a `users` account derives its keys under, named `KDF_KGenE_KGenS` in its `cipherSuite` column (docs/security-whitepaper.md, Section 4)
 */
export interface AccountSuite {
  cipherSuite: string
  kdf: KdfSuite
  crypt: KemSuite
  sign: SignerSuite
}

export function accountSuite(
  kdf: KdfSuite,
  crypt: KemSuite,
  sign: SignerSuite,
): AccountSuite {
  return { cipherSuite: composeSuite(kdf, crypt, sign), kdf, crypt, sign }
}

/**
 * The account suite a `users` row's `cipherSuite` names. Its KDF must be in `passwordKdfSuites`, since the server supplies this name before login
 *
 * @throws If the name doesn't have three components, or any of them isn't registered
 */
export function resolveAccountSuite(cipherSuite: string): AccountSuite {
  const [kdf, crypt, sign] = splitSuite(cipherSuite, 3)
  return accountSuite(
    resolveSuite(passwordKdfSuites, kdf!, 'password KDF'),
    resolveSuite(kemSuites, crypt!, 'KEM'),
    resolveSuite(signerSuites, sign!, 'signer'),
  )
}

/**
 * The suite a new registration derives its keys under. An existing account keeps whatever suite its own `cipherSuite` names — see `resolveAccountSuite`
 */
export const CURRENT_ACCOUNT_SUITE = resolveAccountSuite(
  CURRENT_ACCOUNT_CIPHER_SUITE,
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
   * Seals the user's own `known_user` rows (docs/security-whitepaper.md, Section 7.3)
   */
  knownUserKey: Uint8Array
}

/**
 * Derives a user's entire cryptographic identity from their password and salt (docs/security-whitepaper.md, Section 5.1). Nothing returned here is reconstructible without the password
 *
 * @param password UTF-8 encoded
 * @param salt Unique per account, generated at registration and never secret
 * @param suite `CURRENT_ACCOUNT_SUITE` when registering, the account's own `cipherSuite` resolved with `resolveAccountSuite` when logging in
 */
export function deriveAccountKeys(
  password: Uint8Array,
  salt: Uint8Array,
  suite: AccountSuite = CURRENT_ACCOUNT_SUITE,
): AccountKeys {
  const { kdf } = suite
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
