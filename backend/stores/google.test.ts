import { generateKeyPairSync } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreError } from './errors'
import { readGoogleSubscription } from './google'

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })

vi.mock('./secrets', () => ({
  PlayServiceAccount: () =>
    JSON.stringify({
      client_email: 'wallet@naito.iam.gserviceaccount.com',
      private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
    }),
}))

const ACCESS_TOKEN = 'access-token'
const fetchMock = vi.fn<typeof fetch>()

/**
 * Answer the token endpoint with an access token, and the subscription endpoint with `answer`
 */
function google(answer: () => Response) {
  fetchMock.mockImplementation(async (input, init) => {
    const url = String(input)
    if (url === 'https://oauth2.googleapis.com/token') {
      return Response.json({ access_token: ACCESS_TOKEN, expires_in: 3600 })
    }
    expect(new Headers(init?.headers).get('authorization')).toBe(
      `Bearer ${ACCESS_TOKEN}`,
    )
    return answer()
  })
}

function subscription(fields: object) {
  return Response.json({
    lineItems: [
      {
        productId: 'naito_wallet',
        expiryTime: LATER,
        autoRenewingPlan: { autoRenewEnabled: true },
      },
    ],
    acknowledgementState: 'ACKNOWLEDGEMENT_STATE_PENDING',
    ...fields,
  })
}

const LATER = '2099-01-01T00:00:00.000Z'

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-01-01') })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  fetchMock.mockReset()
})

describe('readGoogleSubscription', () => {
  it('reads the end, the account token, the renewal and the acknowledgement of a running subscription', async () => {
    google(() =>
      subscription({
        subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
        externalAccountIdentifiers: { obfuscatedExternalAccountId: 'token' },
        acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
      }),
    )

    expect(await readGoogleSubscription('purchase/token')).toEqual({
      id: 'purchase/token',
      expiresAt: new Date(LATER),
      token: 'token',
      renews: true,
      acknowledged: true,
    })
    expect(String(fetchMock.mock.calls[1]![0])).toBe(
      'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/one.naito.wallet.play/purchases/subscriptionsv2/tokens/purchase%2Ftoken',
    )
  })

  it.each([
    'SUBSCRIPTION_STATE_IN_GRACE_PERIOD',
    'SUBSCRIPTION_STATE_CANCELED',
  ])('counts a subscription %s until its expiry time', async (state) => {
    google(() => subscription({ subscriptionState: state }))

    expect((await readGoogleSubscription('token'))?.expiresAt).toEqual(
      new Date(LATER),
    )
  })

  it.each([
    'SUBSCRIPTION_STATE_ON_HOLD',
    'SUBSCRIPTION_STATE_PAUSED',
    'SUBSCRIPTION_STATE_EXPIRED',
    'SUBSCRIPTION_STATE_PENDING',
  ])(
    'ends a subscription %s now, even before its expiry time, such as a refunded one',
    async (state) => {
      google(() => subscription({ subscriptionState: state }))

      expect((await readGoogleSubscription('token'))?.expiresAt).toEqual(
        new Date(),
      )
    },
  )

  it('reads that a cancelled subscription no longer renews', async () => {
    google(() =>
      subscription({
        subscriptionState: 'SUBSCRIPTION_STATE_CANCELED',
        lineItems: [
          {
            productId: 'naito_wallet',
            expiryTime: LATER,
            autoRenewingPlan: { autoRenewEnabled: false },
          },
        ],
      }),
    )

    expect((await readGoogleSubscription('token'))?.renews).toBe(false)
  })

  it.each([404, 410])(
    'returns nothing for a purchase token Google answers %i for',
    async (status) => {
      google(() => new Response(null, { status }))

      expect(await readGoogleSubscription('token')).toBeUndefined()
    },
  )

  it('throws a StoreError when Google fails', async () => {
    google(() => new Response(null, { status: 503 }))

    await expect(readGoogleSubscription('token')).rejects.toBeInstanceOf(
      StoreError,
    )
  })
})
