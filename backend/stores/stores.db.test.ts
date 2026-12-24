import { eq } from 'drizzle-orm'
import { DateTime } from 'luxon'
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { db, subscriber } from '../db/database'
import { storeCancellations, storeSubscriptions, users } from '../db/schema'
import { checkWriter } from '../sessions/sessions.service'
import { createFixtures, type Fixtures } from '../sync/tables/fixtures'
import { findPayment } from '../users/payments'
import { deleteAccount } from '../users/users.service'
import { appleConfigured, readAppleSubscription } from './apple'
import { StoreError, type StoreSubscription } from './errors'
import {
  acknowledgeGoogleSubscription,
  cancelGoogleSubscription,
  googleConfigured,
  readGoogleSubscription,
  type GoogleSubscription,
} from './google'
import {
  accountToken,
  cancelQueuedSubscriptions,
  claimSubscription,
  handleAppleNotification,
  handleGoogleNotification,
} from './stores.service'

// runs the store subscriptions against Postgres, with every call to Google and Apple replaced
// each test commits and deletes what it wrote

vi.mock('./google', () => ({
  googleConfigured: vi.fn(() => true),
  readGoogleSubscription: vi.fn(),
  acknowledgeGoogleSubscription: vi.fn(),
  cancelGoogleSubscription: vi.fn(),
}))

vi.mock('./apple', () => ({
  appleConfigured: vi.fn(() => true),
  readAppleSubscription: vi.fn(),
}))

vi.mock('./secrets', () => ({
  StoreAccountKey: () => 'store-account-key',
}))

/**
 * The subscriptions Google holds, by purchase token
 */
const google = new Map<string, GoogleSubscription>()

/**
 * The subscriptions Apple holds, by the id of any of their transactions
 */
const apple = new Map<string, StoreSubscription>()

let fixtures: Fixtures

const inDays = (days: number) => DateTime.utc().plus({ days }).toJSDate()
// store time lasts a day past the end the store reports
const dayAfter = (date: Date) =>
  DateTime.fromJSDate(date).plus({ days: 1 }).toJSDate()

beforeEach(() => {
  fixtures = createFixtures()
  vi.mocked(readGoogleSubscription).mockImplementation(async (token) =>
    google.get(token),
  )
  vi.mocked(readAppleSubscription).mockImplementation(async (id) =>
    apple.get(id),
  )
  vi.mocked(acknowledgeGoogleSubscription).mockResolvedValue()
  vi.mocked(cancelGoogleSubscription).mockResolvedValue()
})

afterEach(async () => {
  vi.clearAllMocks()
  google.clear()
  apple.clear()
  await fixtures.cleanup()
  await db.delete(storeCancellations)
})

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

/**
 * Add a subscription Google holds
 */
function googleSubscription(
  fields: Partial<GoogleSubscription> = {},
): GoogleSubscription {
  const subscription = {
    id: crypto.randomUUID(),
    expiresAt: inDays(365),
    token: null,
    renews: true,
    acknowledged: false,
    ...fields,
  }
  google.set(subscription.id, subscription)
  return subscription
}

async function storedRows(userId: string) {
  return db
    .select({
      id: storeSubscriptions.id,
      store: storeSubscriptions.store,
      expiresAt: storeSubscriptions.expiresAt,
    })
    .from(storeSubscriptions)
    .where(eq(storeSubscriptions.userId, userId))
}

describe('accountToken', () => {
  it('is a UUID, the same for one account and different between accounts', () => {
    const first = accountToken('11111111-1111-4111-8111-111111111111')
    expect(first).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    )
    expect(accountToken('11111111-1111-4111-8111-111111111111')).toBe(first)
    expect(accountToken('22222222-2222-4222-8222-222222222222')).not.toBe(first)
  })
})

