import { describe, expect, it } from 'vitest'
import {
  createApiKey,
  deriveApiKeySecrets,
  openApiKeyRecord,
  sealApiKeyRecord,
  unwrapForApiKey,
  wrapForApiKey,
} from './apiKey'
import { PRG } from './primitives'

const walletId = crypto.randomUUID()
const keyId = crypto.randomUUID()

describe('deriveApiKeySecrets', () => {
  it('derives the same secrets from the same key, and distinct ones for each purpose', () => {
    const apiKey = createApiKey()
    const secrets = deriveApiKeySecrets(apiKey)

    expect(deriveApiKeySecrets(apiKey)).toEqual(secrets)
    expect(secrets.K_API).not.toEqual(secrets.K_wrap)
    expect(deriveApiKeySecrets(createApiKey()).K_API).not.toEqual(secrets.K_API)
  })

  it.each([
    '',
    'nt1_',
    'nt2_' + createApiKey().slice(4),
    createApiKey().slice(0, -2),
  ])('refuses %j, which is not an API key', (apiKey) => {
    expect(() => deriveApiKeySecrets(apiKey)).toThrow()
  })
})

describe('wrapForApiKey', () => {
  const { K_wrap } = deriveApiKeySecrets(createApiKey())
  const domainKey = PRG(32)
  const wrapped = wrapForApiKey(K_wrap, domainKey, walletId, keyId)

  it('gives back the domain key to the key it was wrapped for', () => {
    expect(unwrapForApiKey(K_wrap, wrapped, walletId, keyId)).toEqual(domainKey)
  })

  it('refuses a copy the server moved to another wallet or key', () => {
    expect(() =>
      unwrapForApiKey(K_wrap, wrapped, crypto.randomUUID(), keyId),
    ).toThrow()
    expect(() =>
      unwrapForApiKey(K_wrap, wrapped, walletId, crypto.randomUUID()),
    ).toThrow()
  })

  it('refuses a copy wrapped under another key', () => {
    const other = deriveApiKeySecrets(createApiKey()).K_wrap
    expect(() => unwrapForApiKey(other, wrapped, walletId, keyId)).toThrow()
  })
})

describe('sealApiKeyRecord', () => {
  const userKey = PRG(32)
  const record = { name: 'Bank connector', hint: 'abcd', createdAt: new Date() }

  it('opens to the record it sealed', () => {
    const sealed = sealApiKeyRecord(userKey, keyId, record)
    expect(openApiKeyRecord(userKey, keyId, sealed)).toEqual(record)
  })

  it('refuses a record the server moved to another key', () => {
    const sealed = sealApiKeyRecord(userKey, keyId, record)
    expect(() =>
      openApiKeyRecord(userKey, crypto.randomUUID(), sealed),
    ).toThrow()
  })
})
