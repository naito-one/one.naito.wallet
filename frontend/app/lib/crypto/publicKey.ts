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
 * Key encapsulation mechanism (docs/security-whitepaper.md, Section 4)
 *
 * Post-quantum, classical and hybrid KEMs all have this shape, so callers don't need to know which one they use
 */
export interface KemSuite {
  cipherSuite: string
  lengths: { seed: number }
  KGenE(seed: Uint8Array): { publicKey: Uint8Array; secretKey: Uint8Array }
  /**
   * Generate a shared secret for the holder of `PK_E`, and the ciphertext to send it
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
 * Digital signature scheme (docs/security-whitepaper.md, Section 4)
 *
 * Post-quantum, classical and hybrid signers all have this shape, so callers don't need to know which one they use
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
 * ML-KEM-1024 alone, without a classical component
 */
export const ML_KEM_1024 = kemSuite('ml-kem1024', ml_kem1024)
/**
 * NIST P-521 ECDH alone, without a post-quantum component
 */
export const P521_ECDH = kemSuite('p521', p521Kem)
/**
 * ML-KEM-1024 combined with P-521 by the QSF combiner (draft-irtf-cfrg-concrete-hybrid-kems)
 */
// the QSF preset of `@noble/post-quantum` uses P-384, see docs/decisions.md, "The classical partner in both hybrids is P-521, not P-384"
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
 * Every supported KEM, by suite name
 *
 * Removing a suite here makes every grant encapsulated with it impossible to decrypt
 */
export const kemSuites = registerSuites([
  ML_KEM_1024,
  P521_ECDH,
  ML_KEM_1024_P521_QSF,
])

/**
 * KEMs of `kemSuites` that are both post-quantum and classical. Logging in only accepts these (docs/security-whitepaper.md, Section 5.3)
 */
export const hybridKemSuites = registerSuites([ML_KEM_1024_P521_QSF])

/**
 * ML-DSA-87 alone, without a classical component
 */
export const ML_DSA_87 = signerSuite('ml-dsa87', ml_dsa87)
/**
 * NIST P-521 ECDSA alone, without a post-quantum component
 */
// same name as `P521_ECDH`. KEMs and signers have separate registries, and a composite `cipherSuite` tells them apart by position
export const P521_ECDSA = signerSuite('p521', p521Signer)
/**
 * ML-DSA-87 combined with P-521 by concatenating both signatures
 */
// `concat` is in the name, so a different combination of the same algorithms can get its own name later
export const ML_DSA_87_P521_CONCAT = signerSuite(
  'ml-dsa87-p521-concat',
  combineSigners(32, expandSeedXof(shake256), ml_dsa87, p521Signer),
)

/**
 * Every supported signer, by suite name
 *
 * Removing a suite here makes every signature made with it impossible to verify
 */
export const signerSuites = registerSuites([
  ML_DSA_87,
  P521_ECDSA,
  ML_DSA_87_P521_CONCAT,
])

/**
 * Signers of `signerSuites` that are both post-quantum and classical. Logging in only accepts these (docs/security-whitepaper.md, Section 5.3)
 */
export const hybridSignerSuites = registerSuites([ML_DSA_87_P521_CONCAT])
