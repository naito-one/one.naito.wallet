import { p521 } from '@noble/curves/nist.js'
import { sha3_256, shake256 } from '@noble/hashes/sha3.js'
import { ml_dsa87 } from '@noble/post-quantum/ml-dsa.js'
import {
  QSF,
  combineSigners,
  ecSigner,
  ecdhKem,
  expandSeedXof,
} from '@noble/post-quantum/hybrid.js'
import { ml_kem1024 } from '@noble/post-quantum/ml-kem.js'
import type { KEM, Signer } from '@noble/post-quantum/utils.js'
import { registerSuites } from './registry'

/**
 * Key encapsulation: generate a keypair, and turn a public key into a shared secret from both ends (docs/security-whitepaper.md, Section 4's `KGenE`/`Encap`/`Decap`)
 *
 * Built by `kemSuite` from the `KEM` shape every KEM in `@noble/post-quantum` shares, satisfied identically by a bare post-quantum KEM (`ml_kem1024`), a classical curve wrapped with `ecdhKem`, and a hybrid combiner built from `combineKEMS`/`QSF` — callers never need to know which they were given
 */
export interface KemSuite {
  cipherSuite: string
  lengths: { seed: number }
  KGenE(seed: Uint8Array): { publicKey: Uint8Array; secretKey: Uint8Array }
  /**
   * A fresh shared secret for the holder of `PK_E`, and the ciphertext that transmits it
   */
  Encap(PK_E: Uint8Array): { secret: Uint8Array; cipher: Uint8Array }
  Decap(SK_E: Uint8Array, cipher: Uint8Array): Uint8Array
}

function kemSuite(cipherSuite: string, kem: KEM): KemSuite {
  return {
    cipherSuite,
    lengths: { seed: kem.lengths.seed! },
    KGenE: (seed) => kem.keygen(seed),
    Encap: (PK_E) => {
      const { sharedSecret, cipherText } = kem.encapsulate(PK_E)
      return { secret: sharedSecret, cipher: cipherText }
    },
    Decap: (SK_E, cipher) => kem.decapsulate(cipher, SK_E),
  }
}

/**
 * Signing: generate a keypair, sign, and verify (docs/security-whitepaper.md, Section 4's `KGenS`/`Sign`/`Verify`)
 *
 * Built by `signerSuite` from the `Signer` shape every signer in `@noble/post-quantum` shares, satisfied identically by a bare post-quantum signer (`ml_dsa87`), a classical curve wrapped with `ecSigner`, and a hybrid combiner built from `combineSigners`
 */
export interface SignerSuite {
  cipherSuite: string
  lengths: { seed: number }
  KGenS(seed: Uint8Array): { publicKey: Uint8Array; secretKey: Uint8Array }
  Sign(m: Uint8Array, SK_S: Uint8Array): Uint8Array
  Verify(sig: Uint8Array, m: Uint8Array, PK_S: Uint8Array): boolean
}

function signerSuite(cipherSuite: string, signer: Signer): SignerSuite {
  return {
    cipherSuite,
    lengths: { seed: signer.lengths.seed! },
    KGenS: (seed) => signer.keygen(seed),
    Sign: (m, SK_S) => signer.sign(m, SK_S),
    Verify: (sig, m, PK_S) => signer.verify(sig, m, PK_S),
  }
}

const p521Kem = ecdhKem(p521, true)
const p521Signer = ecSigner(p521, true)

/**
 * Bare ML-KEM-1024, no classical component, named for exactly what it is so a future non-hybrid KEM can be added beside it without either needing to be renamed
 */
export const ML_KEM_1024 = kemSuite('ml-kem1024', ml_kem1024)
/**
 * NIST P-521 ECDH, no post-quantum component
 */
export const P521_ECDH = kemSuite('p521', p521Kem)
/**
 * ML-KEM-1024 hybridised with P-521 through the QSF combiner (draft-irtf-cfrg-concrete-hybrid-kems). `@noble/post-quantum` ships a QSF preset for ML-KEM-1024, but pairs it with P-384 — see docs/decisions.md, "The classical partner in both hybrids is P-521, not P-384"
 */
export const ML_KEM_1024_P521_QSF = kemSuite(
  'ml-kem1024-p521-qsf',
  QSF(
    'QSF-KEM(ML-KEM-1024,P-521)-XOF(SHAKE256)-KDF(SHA3-256)',
    ml_kem1024,
    p521Kem,
    shake256,
    sha3_256,
  ),
)

/**
 * Every key encapsulation suite this client can still use, by the name a `users` account's or a `wallet_grants` grant's `cipherSuite` names it with. Deleting an entry here is what actually retires a suite — anything still tagged with a name no longer listed can no longer be decapsulated
 */
export const kemSuites = registerSuites([
  ML_KEM_1024,
  P521_ECDH,
  ML_KEM_1024_P521_QSF,
])

/**
 * The subset of `kemSuites` combining a post-quantum and a classical component, and the only ones a login accepts for the current user's own account (docs/security-whitepaper.md, Section 5.3)
 */
export const hybridKemSuites = registerSuites([ML_KEM_1024_P521_QSF])

/**
 * Bare ML-DSA-87, no classical component, precisely named for the same reason as `ML_KEM_1024`
 */
export const ML_DSA_87 = signerSuite('ml-dsa87', ml_dsa87)
/**
 * NIST P-521 ECDSA, no post-quantum component. Stored under the same name as `P521_ECDH`, since a KEM name and a signer name never share a registry, and a composite `cipherSuite` tells them apart by position
 */
export const P521_ECDSA = signerSuite('p521', p521Signer)
/**
 * ML-DSA-87 hybridised with P-521. `@noble/post-quantum` has no signature equivalent of `QSF`, so this is built directly from its generic `combineSigners`, the same way `ML_KEM_1024_P521_QSF` is built from `combineKEMS` — see docs/decisions.md, "The classical partner in both hybrids is P-521, not P-384". Named for the construction too: `combineSigners` concatenates its components' signatures rather than hashing them together the way `QSF` does, so a future, differently-combined ML-DSA-87/P-521 pairing would get its own name rather than collide with this one
 */
export const ML_DSA_87_P521_CONCAT = signerSuite(
  'ml-dsa87-p521-concat',
  combineSigners(32, expandSeedXof(shake256), ml_dsa87, p521Signer),
)

/**
 * Every signing suite this client can still use, by the name a `users` account's `cipherSuite` names it with. Deleting an entry here is what actually retires a suite
 */
export const signerSuites = registerSuites([
  ML_DSA_87,
  P521_ECDSA,
  ML_DSA_87_P521_CONCAT,
])

/**
 * The subset of `signerSuites` combining a post-quantum and a classical component, and the only ones a login accepts for the current user's own account (docs/security-whitepaper.md, Section 5.3)
 */
export const hybridSignerSuites = registerSuites([ML_DSA_87_P521_CONCAT])
