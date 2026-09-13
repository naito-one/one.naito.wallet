import { describe, expect, it } from 'vitest'
import { accountSuites, deriveAccountKeys } from './account'
import { kemSuites, signerSuites } from './publicKey'
import {
  CURRENT_AEAD_SUITE,
  CURRENT_KDF_SUITE,
  PRG,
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
  for (const suite of Object.values(kdfSuites)) {
    describe(suite.cipherSuite, () => {
      it('is deterministic for the same input and salt', () => {
        const x = encode('correct horse battery staple')
        const salt = PRG(32)
        expect(suite.KDF(x, salt, 32)).toEqual(suite.KDF(x, salt, 32))
      })

      it('differs for a different salt', () => {
        const x = encode('correct horse battery staple')
        expect(suite.KDF(x, PRG(32), 32)).not.toEqual(suite.KDF(x, PRG(32), 32))
      })
    })
  }

  it('has CURRENT_KDF_SUITE registered', () => {
    expect(kdfSuites[CURRENT_KDF_SUITE.cipherSuite]).toBe(CURRENT_KDF_SUITE)
  })
})

describe('aeadSuites', () => {
  for (const suite of Object.values(aeadSuites)) {
    describe(suite.cipherSuite, () => {
      it('round-trips', () => {
        const K = PRG(32)
        const m = encode('a transaction record')
        const ad = encode('associated data')
        const c = suite.SymEnc(K, m, ad)
        expect(suite.SymDec(K, c, ad)).toEqual(m)
      })

      it('refuses to open under the wrong key', () => {
        const m = encode('a transaction record')
        const ad = encode('associated data')
        const c = suite.SymEnc(PRG(32), m, ad)
        expect(() => suite.SymDec(PRG(32), c, ad)).toThrow()
      })

      it('refuses to open when the associated data changed', () => {
        const K = PRG(32)
        const m = encode('a transaction record')
        const c = suite.SymEnc(K, m, encode('a'))
        expect(() => suite.SymDec(K, c, encode('b'))).toThrow()
      })
    })
  }

  it('has CURRENT_AEAD_SUITE registered', () => {
    expect(aeadSuites[CURRENT_AEAD_SUITE.cipherSuite]).toBe(CURRENT_AEAD_SUITE)
  })
})

describe('kemSuites', () => {
  for (const suite of Object.values(kemSuites)) {
    describe(suite.cipherSuite, () => {
      it('encapsulates and decapsulates to the same shared secret', () => {
        const { publicKey, secretKey } = suite.KGenE(PRG(suite.lengths.seed))
        const { secret, cipher } = suite.Encap(publicKey)
        expect(suite.Decap(secretKey, cipher)).toEqual(secret)
      })

      it('is deterministic from its seed', () => {
        const seed = PRG(suite.lengths.seed)
        expect(suite.KGenE(seed)).toEqual(suite.KGenE(seed))
      })
    })
  }
})

describe('signerSuites', () => {
  for (const suite of Object.values(signerSuites)) {
    describe(suite.cipherSuite, () => {
      it('verifies its own signature and rejects a tampered message', () => {
        const { publicKey, secretKey } = suite.KGenS(PRG(suite.lengths.seed))
        const m = encode('grant Alice read access')
        const sig = suite.Sign(m, secretKey)
        expect(suite.Verify(sig, m, publicKey)).toBe(true)
        expect(
          suite.Verify(sig, encode('grant Alice write access'), publicKey),
        ).toBe(false)
      })

      it('is deterministic from its seed', () => {
        const seed = PRG(suite.lengths.seed)
        expect(suite.KGenS(seed)).toEqual(suite.KGenS(seed))
      })
    })
  }
})

describe('deriveAccountKeys', () => {
  for (const suite of Object.values(accountSuites)) {
    describe(suite.cipherSuite, () => {
      it('is deterministic for the same password and salt', () => {
        const password = encode('correct horse battery staple')
        const salt = PRG(32)
        expect(deriveAccountKeys(password, salt, suite)).toEqual(
          deriveAccountKeys(password, salt, suite),
        )
      })

      it('derives keys that work with the suite’s own crypt and sign', () => {
        const password = encode('correct horse battery staple')
        const salt = PRG(32)
        const keys = deriveAccountKeys(password, salt, suite)

        const { secret, cipher } = suite.crypt.Encap(keys.crypt.publicKey)
        expect(suite.crypt.Decap(keys.crypt.secretKey, cipher)).toEqual(secret)

        const m = encode('a signed message')
        const sig = suite.sign.Sign(m, keys.sign.secretKey)
        expect(suite.sign.Verify(sig, m, keys.sign.publicKey)).toBe(true)
      })
    })
  }

  it('keeps the master key, authentication key and known-user key disjoint', () => {
    const password = encode('correct horse battery staple')
    const salt = PRG(32)
    const keys = deriveAccountKeys(password, salt)
    expect(keys.masterKey).not.toEqual(keys.authKey)
    expect(keys.knownUserKey).not.toEqual(keys.masterKey)
    expect(keys.masterKey).toHaveLength(64)
    expect(keys.authKey).toHaveLength(64)
    expect(keys.knownUserKey).toHaveLength(32)
  })
})
