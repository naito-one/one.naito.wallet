import { describe, expect, it } from 'vitest'
import {
  CURRENT_ACCOUNT_SUITE,
  accountSuite,
  deriveAccountKeys,
  resolveAccountSuite,
} from './account'
import {
  grantSuite,
  resolveGrantSuite,
  unwrapDomainKey,
  wrapDomainKey,
} from './grant'
import {
  ML_DSA_87,
  ML_DSA_87_P521_CONCAT,
  ML_KEM_1024,
  ML_KEM_1024_P521_QSF,
  P521_ECDH,
  P521_ECDSA,
  kemSuites,
  signerSuites,
} from './publicKey'
import {
  CURRENT_AEAD_SUITE,
  CURRENT_KDF_SUITE,
  HKDF_SHA512,
  PRG,
  SCRYPT,
  aeadSuites,
  kdfSuites,
} from './primitives'
import { registerSuites, resolveSuite, splitSuite } from './registry'

const encode = (s: string) => new TextEncoder().encode(s)

describe('resolveSuite', () => {
  it('throws on a name that was never registered, or was removed', () => {
    expect(() => resolveSuite({}, 'made-up', 'test')).toThrow(/made-up/)
  })
})

describe('registerSuites', () => {
  it('refuses a name containing the separator', () => {
    expect(() => registerSuites([{ cipherSuite: 'a_b' }])).toThrow(/a_b/)
  })
})

describe('splitSuite', () => {
  it('throws on the wrong number of components', () => {
    expect(() => splitSuite('a_b', 3)).toThrow(/a_b/)
  })
})

describe('resolveAccountSuite', () => {
  it('names KDF, KGenE and KGenS in that order', () => {
    expect(CURRENT_ACCOUNT_SUITE.cipherSuite).toBe(
      [
        CURRENT_ACCOUNT_SUITE.kdf.cipherSuite,
        CURRENT_ACCOUNT_SUITE.crypt.cipherSuite,
        CURRENT_ACCOUNT_SUITE.sign.cipherSuite,
      ].join('_'),
    )
    expect(resolveAccountSuite(CURRENT_ACCOUNT_SUITE.cipherSuite)).toEqual(
      CURRENT_ACCOUNT_SUITE,
    )
  })

  it('refuses a KDF that is not safe for a password', () => {
    const { crypt, sign } = CURRENT_ACCOUNT_SUITE
    expect(() =>
      resolveAccountSuite(accountSuite(HKDF_SHA512, crypt, sign).cipherSuite),
    ).toThrow(/hkdf-sha512/)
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
  const suites = [
    accountSuite(SCRYPT, ML_KEM_1024, ML_DSA_87),
    accountSuite(SCRYPT, P521_ECDH, P521_ECDSA),
    accountSuite(SCRYPT, ML_KEM_1024_P521_QSF, ML_DSA_87_P521_CONCAT),
  ]
  for (const suite of suites) {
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

describe('wrapDomainKey', () => {
  const walletId = crypto.randomUUID()

  for (const crypt of Object.values(kemSuites)) {
    for (const kdf of Object.values(kdfSuites)) {
      for (const aead of Object.values(aeadSuites)) {
        const suite = grantSuite(crypt, kdf, aead)
        describe(suite.cipherSuite, () => {
          const { publicKey, secretKey } = crypt.KGenE(PRG(crypt.lengths.seed))
          const DOM_KEY_W = PRG(32)
          const wrapped = wrapDomainKey(DOM_KEY_W, walletId, publicKey, suite)

          it('unwraps under the suites its cipherSuite names', () => {
            expect(resolveGrantSuite(wrapped.cipherSuite)).toEqual(suite)
            expect(
              unwrapDomainKey({ walletId, ...wrapped }, secretKey),
            ).toEqual(DOM_KEY_W)
          })

          it('refuses to unwrap for another wallet', () => {
            expect(() =>
              unwrapDomainKey(
                { walletId: crypto.randomUUID(), ...wrapped },
                secretKey,
              ),
            ).toThrow()
          })
        })
      }
    }
  }

  it('names KGenE, KDF and SymEnc in that order, defaulting to the current KDF and AEAD', () => {
    const suite = grantSuite(ML_KEM_1024_P521_QSF)
    expect(suite.cipherSuite).toBe(
      [
        ML_KEM_1024_P521_QSF.cipherSuite,
        CURRENT_KDF_SUITE.cipherSuite,
        CURRENT_AEAD_SUITE.cipherSuite,
      ].join('_'),
    )
  })
})
