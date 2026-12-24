import { p521 } from '@noble/curves/nist.js'
import { sha3_256, shake256 } from '@noble/hashes/sha3.js'
import { ml_dsa87 } from '@noble/post-quantum/ml-dsa.js'
import {
  QSF,
  _ecdhKem,
  combineSigners,
  ecSigner,
  expandSeedXof,
} from '@noble/post-quantum/hybrid.js'
import { ml_kem1024 } from '@noble/post-quantum/ml-kem.js'
import type { KEM, Signer } from '@noble/post-quantum/utils.js'
import { registerSuites } from './registry'

/**
 * Key encapsulation mechanism (docs/security-whitepaper.md, Section 4)
 *
 * Every KEM has this shape, so callers don't need to know which one they use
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
 * Every signer has this shape, so callers don't need to know which one they use
 */
export interface SignerSuite {
  cipherSuite: string
  lengths: { seed: number }
  KGenS(seed: Uint8Array): { publicKey: Uint8Array; secretKey: Uint8Array }
  Sign(m: Uint8Array, SK_S: Uint8Array): Uint8Array
  /**
   * Returns true if `sig` is a signature of `m` by `PK_S`
   *
   * Never throws. A signature or a key of the wrong length gives false
   */
  Verify(sig: Uint8Array, m: Uint8Array, PK_S: Uint8Array): boolean
}

function signerSuite(cipherSuite: string, signer: Signer): SignerSuite {
  return {
    cipherSuite,
    lengths: { seed: signer.lengths.seed! },
    KGenS: (seed) => signer.keygen(seed),
    Sign: (m, SK_S) => signer.sign(m, SK_S),
    Verify: (sig, m, PK_S) => {
      // the library throws on a signature or a key of the wrong length. For the caller that is an invalid signature
      try {
        return signer.verify(sig, m, PK_S)
      } catch {
        return false
      }
    },
  }
}

/**
 * ML-KEM-1024 combined with P-521 by the QSF combiner (draft-irtf-cfrg-concrete-hybrid-kems)
 */
// the QSF preset of `@noble/post-quantum` uses P-384, see docs/living/decisions.md, "The classical partner in both hybrids is P-521, not P-384"
export const ML_KEM_1024_P521_QSF = kemSuite(
  'ml-kem1024-p521-qsf',
  QSF(
    'QSF-KEM(ML-KEM-1024,P-521)-XOF(SHAKE256)-KDF(SHA3-256)',
    ml_kem1024,
    // not a secure KEM alone, because it returns the raw ECDH secret. QSF hashes that secret with the ciphertext and the public key
    _ecdhKem(p521, true),
    shake256,
    sha3_256,
  ),
)

/**
 * Every supported KEM, by suite name
 *
 * Each KEM must be hybrid, meaning both post-quantum and classical. The server tells us the suite of an account before login, so a weaker KEM here would let the server downgrade the keys we derive (docs/security-whitepaper.md, Section 5.3)
 *
 * Removing a suite here makes every grant encapsulated with it impossible to decrypt
 */
export const kemSuites = registerSuites([ML_KEM_1024_P521_QSF])

/**
 * ML-DSA-87 combined with ECDSA over P-521 by concatenating both signatures
 */
// `concat` is in the name, so a different combination of the same algorithms can get its own name later
export const ML_DSA_87_P521_CONCAT = signerSuite(
  'ml-dsa87-p521-concat',
  combineSigners(32, expandSeedXof(shake256), ml_dsa87, ecSigner(p521, true)),
)

/**
 * Every supported signer, by suite name
 *
 * Each signer must be hybrid, meaning both post-quantum and classical. Each half of a concatenated signature is also a valid signature of its own algorithm. A signer for that algorithm alone would let the server present a hybrid account as a weaker one
 *
 * Removing a suite here makes every signature made with it impossible to verify
 */
export const signerSuites = registerSuites([ML_DSA_87_P521_CONCAT])