describe('claimSubscription', () => {
  it('counts a Google subscription bought with the account token towards the paid time, and acknowledges it', async () => {
    const userId = await fixtures.user({ createdAt: new Date() })
    const subscription = googleSubscription({ token: accountToken(userId) })

    expect(await claimSubscription(userId, 'google', subscription.id)).toBe(
      'claimed',
    )

    const payment = await findPayment(userId, db)
    expect(payment?.paidUntil).toEqual(dayAfter(subscription.expiresAt))
    expect(payment?.store).toBe('google')
    expect(payment?.createdAt).toBeNull()
    expect(acknowledgeGoogleSubscription).toHaveBeenCalledWith(subscription.id)
  })

  it('does not acknowledge a Google subscription that already is', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription({ acknowledged: true })

    await claimSubscription(userId, 'google', subscription.id)

    expect(acknowledgeGoogleSubscription).not.toHaveBeenCalled()
  })

  it('stores an Apple subscription under its original transaction, whichever transaction the app sends', async () => {
    const userId = await fixtures.user({})
    const subscription = {
      id: 'original-transaction',
      expiresAt: inDays(3),
      token: accountToken(userId),
      renews: true,
    }
    apple.set('renewal-transaction', subscription)

    expect(
      await claimSubscription(userId, 'apple', 'renewal-transaction'),
    ).toBe('claimed')

    expect(await storedRows(userId)).toEqual([
      {
        id: 'original-transaction',
        store: 'apple',
        expiresAt: subscription.expiresAt,
      },
    ])
  })

  it('refuses a subscription bought with the token of another account, and leaves it unacknowledged so Google refunds it', async () => {
    const userId = await fixtures.user({})
    const other = await fixtures.user({})
    const subscription = googleSubscription({ token: accountToken(other) })

    expect(await claimSubscription(userId, 'google', subscription.id)).toBe(
      'other_account',
    )

    expect(await storedRows(userId)).toEqual([])
    expect(acknowledgeGoogleSubscription).not.toHaveBeenCalled()
  })

  it('gives a subscription bought without a token to the first account claiming it', async () => {
    const first = await fixtures.user({})
    const second = await fixtures.user({})
    const subscription = googleSubscription()

    expect(await claimSubscription(first, 'google', subscription.id)).toBe(
      'claimed',
    )
    expect(await claimSubscription(second, 'google', subscription.id)).toBe(
      'other_account',
    )

    expect(await storedRows(second)).toEqual([])
  })

  it('keeps counting a subscription its account claimed before, whatever token the store reports', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription()
    await claimSubscription(userId, 'google', subscription.id)
    // such as after `StoreAccountKey` changed
    subscription.token = crypto.randomUUID()
    subscription.expiresAt = inDays(730)

    expect(await claimSubscription(userId, 'google', subscription.id)).toBe(
      'claimed',
    )

    expect((await findPayment(userId, db))?.paidUntil).toEqual(
      dayAfter(subscription.expiresAt),
    )
  })

  it('stores nothing for a subscription that already ended', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription({
      token: accountToken(userId),
      expiresAt: inDays(-1),
    })

    expect(await claimSubscription(userId, 'google', subscription.id)).toBe(
      'expired',
    )

    expect(await storedRows(userId)).toEqual([])
  })

  it('moves a claimed subscription that ended since to the end the store reports', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription()
    await claimSubscription(userId, 'google', subscription.id)
    subscription.expiresAt = inDays(-1)

    expect(await claimSubscription(userId, 'google', subscription.id)).toBe(
      'expired',
    )

    expect((await storedRows(userId))[0]?.expiresAt).toEqual(
      subscription.expiresAt,
    )
  })

  it('reports a subscription the store does not know', async () => {
    const userId = await fixtures.user({})

    expect(await claimSubscription(userId, 'google', 'unknown')).toBe(
      'not_found',
    )
  })

  it('reports a store whose secrets are missing', async () => {
    const userId = await fixtures.user({})
    vi.mocked(appleConfigured).mockReturnValueOnce(false)

    expect(await claimSubscription(userId, 'apple', 'any')).toBe('off')
    expect(readAppleSubscription).not.toHaveBeenCalled()
  })

  it('keeps the subscription when acknowledging it fails, so the next claim tries again', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription()
    vi.mocked(acknowledgeGoogleSubscription).mockRejectedValueOnce(
      new StoreError('down'),
    )

    expect(await claimSubscription(userId, 'google', subscription.id)).toBe(
      'claimed',
    )

    expect(await storedRows(userId)).toHaveLength(1)
  })

  it('pays for uploads with store time alone, and for the later of web and store time', async () => {
    const userId = await fixtures.user({ paidUntil: inDays(-30) })
    const session = await fixtures.session(userId)
    await expect(checkWriter({ sessionId: session })).rejects.toThrow()
    const subscription = googleSubscription({ expiresAt: inDays(10) })

    await claimSubscription(userId, 'google', subscription.id)

    await expect(checkWriter({ sessionId: session })).resolves.toBeUndefined()
    const webPaidUntil = inDays(100)
    await db
      .update(users)
      .set({ paidUntil: webPaidUntil })
      .where(eq(users.id, userId))
    expect((await findPayment(userId, db))?.paidUntil).toEqual(webPaidUntil)
  })

  it('counts store time a day past its end, and keeps uploads going for the whole grace period after web time ends', async () => {
    const userId = await fixtures.user({})
    const session = await fixtures.session(userId)
    const subscription = googleSubscription({ expiresAt: inDays(10) })
    await claimSubscription(userId, 'google', subscription.id)

    subscription.expiresAt = DateTime.utc().minus({ hours: 12 }).toJSDate()
    await claimSubscription(userId, 'google', subscription.id)
    await expect(checkWriter({ sessionId: session })).resolves.toBeUndefined()
    // sharing and changing the password need paid time, without a grace period
    expect(
      (await findPayment(userId, db))!.paidUntil!.getTime(),
    ).toBeGreaterThan(Date.now())

    subscription.expiresAt = inDays(-2)
    await claimSubscription(userId, 'google', subscription.id)
    await expect(checkWriter({ sessionId: session })).rejects.toThrow()

    await db
      .update(users)
      .set({ paidUntil: inDays(-2) })
      .where(eq(users.id, userId))
    await expect(checkWriter({ sessionId: session })).resolves.toBeUndefined()
  })
})

