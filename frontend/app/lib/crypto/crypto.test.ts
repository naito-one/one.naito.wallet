import { randomBytes } from '@noble/hashes/utils.js'
import { describe, expect, it } from 'vitest'
import { accountSuites, deriveAccountKeys } from './account'
import { kemSuites, signerSuites } from './publicKey'
import {
  CURRENT_AEAD_SUITE,
  CURRENT_KDF,
  aeadSuites,
  kdfSuites,
} from './primitives'
import { resolveSuite } from './registry'

const encode = (s: string) => new TextEncoder().encode(s)

describe('resolveSuite', () => {
  it('throws on a name that was never registered, or was removed', () => {
    expect(() => resolveSuite({}, 'made-up', 'test')).toThrow(/made-up/)
  })
})

describe('kdfSuites', () => {
  for (const [name, kdf] of Object.entries(kdfSuites)) {
    describe(name, () => {
      it('is deterministic for the same input and salt', () => {
        const x = encode('correct horse battery staple')
        const salt = randomBytes(32)
        expect(kdf(x, salt, 32)).toEqual(kdf(x, salt, 32))
      })

      it('differs for a different salt', () => {
        const x = encode('correct horse battery staple')
        expect(kdf(x, randomBytes(32), 32)).not.toEqual(
          kdf(x, randomBytes(32), 32),
        )
      })
    })
  }

  it('CURRENT_KDF names a registered suite', () => {
    expect(kdfSuites[CURRENT_KDF]).toBeDefined()
  })
})

describe('aeadSuites', () => {
  for (const [name, aead] of Object.entries(aeadSuites)) {
    describe(name, () => {
      it('round-trips', () => {
        const key = randomBytes(32)
        const plaintext = encode('a transaction record')
        const ad = encode('associated data')
        const ciphertext = aead.encrypt(key, plaintext, ad)
        expect(aead.decrypt(key, ciphertext, ad)).toEqual(plaintext)
      })

      it('refuses to open under the wrong key', () => {
        const plaintext = encode('a transaction record')
        const ad = encode('associated data')
        const ciphertext = aead.encrypt(randomBytes(32), plaintext, ad)
        expect(() => aead.decrypt(randomBytes(32), ciphertext, ad)).toThrow()
      })

      it('refuses to open when the associated data changed', () => {
        const key = randomBytes(32)
        const plaintext = encode('a transaction record')
        const ciphertext = aead.encrypt(key, plaintext, encode('a'))
        expect(() => aead.decrypt(key, ciphertext, encode('b'))).toThrow()
      })
    })
  }

  it('CURRENT_AEAD_SUITE names a registered suite', () => {
    expect(aeadSuites[CURRENT_AEAD_SUITE]).toBeDefined()
  })
})

describe('kemSuites', () => {
  for (const [name, kem] of Object.entries(kemSuites)) {
    describe(name, () => {
      it('encapsulates and decapsulates to the same shared secret', () => {
        const { publicKey, secretKey } = kem.keygen(
          randomBytes(kem.lengths.seed),
        )
        const { sharedSecret, cipherText } = kem.encapsulate(publicKey)
        expect(kem.decapsulate(cipherText, secretKey)).toEqual(sharedSecret)
      })

      it('is deterministic from its seed', () => {
        const seed = randomBytes(kem.lengths.seed)
        expect(kem.keygen(seed)).toEqual(kem.keygen(seed))
      })
    })
  }
})

describe('signerSuites', () => {
  for (const [name, signer] of Object.entries(signerSuites)) {
    describe(name, () => {
      it('verifies its own signature and rejects a tampered message', () => {
        const { publicKey, secretKey } = signer.keygen(
          randomBytes(signer.lengths.seed),
        )
        const message = encode('grant Alice read access')
        const signature = signer.sign(message, secretKey)
        expect(signer.verify(signature, message, publicKey)).toBe(true)
        expect(
          signer.verify(
            signature,
            encode('grant Alice write access'),
            publicKey,
          ),
        ).toBe(false)
      })

      it('is deterministic from its seed', () => {
        const seed = randomBytes(signer.lengths.seed)
        expect(signer.keygen(seed)).toEqual(signer.keygen(seed))
      })
    })
  }
})

describe('deriveAccountKeys', () => {
  for (const suite of Object.values(accountSuites)) {
    describe(suite.cipherSuite, () => {
      it('is deterministic for the same password and salt', () => {
        const password = encode('correct horse battery staple')
        const salt = randomBytes(32)
        expect(deriveAccountKeys(password, salt, suite)).toEqual(
          deriveAccountKeys(password, salt, suite),
        )
      })

      it('derives keys that work with the suite’s own crypt and sign', () => {
        const password = encode('correct horse battery staple')
        const salt = randomBytes(32)
        const keys = deriveAccountKeys(password, salt, suite)

        const { sharedSecret, cipherText } = suite.crypt.encapsulate(
          keys.encryption.publicKey,
        )
        expect(
          suite.crypt.decapsulate(cipherText, keys.encryption.secretKey),
        ).toEqual(sharedSecret)

        const message = encode('a signed message')
        const signature = suite.sign.sign(message, keys.signing.secretKey)
        expect(
          suite.sign.verify(signature, message, keys.signing.publicKey),
        ).toBe(true)
      })
    })
  }

  it('keeps the master key, authentication key and known-user key disjoint', () => {
    const password = encode('correct horse battery staple')
    const salt = randomBytes(32)
    const keys = deriveAccountKeys(password, salt)
    expect(keys.masterKey).not.toEqual(keys.authenticationKey)
    expect(keys.knownUserKey).not.toEqual(keys.masterKey)
    expect(keys.masterKey).toHaveLength(64)
    expect(keys.authenticationKey).toHaveLength(64)
    expect(keys.knownUserKey).toHaveLength(32)
  })
})
