import { generateKeyPairSync } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readAppleSubscription } from './apple'
import { StoreError } from './errors'

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })

vi.mock('./secrets', () => ({
  AppStoreIssuerId: () => 'issuer',
  AppStoreKeyId: () => 'key',
  AppStorePrivateKey: () => privateKey.export({ type: 'pkcs8', format: 'pem' }),
}))

const PRODUCTION = 'https://api.storekit.itunes.apple.com'
const SANDBOX = 'https://api.storekit-sandbox.itunes.apple.com'

const EXPIRES = Date.parse('2099-01-01T00:00:00.000Z')
const NOW = new Date('2030-01-01')

const fetchMock = vi.fn<typeof fetch>()

/**
 * Encode `payload` as a JWS. We read Apple's answers over TLS, so nobody checks its signature
 */
function jws(payload: object): string {
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${encode({ alg: 'ES256' })}.${encode(payload)}.signature`
}

/**
 * Apple's answer for one subscription in `status`
 */
function statuses(
  status: number,
  transaction: object = {},
  renewal: object = {},
): Response {
  return Response.json({
    environment: 'Production',
    bundleId: 'one.naito.wallet',
    data: [
      {
        subscriptionGroupIdentifier: 'group',
        lastTransactions: [
          {
            status,
            originalTransactionId: 'original',
            signedTransactionInfo: jws({
              originalTransactionId: 'original',
              transactionId: 'latest',
              expiresDate: EXPIRES,
              appAccountToken: 'token',
              ...transaction,
            }),
            signedRenewalInfo: jws(renewal),
          },
        ],
      },
    ],
  })
}

const notFound = () =>
  Response.json(
    { errorCode: 4040010, errorMessage: 'not found' },
    { status: 404 },
  )

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.useFakeTimers({ toFake: ['Date'], now: NOW })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  fetchMock.mockReset()
})

describe('readAppleSubscription', () => {
  it('reads the original transaction, the end and the account token of an active subscription, authenticated with a JWT of our key', async () => {
    fetchMock.mockResolvedValue(statuses(1))

    expect(await readAppleSubscription('latest')).toEqual({
      id: 'original',
      expiresAt: new Date(EXPIRES),
      token: 'token',
    })
    const [url, init] = fetchMock.mock.calls[0]!
    expect(String(url)).toBe(`${PRODUCTION}/inApps/v1/subscriptions/latest`)
    const authorization = new Headers(init?.headers).get('authorization')!
    const [header, payload] = authorization
      .replace('Bearer ', '')
      .split('.')
      .slice(0, 2)
      .map((part) => JSON.parse(Buffer.from(part, 'base64url').toString()))
    expect(header).toMatchObject({ alg: 'ES256', kid: 'key' })
    expect(payload).toMatchObject({
      iss: 'issuer',
      aud: 'appstoreconnect-v1',
      bid: 'one.naito.wallet',
    })
  })

  it('asks the sandbox when production does not know the transaction, as for TestFlight and App Review', async () => {
    fetchMock.mockImplementation(async (url) =>
      String(url).startsWith(SANDBOX) ? statuses(1) : notFound(),
    )

    expect((await readAppleSubscription('latest'))?.id).toBe('original')
  })

  it('returns nothing for a transaction neither environment knows', async () => {
    fetchMock.mockImplementation(async () => notFound())

    expect(await readAppleSubscription('latest')).toBeUndefined()
  })

  it('ends a refunded subscription at its revocation', async () => {
    const revoked = Date.parse('2029-12-01T00:00:00.000Z')
    fetchMock.mockResolvedValue(statuses(5, { revocationDate: revoked }))

    expect((await readAppleSubscription('latest'))?.expiresAt).toEqual(
      new Date(revoked),
    )
  })

  it("counts a subscription in Apple's billing grace period until that period ends", async () => {
    const graceEnd = Date.parse('2099-01-17T00:00:00.000Z')
    fetchMock.mockResolvedValue(
      statuses(4, {}, { gracePeriodExpiresDate: graceEnd }),
    )

    expect((await readAppleSubscription('latest'))?.expiresAt).toEqual(
      new Date(graceEnd),
    )
  })

  it('reads a subscription bought without an account token', async () => {
    fetchMock.mockResolvedValue(statuses(1, { appAccountToken: undefined }))

    expect((await readAppleSubscription('latest'))?.token).toBeNull()
  })

  it('throws a StoreError when Apple fails', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 500 }))

    await expect(readAppleSubscription('latest')).rejects.toBeInstanceOf(
      StoreError,
    )
  })
})
