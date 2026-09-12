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

/**
 * Key encapsulation: generate a keypair, and turn a public key into a shared secret from both ends (docs/security-whitepaper.md, Section 4's `KGenE`/`Encap`/`Decap`)
 *
 * The shape every KEM in `@noble/post-quantum/hybrid.js` is built to, satisfied identically by a bare post-quantum KEM (`ml_kem1024`), a classical curve wrapped with `ecdhKem`, and a hybrid combiner built from `combineKEMS`/`QSF` — callers never need to know which they were given
 */
export interface Kem {
  lengths: { seed: number }
  keygen(seed?: Uint8Array): { publicKey: Uint8Array; secretKey: Uint8Array }
  encapsulate(
    publicKey: Uint8Array,
    randomness?: Uint8Array,
  ): { sharedSecret: Uint8Array; cipherText: Uint8Array }
  decapsulate(cipherText: Uint8Array, secretKey: Uint8Array): Uint8Array
}

/**
 * Signing: generate a keypair, sign, and verify (docs/security-whitepaper.md, Section 4's `KGenS`/`Sign`/`Verify`)
 *
 * Satisfied identically by a bare post-quantum signer (`ml_dsa87`), a classical curve wrapped with `ecSigner`, and a hybrid combiner built from `combineSigners`
 */
export interface Signer {
  lengths: { seed: number }
  keygen(seed?: Uint8Array): { publicKey: Uint8Array; secretKey: Uint8Array }
  sign(message: Uint8Array, secretKey: Uint8Array): Uint8Array
  verify(
    signature: Uint8Array,
    message: Uint8Array,
    publicKey: Uint8Array,
  ): boolean
}

const p521Kem = ecdhKem(p521, true)
const p521Signer = ecSigner(p521, true)

/**
 * Bare ML-KEM-1024, no classical component, named for exactly what it is so a future non-hybrid KEM can be added beside it without either needing to be renamed
 */
export const ML_KEM_1024 = 'ml-kem1024'
/**
 * NIST P-521, no post-quantum component
 */
export const P521 = 'p521'
/**
 * ML-KEM-1024 hybridised with P-521 through the QSF combiner (draft-irtf-cfrg-concrete-hybrid-kems). `@noble/post-quantum` ships a QSF preset for ML-KEM-1024, but pairs it with P-384 — see docs/decisions.md, "The classical partner in both hybrids is P-521, not P-384"
 */
export const ML_KEM_1024_P521_QSF = 'ml-kem1024-p521-qsf'

/**
 * Every key encapsulation suite this client can still use, by the name a `users` account or a `wallet_access` grant names it with. Deleting an entry here is what actually retires a suite — anything still tagged with a name no longer listed can no longer be decapsulated
 */
export const kemSuites: Record<string, Kem> = {
  [ML_KEM_1024]: ml_kem1024 as Kem,
  [P521]: p521Kem as Kem,
  [ML_KEM_1024_P521_QSF]: QSF(
    'QSF-KEM(ML-KEM-1024,P-521)-XOF(SHAKE256)-KDF(SHA3-256)',
    ml_kem1024,
    p521Kem,
    shake256,
    sha3_256,
  ) as Kem,
}

/**
 * Bare ML-DSA-87, no classical component, precisely named for the same reason as `ML_KEM_1024`
 */
export const ML_DSA_87 = 'ml-dsa87'
/**
 * ML-DSA-87 hybridised with P-521. `@noble/post-quantum` has no signature equivalent of `QSF`, so this is built directly from its generic `combineSigners`, the same way `ML_KEM_1024_P521_QSF` is built from `combineKEMS` — see docs/decisions.md, "The classical partner in both hybrids is P-521, not P-384". Named for the construction too: `combineSigners` concatenates its components' signatures rather than hashing them together the way `QSF` does, so a future, differently-combined ML-DSA-87/P-521 pairing would get its own name rather than collide with this one
 */
export const ML_DSA_87_P521_CONCAT = 'ml-dsa87-p521-concat'

/**
 * Every signing suite this client can still use, by the name a `users` account names it with. Deleting an entry here is what actually retires a suite
 */
export const signerSuites: Record<string, Signer> = {
  [ML_DSA_87]: ml_dsa87 as Signer,
  [P521]: p521Signer as Signer,
  [ML_DSA_87_P521_CONCAT]: combineSigners(
    32,
    expandSeedXof(shake256),
    ml_dsa87,
    p521Signer,
  ) as Signer,
}
