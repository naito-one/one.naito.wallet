import { Buffer } from 'buffer'
import {
  CURRENT_AEAD_SUITE,
  CURRENT_KDF_SUITE,
  aeadSuites,
  kdfSuites,
  type AeadSuite,
  type KdfSuite,
} from './primitives'
import { kemSuites, type KemSuite } from './publicKey'
import { composeSuite, resolveSuite, splitSuite } from './registry'

/**
 * The suites a `wallet_access` grant's domain key is wrapped under, named `KGenE_KDF_SymEnc` in its `cipherSuite` column (docs/security-whitepaper.md, Section 4)
 *
 * The grant's signature is not covered: it is verified under the granter's own account suite, since it is their signing key that made it
 */
export interface GrantSuite {
  cipherSuite: string
  crypt: KemSuite
  kdf: KdfSuite
  aead: AeadSuite
}

/**
 * @param crypt The recipient's KEM, from their account's `cipherSuite`: `Encap` only works against a key of the suite it was generated under
 */
export function grantSuite(
  crypt: KemSuite,
  kdf: KdfSuite = CURRENT_KDF_SUITE,
  aead: AeadSuite = CURRENT_AEAD_SUITE,
): GrantSuite {
  return { cipherSuite: composeSuite(crypt, kdf, aead), crypt, kdf, aead }
}

/**
 * @throws If the name doesn't have three components, or any of them isn't registered
 */
export function resolveGrantSuite(cipherSuite: string): GrantSuite {
  const [crypt, kdf, aead] = splitSuite(cipherSuite, 3)
  return grantSuite(
    resolveSuite(kemSuites, crypt!, 'KEM'),
    resolveSuite(kdfSuites, kdf!, 'KDF'),
    resolveSuite(aeadSuites, aead!, 'AEAD'),
  )
}

/**
 * The key material of a grant wrapping `DOM_KEY_W` for the holder of `PK_E` (docs/security-whitepaper.md, Section 6.1), named as the `wallet_access` columns it goes in
 */
export function wrapDomainKey(
  DOM_KEY_W: Uint8Array,
  walletId: string,
  PK_E: Uint8Array,
  suite: GrantSuite,
) {
  const { secret, cipher } = suite.crypt.Encap(PK_E)
  const K_wrap = suite.kdf.KDF(secret, Buffer.from(walletId), 32)
  return {
    cipherSuite: suite.cipherSuite,
    cipher,
    encDomainKey: suite.aead.SymEnc(K_wrap, DOM_KEY_W),
  }
}

/**
 * `DOM_KEY_W` from a grant held by the owner of `SK_E`, under the suites its `cipherSuite` names
 *
 * @throws If the grant's suite isn't supported, or it wasn't wrapped for `SK_E` and this wallet
 */
export function unwrapDomainKey(
  grant: {
    walletId: string
    cipherSuite: string
    cipher: Uint8Array
    encDomainKey: Uint8Array
  },
  SK_E: Uint8Array,
): Uint8Array {
  const suite = resolveGrantSuite(grant.cipherSuite)
  const secret = suite.crypt.Decap(SK_E, grant.cipher)
  const K_wrap = suite.kdf.KDF(secret, Buffer.from(grant.walletId), 32)
  return suite.aead.SymDec(K_wrap, grant.encDomainKey)
}
