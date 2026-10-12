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
 * Suites of a grant, named `KGenE_KDF_SymEnc` (docs/security-whitepaper.md, Section 4)
 *
 * The signature isn't included. It uses the account suite of the granter
 */
export interface GrantSuite {
  cipherSuite: string
  crypt: KemSuite
  kdf: KdfSuite
  aead: AeadSuite
}

/**
 * Build a grant suite, with the current KDF and AEAD by default
 *
 * @param crypt KEM of the grantee's account suite. `Encap` only works with a public key of the same KEM
 */
export function grantSuite(
  crypt: KemSuite,
  kdf: KdfSuite = CURRENT_KDF_SUITE,
  aead: AeadSuite = CURRENT_AEAD_SUITE,
): GrantSuite {
  return { cipherSuite: composeSuite(crypt, kdf, aead), crypt, kdf, aead }
}

/**
 * Get the grant suite of a `cipherSuite` name
 *
 * @throws Error if the name doesn't have three components, or a component isn't supported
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
 * Enforced by the server, not by cryptography (docs/security-whitepaper.md, Section 8.2)
 */
export type AccessLevel = 'read' | 'write'

/**
 * Access of a user to a wallet, and who granted it
 */
export interface Grant {
  walletId: string
  userId: string
  grantedBy: string
  accessLevel: AccessLevel
  grantedAt: Date
}

/**
 * Grant with `DOM_KEY_W` wrapped for the grantee and signed by the granter, like a `wallet_grants` row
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
 * Wrap `DOM_KEY_W` for the holder of `PK_E` (docs/security-whitepaper.md, Section 6.1)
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
 * Get the message a grant's `signature` signs (docs/security-whitepaper.md, Section 8.1)
 *
 * @param PK_S Signing key of the grantee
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
 * Unwrap `DOM_KEY_W` from a grant with the grantee's `SK_E`
 *
 * @throws Error if the grant's suite isn't supported, or the grant wasn't wrapped for `SK_E` and this wallet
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