describe('notifications', () => {
  it('moves the end of a claimed Google subscription to what Google reports, such as after a refund', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription()
    await claimSubscription(userId, 'google', subscription.id)
    subscription.expiresAt = new Date()

    await handleGoogleNotification(
      pubSubPush({
        packageName: 'one.naito.wallet.play',
        subscriptionNotification: {
          notificationType: 12,
          purchaseToken: subscription.id,
          subscriptionId: 'naito_wallet',
        },
      }),
    )

    expect((await storedRows(userId))[0]?.expiresAt).toEqual(
      subscription.expiresAt,
    )
  })

  it('follows the store when the user cancels the renewal of a claimed subscription, and when they restart it', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription()
    await claimSubscription(userId, 'google', subscription.id)
    expect((await findPayment(userId, db))?.renews).toBe(true)

    subscription.renews = false
    await handleGoogleNotification(
      pubSubPush({
        subscriptionNotification: {
          notificationType: 3,
          purchaseToken: subscription.id,
        },
      }),
    )
    expect((await findPayment(userId, db))?.renews).toBe(false)

    subscription.renews = true
    await claimSubscription(userId, 'google', subscription.id)
    expect((await findPayment(userId, db))?.renews).toBe(true)
  })

  it('says nothing about the renewal of a store subscription that ended', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription()
    await claimSubscription(userId, 'google', subscription.id)

    subscription.expiresAt = inDays(-1)
    subscription.renews = false
    await claimSubscription(userId, 'google', subscription.id)

    expect((await findPayment(userId, db))?.renews).toBeNull()
  })

  it('moves the end of a claimed Google subscription when Google voids its purchase', async () => {
    const userId = await fixtures.user({})
    const subscription = googleSubscription()
    await claimSubscription(userId, 'google', subscription.id)
    subscription.expiresAt = new Date()

    await handleGoogleNotification(
      pubSubPush({
        packageName: 'one.naito.wallet.play',
        voidedPurchaseNotification: {
          purchaseToken: subscription.id,
          orderId: 'GPA.0000',
          productType: 1,
        },
      }),
    )

    expect((await storedRows(userId))[0]?.expiresAt).toEqual(
      subscription.expiresAt,
    )
  })

  it('asks Google nothing about a subscription no account claimed', async () => {
    await handleGoogleNotification(
      pubSubPush({
        subscriptionNotification: { purchaseToken: 'forged' },
      }),
    )
    await handleGoogleNotification(Buffer.from('not json'))

    expect(readGoogleSubscription).not.toHaveBeenCalled()
  })

  it('moves the end of a claimed Apple subscription to what Apple reports', async () => {
    const userId = await fixtures.user({})
    const subscription = {
      id: 'original',
      expiresAt: inDays(3),
      token: null,
      renews: true,
    }
    apple.set('original', subscription)
    await claimSubscription(userId, 'apple', 'original')
    subscription.expiresAt = inDays(368)

    await handleAppleNotification(
      Buffer.from(
        JSON.stringify({
          signedPayload: jws({
            notificationType: 'DID_RENEW',
            data: {
              signedTransactionInfo: jws({
                originalTransactionId: 'original',
                transactionId: 'renewal',
              }),
            },
          }),
        }),
      ),
    )

    expect((await storedRows(userId))[0]?.expiresAt).toEqual(
      subscription.expiresAt,
    )
  })

  it('asks the sandbox first about a sandbox purchase, at its claim and at its notifications', async () => {
    const userId = await fixtures.user({})
    apple.set('original', {
      id: 'original',
      expiresAt: inDays(3),
      token: null,
      renews: true,
    })

    await claimSubscription(userId, 'apple', 'original', true)
    await handleAppleNotification(
      Buffer.from(
        JSON.stringify({
          signedPayload: jws({
            data: {
              signedTransactionInfo: jws({
                originalTransactionId: 'original',
                environment: 'Sandbox',
              }),
            },
          }),
        }),
      ),
    )

    expect(vi.mocked(readAppleSubscription).mock.calls).toEqual([
      ['original', true],
      ['original', true],
    ])
  })

  it('asks Apple nothing about a subscription no account claimed', async () => {
    await handleAppleNotification(
      Buffer.from(
        JSON.stringify({
          signedPayload: jws({
            data: {
              signedTransactionInfo: jws({ originalTransactionId: 'forged' }),
            },
          }),
        }),
      ),
    )
    await handleAppleNotification(
      Buffer.from(
        JSON.stringify({
          signedPayload: jws({ data: { signedTransactionInfo: jws(null) } }),
        }),
      ),
    )

    expect(readAppleSubscription).not.toHaveBeenCalled()
  })
})

