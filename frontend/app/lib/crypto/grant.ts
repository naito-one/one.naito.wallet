import { Buffer } from 'buffer'
import {
  CURRENT_AEAD_SUITE,
  CURRENT_KDF_SUITE,
  aeadSuites,
  joinFields,
  kdfSuites,
  type AeadSuite,
  type KdfSuite,
} from './primitives'
import { kemSuites, type KemSuite } from './publicKey'
import { composeSuite, resolveSuite, splitSuite } from './registry'

/**
 * The suites a `wallet_grants` grant's domain key is wrapped under, named `KGenE_KDF_SymEnc` in its `cipherSuite` column (docs/security-whitepaper.md, Section 4)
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
 * Enforced by the server, not cryptographically (docs/security-whitepaper.md, Section 8.2)
 */
export type AccessLevel = 'read' | 'write'

/**
 * Who may reach a wallet, and who said so
 */
export interface Grant {
  walletId: string
  userId: string
  grantedBy: string
  accessLevel: AccessLevel
  grantedAt: Date
}

/**
 * A grant as a `wallet_grants` row holds it: `DOM_KEY_W` wrapped for the grantee, and the granter's signature over it
 */
export interface SignedGrant extends Grant {
  cipherSuite: string
  cipher: Uint8Array
  encDomainKey: Uint8Array
  signature: Uint8Array
}

type WrappedDomainKey = Pick<
  SignedGrant,
  'cipherSuite' | 'cipher' | 'encDomainKey'
>

/**
 * The key material of a grant wrapping `DOM_KEY_W` for the holder of `PK_E` (docs/security-whitepaper.md, Section 6.1)
 */
export function wrapDomainKey(
  DOM_KEY_W: Uint8Array,
  walletId: string,
  PK_E: Uint8Array,
  suite: GrantSuite,
): WrappedDomainKey {
  const { secret, cipher } = suite.crypt.Encap(PK_E)
  const K_wrap = suite.kdf.KDF(secret, Buffer.from(walletId), 32)
  return {
    cipherSuite: suite.cipherSuite,
    cipher,
    encDomainKey: suite.aead.SymEnc(K_wrap, DOM_KEY_W),
  }
}

/**
 * What a grant's `signature` covers, `PK_S` being the grantee's: every field but the row's `id`, `opTime` and `deleted`, each prefixed with its length (docs/security-whitepaper.md, Section 8.1)
 */
export function grantMessage(
  grant: Omit<SignedGrant, 'signature'>,
  PK_S: Uint8Array,
): Uint8Array {
  return joinFields([
    Buffer.from(grant.walletId),
    Buffer.from(grant.userId),
    PK_S,
    Buffer.from(grant.grantedBy),
    Buffer.from(grant.accessLevel),
    Buffer.from(grant.grantedAt.toJSON()),
    Buffer.from(grant.cipherSuite),
    grant.cipher,
    grant.encDomainKey,
  ])
}

/**
 * `DOM_KEY_W` from a grant held by the owner of `SK_E`, under the suites its `cipherSuite` names
 *
 * @throws If the grant's suite isn't supported, or it wasn't wrapped for `SK_E` and this wallet
 */
export function unwrapDomainKey(
  grant: Pick<SignedGrant, 'walletId'> & WrappedDomainKey,
  SK_E: Uint8Array,
): Uint8Array {
  const suite = resolveGrantSuite(grant.cipherSuite)
  const secret = suite.crypt.Decap(SK_E, grant.cipher)
  const K_wrap = suite.kdf.KDF(secret, Buffer.from(grant.walletId), 32)
  return suite.aead.SymDec(K_wrap, grant.encDomainKey)
}
