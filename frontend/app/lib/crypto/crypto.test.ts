import { describe, expect, it } from 'vitest'
import {
  CURRENT_ACCOUNT_SUITE,
  accountSuite,
  deriveAccountKeys,
  resolveAccountSuite,
  resolveLoginSuite,
} from './account'
import {
  grantMessage,
  grantSuite,
  resolveGrantSuite,
  unwrapDomainKey,
  wrapDomainKey,
} from './grant'
import {
  ML_KEM_1024,
  ML_KEM_1024_P521_QSF,
  P521_ECDSA,
  kemSuites,
  signerSuites,
} from './publicKey'
import {
  CURRENT_AEAD_SUITE,
  CURRENT_KDF_SUITE,
  HKDF_SHA512,
  SCRYPT,
  PRG,
  aeadSuites,
  kdfSuites,
} from './primitives'
import {
  composeSuite,
  registerSuites,
  resolveSuite,
  splitSuite,
} from './registry'
import { SALT_LENGTH } from '../shared'

const encode = (s: string) => new TextEncoder().encode(s)

describe('resolveSuite', () => {
  it('throws on an unknown suite name', () => {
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
  it('resolves a name listing the PBKDF, KDF, KGenE and KGenS suites in that order', () => {
    expect(CURRENT_ACCOUNT_SUITE.cipherSuite).toBe(
      [
        CURRENT_ACCOUNT_SUITE.pbkdf.cipherSuite,
        CURRENT_ACCOUNT_SUITE.kdf.cipherSuite,
        CURRENT_ACCOUNT_SUITE.crypt.cipherSuite,
        CURRENT_ACCOUNT_SUITE.sign.cipherSuite,
      ].join('_'),
    )
    expect(resolveAccountSuite(CURRENT_ACCOUNT_SUITE.cipherSuite)).toEqual(
      CURRENT_ACCOUNT_SUITE,
    )
  })

  it('refuses a KDF that is not safe for passwords', () => {
    const { crypt, sign } = CURRENT_ACCOUNT_SUITE
    expect(() =>
      resolveAccountSuite(composeSuite(HKDF_SHA512, HKDF_SHA512, crypt, sign)),
    ).toThrow(/hkdf-sha512/)
  })
})

describe('resolveLoginSuite', () => {
  // the server sends the suite at login, so accepting a weaker one would let the server downgrade the user's keys
  it('refuses a KEM or a signer that is not hybrid', () => {
    const { crypt, sign } = CURRENT_ACCOUNT_SUITE
    expect(resolveLoginSuite(CURRENT_ACCOUNT_SUITE.cipherSuite)).toEqual(
      CURRENT_ACCOUNT_SUITE,
    )
    expect(() =>
      resolveLoginSuite(
        accountSuite(SCRYPT, HKDF_SHA512, ML_KEM_1024, sign).cipherSuite,
      ),
    ).toThrow(/hybrid/)
    expect(() =>
      resolveLoginSuite(
        accountSuite(SCRYPT, HKDF_SHA512, crypt, P521_ECDSA).cipherSuite,
      ),
    ).toThrow(/hybrid/)
  })
})

describe('kdfSuites', () => {
  for (const suite of Object.values(kdfSuites)) {
    describe(suite.cipherSuite, () => {
      it('is deterministic for the same input and salt', () => {
        const x = encode('correct horse battery staple')
        const salt = PRG(SALT_LENGTH)
        expect(suite.KDF(x, salt, 32)).toEqual(suite.KDF(x, salt, 32))
      })

      it('gives a different output for a different salt', () => {
        const x = encode('correct horse battery staple')
        expect(suite.KDF(x, PRG(SALT_LENGTH), 32)).not.toEqual(
          suite.KDF(x, PRG(SALT_LENGTH), 32),
        )
      })
    })
  }

  it('registers the current KDF suite', () => {
    expect(kdfSuites[CURRENT_KDF_SUITE.cipherSuite]).toBe(CURRENT_KDF_SUITE)
  })
})

describe('aeadSuites', () => {
  for (const suite of Object.values(aeadSuites)) {
    describe(suite.cipherSuite, () => {
      it('decrypts what it encrypted', () => {
        const K = PRG(32)
        const m = encode('a transaction record')
        const ad = encode('associated data')
        const c = suite.SymEnc(K, m, ad)
        expect(suite.SymDec(K, c, ad)).toEqual(m)
      })

      it('refuses to decrypt with the wrong key', () => {
        const m = encode('a transaction record')
        const ad = encode('associated data')
        const c = suite.SymEnc(PRG(32), m, ad)
        expect(() => suite.SymDec(PRG(32), c, ad)).toThrow()
      })

      it('refuses to decrypt when the associated data changed', () => {
        const K = PRG(32)
        const m = encode('a transaction record')
        const c = suite.SymEnc(K, m, encode('a'))
        expect(() => suite.SymDec(K, c, encode('b'))).toThrow()
      })
    })
  }

  it('registers the current AEAD suite', () => {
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

      it('derives the same key pair from the same seed', () => {
        const seed = PRG(suite.lengths.seed)
        expect(suite.KGenE(seed)).toEqual(suite.KGenE(seed))
      })
    })
  }
})

describe('signerSuites', () => {
  for (const suite of Object.values(signerSuites)) {
    describe(suite.cipherSuite, () => {
      it('accepts its own signature and rejects it on an altered message', () => {
        const { publicKey, secretKey } = suite.KGenS(PRG(suite.lengths.seed))
        const m = encode('grant Alice read access')
        const sig = suite.Sign(m, secretKey)
        expect(suite.Verify(sig, m, publicKey)).toBe(true)
        expect(
          suite.Verify(sig, encode('grant Alice write access'), publicKey),
        ).toBe(false)
      })

      it('derives the same key pair from the same seed', () => {
        const seed = PRG(suite.lengths.seed)
        expect(suite.KGenS(seed)).toEqual(suite.KGenS(seed))
      })
    })
  }
})

describe('deriveAccountKeys', () => {
  it('derives a master key, authentication key and known-user key that differ from each other', () => {
    const password = encode('correct horse battery staple')
    const salt = PRG(SALT_LENGTH)
    const keys = deriveAccountKeys(password, 'brave-otter', salt)
    expect(keys.masterKey).toHaveLength(64)
    expect(keys.authKey).toHaveLength(64)
    expect(keys.knownUserKey).toHaveLength(32)
    expect(keys.masterKey).not.toEqual(keys.authKey)
    // the known-user key is shorter, so we compare it with the start of each other key
    expect(keys.knownUserKey).not.toEqual(keys.masterKey.slice(0, 32))
    expect(keys.knownUserKey).not.toEqual(keys.authKey.slice(0, 32))
  })

  // the server can hand every account the same salt, so the username has to keep one password guess from testing every account
  it('derives different keys for different usernames with the same password and salt', () => {
    const password = encode('correct horse battery staple')
    const salt = PRG(SALT_LENGTH)
    const { crypt, sign } = CURRENT_ACCOUNT_SUITE
    // HKDF instead of scrypt, since only the username matters here and scrypt is slow
    const suite = accountSuite(
      { cipherSuite: 'fast', PBKDF: HKDF_SHA512.KDF },
      HKDF_SHA512,
      crypt,
      sign,
    )

    const otter = deriveAccountKeys(password, 'brave-otter', salt, suite)
    const heron = deriveAccountKeys(password, 'quiet-heron', salt, suite)

    expect(otter.authKey).not.toEqual(heron.authKey)
  })
})

describe('grantMessage', () => {
  const grant = {
    walletId: crypto.randomUUID(),
    userId: crypto.randomUUID(),
    grantedBy: crypto.randomUUID(),
    accessLevel: 'read' as const,
    grantedAt: new Date('2026-01-01T00:00:00.000Z'),
    cipherSuite: 'suite',
    cipher: new Uint8Array([1, 2]),
    encDomainKey: new Uint8Array([3, 4]),
  }
  const PK_S = new Uint8Array([5, 6])

  it.each([
    ['walletId', { walletId: crypto.randomUUID() }],
    ['userId', { userId: crypto.randomUUID() }],
    ['grantedBy', { grantedBy: crypto.randomUUID() }],
    ['accessLevel', { accessLevel: 'write' as const }],
    ['grantedAt', { grantedAt: new Date('2026-01-02T00:00:00.000Z') }],
    ['cipherSuite', { cipherSuite: 'other' }],
    ['cipher', { cipher: new Uint8Array([1, 3]) }],
    ['encDomainKey', { encDomainKey: new Uint8Array([3, 5]) }],
  ])('changes when %s changes', (_, changed) => {
    expect(grantMessage({ ...grant, ...changed }, PK_S)).not.toEqual(
      grantMessage(grant, PK_S),
    )
  })

  it("changes when the grantee's signing key changes", () => {
    expect(grantMessage(grant, new Uint8Array([5, 7]))).not.toEqual(
      grantMessage(grant, PK_S),
    )
  })

  it('changes when bytes move from one field to the next', () => {
    expect(
      grantMessage(
        {
          ...grant,
          cipher: new Uint8Array([1]),
          encDomainKey: new Uint8Array([2, 3, 4]),
        },
        PK_S,
      ),
    ).not.toEqual(grantMessage(grant, PK_S))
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

          it('unwraps with the suites named on the wrapped key', () => {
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
})

describe('grantSuite', () => {
  it('uses the current KDF and AEAD suites when none are given', () => {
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