describe('deleting an account', () => {
  it('cancels the renewals of its running Google subscriptions', async () => {
    const userId = await fixtures.user({})
    const running = googleSubscription()
    await claimSubscription(userId, 'google', running.id)

    expect(await deleteAccount(userId)).toEqual({
      tokensDeleted: true,
      subscriptionsCancelled: true,
    })

    expect(cancelGoogleSubscription).toHaveBeenCalledWith(running.id)
    expect(await db.select().from(storeCancellations)).toEqual([])
  })

  it('gives its running subscription to the first account claiming it', async () => {
    const deleted = await fixtures.user({})
    const first = await fixtures.user({})
    const second = await fixtures.user({})
    const original = 'original-transaction'
    const subscription = {
      id: original,
      expiresAt: inDays(365),
      token: accountToken(deleted),
      renews: true,
    }
    apple.set(original, subscription)
    await claimSubscription(deleted, 'apple', original)
    await deleteAccount(deleted)

    expect(await claimSubscription(first, 'apple', original)).toBe('claimed')
    expect(await claimSubscription(second, 'apple', original)).toBe(
      'other_account',
    )

    expect((await findPayment(first, db))?.paidUntil).toEqual(
      dayAfter(subscription.expiresAt),
    )
  })

  it('lets a Google subscription renew once another account claimed it, when Google failed to cancel it', async () => {
    const deleted = await fixtures.user({})
    const next = await fixtures.user({})
    const running = googleSubscription()
    await claimSubscription(deleted, 'google', running.id)
    vi.mocked(cancelGoogleSubscription).mockRejectedValueOnce(
      new StoreError('down'),
    )
    await deleteAccount(deleted)
    vi.mocked(cancelGoogleSubscription).mockClear()

    await claimSubscription(next, 'google', running.id)
    await cancelQueuedSubscriptions()

    expect(cancelGoogleSubscription).not.toHaveBeenCalled()
  })

  it('keeps a cancellation Google failed queued, and tries it again later', async () => {
    const userId = await fixtures.user({})
    const running = googleSubscription()
    await claimSubscription(userId, 'google', running.id)
    vi.mocked(cancelGoogleSubscription).mockRejectedValueOnce(
      new StoreError('down'),
    )

    expect(await deleteAccount(userId)).toEqual({
      tokensDeleted: true,
      subscriptionsCancelled: false,
    })
    expect(await db.select().from(storeCancellations)).toEqual([
      { purchaseToken: running.id },
    ])

    expect(await cancelQueuedSubscriptions()).toEqual([])
    expect(await db.select().from(storeCancellations)).toEqual([])
  })
})

/**
 * Wrap a real-time developer notification the way Pub/Sub pushes it
 */
function pubSubPush(notification: object): Buffer {
  return Buffer.from(
    JSON.stringify({
      message: {
        data: Buffer.from(JSON.stringify(notification)).toString('base64'),
        messageId: '1',
      },
      subscription: 'projects/naito/subscriptions/rtdn',
    }),
  )
}

/**
 * Encode `payload` as a JWS with a signature nobody checks
 */
function jws(payload: object | null): string {
  const encode = (value: object | null) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${encode({ alg: 'ES256' })}.${encode(payload)}.signature`
}
