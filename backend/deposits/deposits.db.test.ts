import { eq } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { createHmac, randomInt } from 'node:crypto'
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
import { deposits, users } from '../db/schema'
import {
  MONTHLY_PRICE,
  PAYREXX_MINIMUM,
  RECURRING_INTERVALS,
  type PaymentMethodName,
} from '../lib/shared'
import { MAX_EXTRA_DAYS } from '../lib/paidUntil'
import { createFixtures, type Fixtures } from '../sync/tables/fixtures'
import {
  adminTokenValid,
  cancelDeposit,
  chargeDueDeposits,
  createDeposit,
  creditManualDeposit,
  handlePayrexxWebhook,
  listDeposits,
  type DepositRequest,
  type DepositView,
} from './deposits.service'
import {
  charge,
  createPaymentPage,
  deletePaymentPage,
  deleteToken,
  PayrexxError,
  readPageToken,
  readTransaction,
  refund,
  takesTestPayments,
  type PayrexxTransaction,
} from './payrexx'

// runs the deposits against Postgres, with every Payrexx call replaced
// each test commits and deletes what it wrote

vi.mock('./payrexx', async (importOriginal) => {
  const { PayrexxError, PAGE_VALIDITY } =
    await importOriginal<typeof import('./payrexx')>()
  return {
    PayrexxError,
    PAGE_VALIDITY,
    payrexxConfigured: vi.fn(() => true),
    takesTestPayments: vi.fn(),
    createPaymentPage: vi.fn(),
    deletePaymentPage: vi.fn(),
    readTransaction: vi.fn(),
    readPageToken: vi.fn(),
    charge: vi.fn(),
    refund: vi.fn(),
    deleteToken: vi.fn(),
  }
})

// the extra days a payment adds are random. we draw none, unless a test asks for its own
vi.mock('node:crypto', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:crypto')>()),
  randomInt: vi.fn(),
}))

const ADMIN_TOKEN = 'admin-token'
const WEBHOOK_KEY = 'webhook-key'

vi.mock('./secrets', () => ({
  PayrexxInstance: () => 'instance',
  PayrexxApiKey: () => 'api-key',
  PayrexxWebhookKey: () => WEBHOOK_KEY,
  AdminToken: () => ADMIN_TOKEN,
}))

const CARD = {
  recurringInterval: null,
  gateway: { method: 'visa', amount: 600 },
} as const
const RECURRING_CARD = {
  recurringInterval: 6,
  gateway: { method: 'visa', amount: 6 * MONTHLY_PRICE },
} as const
const BANK = { recurringInterval: null } as const

let fixtures: Fixtures

/**
 * The transactions Payrexx holds, as `readTransaction` returns them
 */
const transactions = new Map<number, PayrexxTransaction>()
let transactionIds = 5000
let pageIds = 7000

beforeEach(async () => {
  fixtures = createFixtures()
  vi.mocked(createPaymentPage).mockImplementation(
    async ({ transactionId }) => ({
      id: ++pageIds,
      link: `https://pay.example/${transactionId}`,
    }),
  )
  vi.mocked(readTransaction).mockImplementation(async (id) => {
    const found = transactions.get(id)
    if (!found) {
      throw new PayrexxError('not found', 404)
    }
    return found
  })
  // the tests run outside production, and `transaction` makes test payments
  vi.mocked(takesTestPayments).mockReturnValue(true)
  // no payment page holds a token, unless a test gives it one
  vi.mocked(readPageToken).mockResolvedValue(null)
  vi.mocked(refund).mockResolvedValue()
  vi.mocked(deleteToken).mockResolvedValue()
  vi.mocked(deletePaymentPage).mockResolvedValue()
  vi.mocked(randomInt).mockReturnValue(0 as never)
})

afterEach(async () => {
  vi.clearAllMocks()
  vi.useRealTimers()
  transactions.clear()
  await fixtures.cleanup()
})

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

async function payment(userId: string) {
  const [user] = await db
    .select({ paidUntil: users.paidUntil })
    .from(users)
    .where(eq(users.id, userId))
  return user!
}

async function stored(id: string) {
  const [row] = await db.select().from(deposits).where(eq(deposits.id, id))
  return row
}

/**
 * Create a deposit that is expected to be created
 */
async function deposit(
  userId: string,
  request: DepositRequest,
): Promise<DepositView> {
  const created = await createDeposit(userId, request)
  if (typeof created === 'string') {
    throw new Error(`Expected a deposit, got ${created}`)
  }
  return created.deposit
}

/**
 * Store a transaction in the fake Payrexx. By default, a test payment of 6.- in CHF that arrived
 */
function transaction(
  fields: Partial<PayrexxTransaction> = {},
): PayrexxTransaction {
  const created: PayrexxTransaction = {
    id: ++transactionIds,
    status: 'confirmed',
    referenceId: '',
    currency: 'CHF',
    amount: 600,
    refunded: 0,
    test: true,
    time: new Date(),
    ...fields,
  }
  transactions.set(created.id, created)
  return created
}

function sign(body: Buffer, key = WEBHOOK_KEY): string {
  return createHmac('sha256', key).update(body).digest('hex')
}

/**
 * Build a webhook delivery in the shape Payrexx sends
 *
 * @param tokenId The token the transaction created or charged. Null for a delivery without one
 */
function webhook(about: PayrexxTransaction, tokenId: number | null) {
  return Buffer.from(
    JSON.stringify({
      transaction: {
        id: about.id,
        uuid: 'e28e797d',
        // the delivery's status and amount are never trusted, so it always claims a payment
        status: 'confirmed',
        amount: 100000,
        referenceId: about.referenceId,
        time: about.time.toISOString(),
        mode: 'LIVE',
        preAuthorizationId: tokenId,
        invoice: { currency: 'CHF', originalAmount: 100000 },
        contact: { email: 'payer@example.com' },
      },
    }),
  )
}

async function deliver(
  about: PayrexxTransaction,
  tokenId: number | null = null,
) {
  const body = webhook(about, tokenId)
  return handlePayrexxWebhook(body, sign(body))
}

/**
 * Pay the first charge of a recurring card deposit. That stores `tokenId` on the deposit
 */
async function runningCard(userId: string, tokenId: number) {
  const created = await deposit(userId, RECURRING_CARD)
  await deliver(
    transaction({
      referenceId: created.transactionId,
      amount: RECURRING_CARD.gateway.amount,
    }),
    tokenId,
  )
  return created
}

describe('creating a deposit', () => {
  it('gives a deposit through Payrexx a 15-digit transaction id and the link of its payment page', async () => {
    const userId = await fixtures.user({})

    const created = await createDeposit(userId, {
      recurringInterval: null,
      gateway: { method: 'alipay', amount: 1200 },
    })

    if (typeof created === 'string') {
      throw new Error(created)
    }
    expect(created.deposit.transactionId).toMatch(/^\d{15}$/)
    expect(created.link).toBe(
      `https://pay.example/${created.deposit.transactionId}`,
    )
    expect(createPaymentPage).toHaveBeenCalledWith({
      amount: 1200,
      method: 'alipay',
      transactionId: created.deposit.transactionId,
      recurring: false,
    })
  })

  it.each<PaymentMethodName>([
    'visa',
    'mastercard',
    'american-express',
    'twint',
  ])('asks Payrexx for a token on a recurring %s deposit', async (method) => {
    const userId = await fixtures.user({})

    await deposit(userId, {
      recurringInterval: 6,
      gateway: { method, amount: 6 * MONTHLY_PRICE },
    })

    expect(createPaymentPage).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 6 * MONTHLY_PRICE, recurring: true }),
    )
  })

  it('calls Payrexx for no bank or cash deposit', async () => {
    const userId = await fixtures.user({})

    const created = await createDeposit(userId, BANK)

    expect(created).toMatchObject({ link: null })
    expect(createPaymentPage).not.toHaveBeenCalled()
  })

  it.each<[string, DepositRequest]>([
    [
      'a payment below the provider minimum',
      {
        recurringInterval: null,
        gateway: { method: 'visa', amount: PAYREXX_MINIMUM - 1 },
      },
    ],
    [
      "a payment through a method Payrexx doesn't take",
      { recurringInterval: null, gateway: { method: 'iban', amount: 1000 } },
    ],
    [
      "a recurring payment by Alipay, which Payrexx can't save as a token",
      {
        recurringInterval: 6,
        gateway: { method: 'alipay', amount: 6 * MONTHLY_PRICE },
      },
    ],
    [
      "a recurring payment by WeChat Pay, which Payrexx can't save as a token",
      {
        recurringInterval: 6,
        gateway: { method: 'wechat-pay', amount: 6 * MONTHLY_PRICE },
      },
    ],
    [
      'a recurring payment charging more or less than its months cost',
      {
        recurringInterval: 6,
        gateway: { method: 'visa', amount: 3 * MONTHLY_PRICE },
      },
    ],
    [
      'a recurring payment at an interval not offered',
      {
        recurringInterval: 4,
        gateway: { method: 'visa', amount: 4 * MONTHLY_PRICE },
      },
    ],
    [
      'a recurring bank deposit at an interval not offered',
      { recurringInterval: 1 },
    ],
  ])('refuses %s', async (_, request) => {
    const userId = await fixtures.user({})

    expect(await createDeposit(userId, request)).toBe('not_allowed')
  })

  it('lets a user run several recurring deposits, and lists them to cancel', async () => {
    const userId = await fixtures.user({})

    const card = await deposit(userId, RECURRING_CARD)
    const bank = await deposit(userId, { recurringInterval: 3 })

    expect((await listDeposits(userId)).map((d) => d.id).sort()).toEqual(
      [card.id, bank.id].sort(),
    )
  })

  it('lists a deposit through Payrexx apart from a bank or cash one', async () => {
    const userId = await fixtures.user({})

    const card = await deposit(userId, CARD)
    const bank = await deposit(userId, BANK)

    expect(card).toMatchObject({ provider: true, credited: false })
    expect(bank).toMatchObject({ provider: false, credited: false })
    expect(await listDeposits(userId)).toEqual(
      expect.arrayContaining([card, bank]),
    )
  })

  it('lists a deposit nobody paid yet as due the day it was created, and kept by the cleanup for 90 days after, even a recurring one', async () => {
    const userId = await fixtures.user({})
    const today = DateTime.utc()

    await deposit(userId, BANK)
    await deposit(userId, { recurringInterval: 3 })

    const unpaid = expect.objectContaining({
      credited: false,
      dueOn: today.toISODate(),
      expiresOn: today.plus({ days: 90 }).toISODate(),
    })
    expect(await listDeposits(userId)).toEqual([unpaid, unpaid])
  })

  it('keeps no deposit when the payment page fails', async () => {
    const userId = await fixtures.user({})
    vi.mocked(createPaymentPage).mockRejectedValue(new PayrexxError('down'))

    await expect(createDeposit(userId, CARD)).rejects.toThrow(PayrexxError)
    expect(await listDeposits(userId)).toEqual([])
  })
})

describe('the Payrexx webhook', () => {
  it('refuses a delivery whose signature is missing or wrong', async () => {
    const body = webhook(transaction(), null)

    for (const bad of [undefined, 'nonsense', sign(body, 'another-key')]) {
      expect(await handlePayrexxWebhook(body, bad)).toBe(401)
    }
    expect(readTransaction).not.toHaveBeenCalled()
  })

  it("answers a signed delivery it can't read as handled, since Payrexx would only send it again", async () => {
    const body = Buffer.from('not json')

    expect(await handlePayrexxWebhook(body, sign(body))).toBe(200)
  })

  it('answers a delivery about a token Payrexx no longer finds as handled, since we deleted that token', async () => {
    const token = transaction({ status: 'authorized' })
    transactions.delete(token.id)

    expect(await deliver(token, token.id)).toBe(200)
  })

  it.each([
    ["says it can't find it", 404],
    ['refuses for now', 429],
    ["can't be reached", undefined],
  ])(
    'asks Payrexx to send a delivery again when Payrexx %s while we read its transaction',
    async (_, status) => {
      vi.mocked(readTransaction).mockRejectedValue(
        new PayrexxError('failed', status),
      )

      expect(await deliver(transaction())).toBe(500)
    },
  )

  it('credits a payment that arrived, deletes its deposit and forgets when the account signed up', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, CARD)

    expect(await deliver(transaction({ referenceId: transactionId }))).toBe(200)

    expect((await payment(userId)).paidUntil).not.toBeNull()
    expect(await stored(id)).toBeUndefined()
    const [user] = await db
      .select({ createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, userId))
    expect(user!.createdAt).toBeNull()
  })

  it.each([
    'waiting',
    'initiated',
    'authorized',
    'reserved',
    'uncaptured',
    'refund_pending',
    'refunded',
    'partially-refunded',
  ])(
    'changes nothing on a payment Payrexx reports as %s, even when the delivery claims it arrived',
    async (status) => {
      const userId = await fixtures.user({})
      const { id, transactionId } = await deposit(userId, CARD)

      expect(
        await deliver(transaction({ status, referenceId: transactionId })),
      ).toBe(200)

      expect((await payment(userId)).paidUntil).toBeNull()
      expect(await stored(id)).toBeDefined()
      expect(refund).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['a real payment outside production', true, false],
    ['a test payment in production', false, true],
  ])(
    'neither credits, refunds nor deletes anything for %s',
    async (_, takesTest, test) => {
      vi.mocked(takesTestPayments).mockReturnValue(takesTest)
      const userId = await fixtures.user({})
      const { id, transactionId } = await deposit(userId, CARD)

      for (const status of ['confirmed', 'declined', 'chargeback']) {
        expect(
          await deliver(
            transaction({ status, referenceId: transactionId, test }),
            90,
          ),
        ).toBe(200)
      }

      expect((await payment(userId)).paidUntil).toBeNull()
      expect(await stored(id)).toBeDefined()
      expect(refund).not.toHaveBeenCalled()
      expect(deleteToken).not.toHaveBeenCalled()
    },
  )

  it.each(['declined', 'error', 'cancelled', 'expired'])(
    'deletes a deposit and its payment page when its first payment ends as %s',
    async (status) => {
      const userId = await fixtures.user({})
      const { id, transactionId } = await deposit(userId, RECURRING_CARD)
      const { gatewayId } = (await stored(id))!

      expect(
        await deliver(transaction({ status, referenceId: transactionId })),
      ).toBe(200)

      expect(deletePaymentPage).toHaveBeenCalledExactlyOnceWith(gatewayId)
      expect(await stored(id)).toBeUndefined()
      expect(refund).not.toHaveBeenCalled()
    },
  )

  it('deletes the token of a first payment that failed, since no deposit holds it', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, RECURRING_CARD)

    await deliver(
      transaction({ status: 'declined', referenceId: transactionId }),
      90,
    )

    expect(deleteToken).toHaveBeenCalledExactlyOnceWith(90)
  })

  it('keeps a recurring deposit and its token when a renewal charge fails, so the next try charges it again', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await runningCard(userId, 78)

    await deliver(
      transaction({ status: 'declined', referenceId: transactionId }),
      78,
    )

    expect(deleteToken).not.toHaveBeenCalled()
    expect(await stored(id)).toMatchObject({ tokenId: 78 })
  })

  it('keeps a deposit an admin credited when a payment on its abandoned payment page fails later', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)
    await creditManualDeposit(transactionId, RECURRING_CARD.gateway.amount)

    await deliver(
      transaction({ status: 'declined', referenceId: transactionId }),
    )

    expect(await stored(id)).toBeDefined()
  })

  it('neither credits nor refunds a retried delivery of a credited payment', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, CARD)
    const paid = transaction({ referenceId: transactionId })
    await deliver(paid)
    const credited = await payment(userId)

    expect(await deliver(paid)).toBe(200)

    expect(await payment(userId)).toEqual(credited)
    expect(refund).not.toHaveBeenCalled()
  })

  it('credits two simultaneous deliveries of one payment once', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, RECURRING_CARD)
    const paid = transaction({
      referenceId: transactionId,
      amount: RECURRING_CARD.gateway.amount,
    })

    await Promise.all([deliver(paid, 70), deliver(paid, 70)])

    // one credit of 6 months, which rounding can push past midnight
    const { paidUntil } = await payment(userId)
    expect(paidUntil!.getTime()).toBeLessThanOrEqual(
      DateTime.utc().plus({ months: 6, days: 1 }).toMillis(),
    )
  })

  it('neither credits nor refunds a payment made more than 30 days ago, since it may have been handled already', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, CARD)

    expect(
      await deliver(
        transaction({
          referenceId: transactionId,
          time: DateTime.utc().minus({ days: 31 }).toJSDate(),
        }),
      ),
    ).toBe(200)

    expect((await payment(userId)).paidUntil).toBeNull()
    expect(await stored(id)).toBeDefined()
    expect(refund).not.toHaveBeenCalled()
  })

  it('stores the token of a recurring card deposit, forgets its payment page and schedules its next charge', async () => {
    const userId = await fixtures.user({})

    const { id } = await runningCard(userId, 71)

    expect((await payment(userId)).paidUntil).not.toBeNull()
    const today = DateTime.utc()
    expect(await stored(id)).toMatchObject({
      tokenId: 71,
      updatedOn: today.toISODate(),
      nextChargeOn: today.plus({ months: 6 }).toISODate(),
      gatewayId: null,
      chargeTransactionId: null,
    })
  })

  it('reads the token of a first payment from its payment page when the delivery comes without it', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)
    const { gatewayId } = (await stored(id))!
    const paid = transaction({
      referenceId: transactionId,
      amount: RECURRING_CARD.gateway.amount,
    })
    vi.mocked(readPageToken).mockResolvedValue(83)

    await deliver(paid)

    expect(readPageToken).toHaveBeenCalledExactlyOnceWith(gatewayId, paid.id)
    expect(await stored(id)).toMatchObject({ tokenId: 83 })
  })

  it('asks Payrexx to send the delivery of a first payment again when reading its payment page for the token fails', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)
    const paid = transaction({
      referenceId: transactionId,
      amount: RECURRING_CARD.gateway.amount,
    })
    vi.mocked(readPageToken).mockRejectedValueOnce(new PayrexxError('down'))

    expect(await deliver(paid)).toBe(500)
    expect((await payment(userId)).paidUntil).toBeNull()

    vi.mocked(readPageToken).mockResolvedValue(83)
    expect(await deliver(paid)).toBe(200)
    expect(await stored(id)).toMatchObject({ tokenId: 83 })
  })

  it('deletes a recurring deposit paid without a token, since nothing can charge it again', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)

    await deliver(
      transaction({
        referenceId: transactionId,
        amount: RECURRING_CARD.gateway.amount,
      }),
    )

    expect((await payment(userId)).paidUntil).not.toBeNull()
    expect(await stored(id)).toBeUndefined()
  })

  it('deletes the token of a payment when its deposit already holds another', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await runningCard(userId, 81)

    await deliver(
      transaction({
        referenceId: transactionId,
        amount: RECURRING_CARD.gateway.amount,
      }),
      82,
    )

    expect(deleteToken).toHaveBeenCalledExactlyOnceWith(82)
    expect(await stored(id)).toMatchObject({ tokenId: 81 })
  })

  it('credits a renewal of a deposit holding a token, and keeps the token', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await runningCard(userId, 72)
    const afterFirst = (await payment(userId)).paidUntil!

    await deliver(
      transaction({
        referenceId: transactionId,
        amount: RECURRING_CARD.gateway.amount,
      }),
      72,
    )

    expect((await payment(userId)).paidUntil).toEqual(
      DateTime.fromJSDate(afterFirst, { zone: 'utc' })
        .plus({ months: 6 })
        .toJSDate(),
    )
    expect(deleteToken).not.toHaveBeenCalled()
    expect(await stored(id)).toMatchObject({ tokenId: 72 })
  })

  it('deletes the token of a payment that matches no deposit, then refunds it', async () => {
    const paid = transaction({ referenceId: '000000000000000' })

    expect(await deliver(paid, 73)).toBe(200)

    expect(deleteToken).toHaveBeenCalledExactlyOnceWith(73)
    expect(refund).toHaveBeenCalledExactlyOnceWith(paid.id, 600)
    expect(vi.mocked(deleteToken).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(refund).mock.invocationCallOrder[0]!,
    )
  })

  it('refunds no payment whose token Payrexx failed to delete, until a retried delivery deletes it', async () => {
    const paid = transaction({ referenceId: '000000000000000' })
    vi.mocked(deleteToken).mockRejectedValueOnce(new PayrexxError('down'))

    expect(await deliver(paid, 74)).toBe(500)
    expect(refund).not.toHaveBeenCalled()

    expect(await deliver(paid, 74)).toBe(200)
    expect(refund).toHaveBeenCalledExactlyOnceWith(paid.id, 600)
  })

  it('refunds a payment in another currency than CHF', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, CARD)
    const paid = transaction({ referenceId: transactionId, currency: 'EUR' })

    await deliver(paid)

    expect(refund).toHaveBeenCalledWith(paid.id, 600)
    expect((await payment(userId)).paidUntil).toBeNull()
  })

  it('refunds a payment for a deposit cancelled while its payment page was open', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, CARD)
    await cancelDeposit(userId, id)
    const paid = transaction({ referenceId: transactionId })

    await deliver(paid)

    expect(refund).toHaveBeenCalledWith(paid.id, 600)
    expect((await payment(userId)).paidUntil).toBeNull()
  })

  it('refunds only what is left of a payment already refunded in part', async () => {
    const paid = transaction({ referenceId: '000000000000000', refunded: 200 })

    await deliver(paid)

    expect(refund).toHaveBeenCalledExactlyOnceWith(paid.id, 400)
  })

  it('neither credits nor refunds a payment already refunded in full, such as by hand in Payrexx', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, CARD)

    expect(
      await deliver(transaction({ referenceId: transactionId, refunded: 600 })),
    ).toBe(200)

    expect((await payment(userId)).paidUntil).toBeNull()
    expect(refund).not.toHaveBeenCalled()
  })

  it('asks Payrexx to retry when a refund fails, and refunds on the retry', async () => {
    const paid = transaction({ referenceId: '000000000000000' })
    vi.mocked(refund).mockRejectedValueOnce(new PayrexxError('down'))

    expect(await deliver(paid)).toBe(500)
    expect(await deliver(paid)).toBe(200)

    expect(refund).toHaveBeenCalledTimes(2)
  })

  it.each([
    [
      'answers a call Payrexx refuses for good as handled, since a retry would be refused too',
      404,
      200,
    ],
    ['asks Payrexx to retry after a call it refuses for now', 429, 500],
  ])('%s', async (_, status, answer) => {
    vi.mocked(refund).mockRejectedValue(new PayrexxError('refused', status))

    expect(await deliver(transaction({ referenceId: '000000000000000' }))).toBe(
      answer,
    )
  })

  it.each(['chargeback', 'disputed'])(
    'deletes the token and the deposit of a payment Payrexx reports as %s, since the payer took it back, and keeps the credit',
    async (status) => {
      const userId = await fixtures.user({})
      const { id, transactionId } = await runningCard(userId, 75)
      const credited = await payment(userId)

      expect(
        await deliver(transaction({ status, referenceId: transactionId })),
      ).toBe(200)

      expect(deleteToken).toHaveBeenCalledExactlyOnceWith(75)
      expect(await stored(id)).toBeUndefined()
      expect(await payment(userId)).toEqual(credited)
    },
  )

  it('keeps the token and the deposit of a payment we or an admin refunded', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await runningCard(userId, 76)

    // Payrexx makes a refund a transaction of its own, under the same reference
    expect(
      await deliver(
        transaction({
          status: 'refunded',
          referenceId: transactionId,
          amount: -600,
        }),
        76,
      ),
    ).toBe(200)

    expect(deleteToken).not.toHaveBeenCalled()
    expect(await stored(id)).toMatchObject({ tokenId: 76 })
  })
})

describe('crediting', () => {
  async function paidUntilAfter(paidUntil: Date | null, amount: number) {
    const userId = await fixtures.user({ paidUntil })
    const { transactionId } = await deposit(userId, BANK)
    expect(await creditManualDeposit(transactionId, amount)).toBe('credited')
    return payment(userId)
  }

  it.each([
    ['2099-03-15T00:00:00Z', 1, '2099-04-15T00:00:00Z'],
    ['2099-01-31T00:00:00Z', 1, '2099-02-28T00:00:00Z'],
    ['2099-08-31T00:00:00Z', 6, '2100-02-28T00:00:00Z'],
    ['2096-02-29T00:00:00Z', 12, '2097-02-28T00:00:00Z'],
  ])(
    'adds calendar months from %s for %i months, ending on %s',
    async (from, months, to) => {
      const { paidUntil } = await paidUntilAfter(
        new Date(from),
        months * MONTHLY_PRICE,
      )

      expect(paidUntil).toEqual(new Date(to))
    },
  )

  it('adds days for the remainder of a month, at 30 days per month price, rounded down', async () => {
    const { paidUntil } = await paidUntilAfter(
      new Date('2099-03-15T00:00:00Z'),
      MONTHLY_PRICE + (MONTHLY_PRICE * 11) / 20,
    )

    // a month, then 16 days. 11/20 of a month price is worth 16.5 days, rounded down
    expect(paidUntil).toEqual(new Date('2099-05-01T00:00:00Z'))
  })

  it('adds up to MAX_EXTRA_DAYS random days on top of what a payment pays for', async () => {
    // the largest draw randomInt can make
    vi.mocked(randomInt).mockImplementation(((max: number) => max - 1) as never)

    const { paidUntil } = await paidUntilAfter(
      new Date('2099-03-15T00:00:00Z'),
      MONTHLY_PRICE,
    )

    expect(paidUntil).toEqual(
      DateTime.fromISO('2099-04-15T00:00:00Z', { zone: 'utc' })
        .plus({ days: MAX_EXTRA_DAYS })
        .toJSDate(),
    )
  })

  it('counts from now when the paid time has ended, and ends at the next UTC midnight', async () => {
    const before = DateTime.utc()
    const { paidUntil } = await paidUntilAfter(
      new Date('2000-01-01T00:00:00Z'),
      MONTHLY_PRICE / 10,
    )

    // a tenth of a month price is 3 days
    expect(paidUntil).toEqual(
      before.plus({ days: 4 }).startOf('day').toJSDate(),
    )
  })

  it('extends the paid time by any amount, however large', async () => {
    const { paidUntil } = await paidUntilAfter(
      new Date('2099-03-15T00:00:00Z'),
      120 * MONTHLY_PRICE,
    )

    expect(paidUntil).toEqual(new Date('2109-03-15T00:00:00Z'))
  })

  it.each([
    ['ten thousand years', 10000 * 12 * MONTHLY_PRICE],
    ['more than a Date holds', 1e20],
  ])('ends the paid time on 31 December 9999 for %s', async (_, amount) => {
    const { paidUntil } = await paidUntilAfter(null, amount)

    expect(paidUntil).toEqual(new Date('9999-12-31T00:00:00Z'))
  })

  it('keeps a recurring bank deposit, so the next transfer is credited too', async () => {
    const userId = await fixtures.user({
      paidUntil: new Date('2099-03-15T00:00:00Z'),
    })
    const { id, transactionId } = await deposit(userId, {
      recurringInterval: 3,
    })

    await creditManualDeposit(transactionId, 3 * MONTHLY_PRICE)
    await creditManualDeposit(
      transactionId.replace(/(\d{5})/g, '$1 '),
      3 * MONTHLY_PRICE,
    )

    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2099-09-15T00:00:00Z'),
    )
    expect(await stored(id)).toMatchObject({
      updatedOn: DateTime.utc().toISODate(),
      nextChargeOn: null,
    })
  })

  it('lists a recurring bank deposit as credited once its first transfer arrives, with the next transfer due one interval later', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, { recurringInterval: 3 })

    await creditManualDeposit(transactionId, 3 * MONTHLY_PRICE)

    expect(await listDeposits(userId)).toEqual([
      expect.objectContaining({
        credited: true,
        dueOn: DateTime.utc().plus({ months: 3 }).toISODate(),
      }),
    ])
  })

  it('keeps the interval of a recurring bank deposit, however little each transfer pays', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, {
      recurringInterval: 3,
    })
    await db
      .update(deposits)
      .set({ recurringInterval: 1 })
      .where(eq(deposits.id, id))

    await creditManualDeposit(transactionId, MONTHLY_PRICE)

    expect(await stored(id)).toMatchObject({ recurringInterval: 1 })
  })

  it('moves the next charge of a card deposit credited by hand', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await runningCard(userId, 77)
    await db
      .update(deposits)
      .set({
        updatedOn: '2000-01-01',
        nextChargeOn: '2000-07-01',
        chargeTransactionId: 1,
      })
      .where(eq(deposits.id, id))

    await creditManualDeposit(transactionId, 6 * MONTHLY_PRICE)

    const today = DateTime.utc()
    expect(await stored(id)).toMatchObject({
      updatedOn: today.toISODate(),
      nextChargeOn: today.plus({ months: 6 }).toISODate(),
      chargeTransactionId: null,
    })
  })
})

describe('the admin routes', () => {
  it('accept only the admin token', () => {
    expect(adminTokenValid(ADMIN_TOKEN)).toBe(true)
    expect(adminTokenValid('admin-toke')).toBe(false)
    expect(adminTokenValid('')).toBe(false)
  })

  it.each([
    ['no amount', 0],
    ['a negative amount', -600],
  ] as const)('refuse %s', async (_, amount) => {
    const userId = await fixtures.user({})
    const bank = await deposit(userId, BANK)

    expect(await creditManualDeposit(bank.transactionId, amount)).toBe(
      'not_allowed',
    )
    expect((await payment(userId)).paidUntil).toBeNull()
  })
})

describe('cancelling a deposit', () => {
  it('deletes an unpaid deposit and its payment page, so nobody can pay on it any more', async () => {
    const userId = await fixtures.user({})
    const { id } = await deposit(userId, CARD)
    const { gatewayId } = (await stored(id))!

    expect(await cancelDeposit(userId, id)).toBe('cancelled')

    expect(deletePaymentPage).toHaveBeenCalledExactlyOnceWith(gatewayId)
    expect(deleteToken).not.toHaveBeenCalled()
    expect(await stored(id)).toBeUndefined()
  })

  it('deletes the token of a running card deposit', async () => {
    const userId = await fixtures.user({})
    const { id } = await runningCard(userId, 78)

    expect(await cancelDeposit(userId, id)).toBe('cancelled')

    expect(deleteToken).toHaveBeenCalledWith(78)
    expect(await stored(id)).toBeUndefined()
  })

  it('keeps the deposit when Payrexx fails to delete its token', async () => {
    const userId = await fixtures.user({})
    const { id } = await runningCard(userId, 79)
    vi.mocked(deleteToken).mockRejectedValue(new PayrexxError('down'))

    await expect(cancelDeposit(userId, id)).rejects.toThrow(PayrexxError)

    expect(await stored(id)).toBeDefined()
  })

  it('keeps the deposit when Payrexx fails to delete its payment page', async () => {
    const userId = await fixtures.user({})
    const { id } = await deposit(userId, CARD)
    vi.mocked(deletePaymentPage).mockRejectedValue(new PayrexxError('down'))

    await expect(cancelDeposit(userId, id)).rejects.toThrow(PayrexxError)

    expect(await stored(id)).toBeDefined()
  })

  it('deletes the token a first payment gives a deposit while its user cancels it', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)
    let cancelling: ReturnType<typeof cancelDeposit> | undefined
    // the user cancels while the payment is being credited, before its token is stored
    vi.mocked(readPageToken).mockImplementationOnce(async () => {
      cancelling = cancelDeposit(userId, id)
      return 84
    })

    await deliver(
      transaction({
        referenceId: transactionId,
        amount: RECURRING_CARD.gateway.amount,
      }),
    )

    expect(await cancelling).toBe('cancelled')
    expect(deleteToken).toHaveBeenCalledExactlyOnceWith(84)
    expect(await stored(id)).toBeUndefined()
  })

  it('finds no deposit of another user, or one already gone', async () => {
    const userId = await fixtures.user({})
    const { id } = await deposit(userId, BANK)

    expect(await cancelDeposit(await fixtures.user({}), id)).toBe('not_found')
    await cancelDeposit(userId, id)
    expect(await cancelDeposit(userId, id)).toBe('not_found')
  })
})

describe('charging renewals', () => {
  const TOKEN = 80

  /**
   * Run the scheduler as if it were noon UTC on `day`
   */
  async function runOn(day: string) {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(`${day}T12:00:00Z`))
    await chargeDueDeposits()
  }

  /**
   * Create a card deposit for 6 months, last credited on 10 January 2099, so its next charge is due on 10 July 2099. Its account is paid until 20 July 2099
   */
  async function dueCard(fields: Partial<typeof deposits.$inferInsert> = {}) {
    const userId = await fixtures.user({
      paidUntil: new Date('2099-07-20T00:00:00Z'),
    })
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)
    await db
      .update(deposits)
      .set({
        tokenId: TOKEN,
        updatedOn: '2099-01-10',
        nextChargeOn: '2099-07-10',
        // its first payment was credited
        credited: true,
        gatewayId: null,
        ...fields,
      })
      .where(eq(deposits.id, id))
    return { userId, id, transactionId }
  }

  /**
   * Have Payrexx accept every charge, and report its transaction as `status`
   */
  function chargesEnd(status: string) {
    vi.mocked(charge).mockImplementation(
      async ({ transactionId, amount }) =>
        transaction({ status, referenceId: transactionId, amount }).id,
    )
  }

  it('charges a card deposit on its due day and not before, then schedules the next charge', async () => {
    chargesEnd('confirmed')
    const { userId, id, transactionId } = await dueCard()

    await runOn('2099-07-09')
    expect(charge).not.toHaveBeenCalled()

    await runOn('2099-07-10')
    expect(charge).toHaveBeenCalledExactlyOnceWith({
      tokenId: TOKEN,
      amount: 6 * MONTHLY_PRICE,
      transactionId,
    })
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2100-01-20T00:00:00Z'),
    )
    expect(await stored(id)).toMatchObject({
      tokenId: TOKEN,
      updatedOn: '2099-07-10',
      nextChargeOn: '2100-01-10',
      chargeTransactionId: null,
    })
    expect(deleteToken).not.toHaveBeenCalled()
  })

  // a 1-month interval charges less than PAYREXX_MINIMUM. A longer interval does the same after a price drop
  it('charges a card deposit for the shortest offered interval when its own would charge less than the provider minimum, and keeps that interval', async () => {
    chargesEnd('confirmed')
    const { userId, id, transactionId } = await dueCard({
      recurringInterval: 1,
      nextChargeOn: '2099-02-10',
    })

    await runOn('2099-02-10')

    expect(charge).toHaveBeenCalledExactlyOnceWith({
      tokenId: TOKEN,
      amount: RECURRING_INTERVALS[0]! * MONTHLY_PRICE,
      transactionId,
    })
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2099-10-20T00:00:00Z'),
    )
    expect(await stored(id)).toMatchObject({
      recurringInterval: RECURRING_INTERVALS[0],
      nextChargeOn: '2099-05-10',
    })
  })

  it('lists a card deposit with the interval its next charge will use', async () => {
    const { userId } = await dueCard({ recurringInterval: 1 })

    expect(await listDeposits(userId)).toEqual([
      expect.objectContaining({ recurringInterval: RECURRING_INTERVALS[0] }),
    ])
  })

  it('lists a credited card deposit with the day its next charge is due, and the last day the cleanup keeps it', async () => {
    const { userId } = await dueCard()

    expect(await listDeposits(userId)).toEqual([
      expect.objectContaining({
        provider: true,
        credited: true,
        dueOn: '2099-07-10',
        expiresOn: '2099-10-08',
      }),
    ])
  })

  it('charges a deposit once when two runs race for it', async () => {
    chargesEnd('confirmed')
    await dueCard()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2099-07-10T12:00:00Z'))

    await Promise.all([chargeDueDeposits(), chargeDueDeposits()])

    expect(charge).toHaveBeenCalledOnce()
  })

  it('tries a declined charge again 1, 3 and 7 days after the due day, then deletes the token and the deposit', async () => {
    vi.mocked(charge).mockResolvedValue('declined')
    const { id } = await dueCard()

    for (const day of [
      '2099-07-10',
      '2099-07-11',
      '2099-07-12',
      '2099-07-13',
      '2099-07-17',
    ]) {
      await runOn(day)
    }
    expect(charge).toHaveBeenCalledTimes(4)
    expect(await stored(id)).toBeDefined()

    await runOn('2099-07-18')
    expect(charge).toHaveBeenCalledTimes(4)
    expect(deleteToken).toHaveBeenCalledWith(TOKEN)
    expect(await stored(id)).toBeUndefined()
  })

  it('spends one try after a scheduler that was down, then waits for the next retry day', async () => {
    vi.mocked(charge).mockResolvedValue('declined')
    const { id } = await dueCard()

    await runOn('2099-07-15')

    expect(charge).toHaveBeenCalledOnce()
    expect(await stored(id)).toMatchObject({ nextChargeOn: '2099-07-17' })
  })

  it("waits for the next try when Payrexx can't be reached", async () => {
    vi.mocked(charge).mockRejectedValue(new PayrexxError('down'))
    const { id } = await dueCard()

    await runOn('2099-07-10')

    expect(await stored(id)).toMatchObject({
      nextChargeOn: '2099-07-11',
      chargeTransactionId: null,
    })
  })

  it('deletes a deposit whose token is gone, such as one an admin deleted', async () => {
    vi.mocked(charge).mockResolvedValue('token_gone')
    const { id } = await dueCard()

    await runOn('2099-07-10')

    expect(await stored(id)).toBeUndefined()
  })

  it.each(['waiting', 'initiated', 'uncaptured'])(
    'charges no second time while the last charge is %s',
    async (status) => {
      chargesEnd(status)
      const { id } = await dueCard()

      await runOn('2099-07-10')
      await runOn('2099-07-11')

      expect(charge).toHaveBeenCalledOnce()
      expect(await stored(id)).toMatchObject({ nextChargeOn: '2099-07-13' })
    },
  )

  it('charges again when the last charge failed after Payrexx accepted it', async () => {
    chargesEnd('error')
    await dueCard()

    await runOn('2099-07-10')
    await runOn('2099-07-11')

    expect(charge).toHaveBeenCalledTimes(2)
  })

  it('reads a charge again at the next try instead of charging twice, when Payrexx accepted it but failed to say how it ended', async () => {
    chargesEnd('confirmed')
    const { userId, id } = await dueCard()
    vi.mocked(readTransaction).mockRejectedValueOnce(new PayrexxError('down'))

    await runOn('2099-07-10')
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2099-07-20T00:00:00Z'),
    )

    await runOn('2099-07-11')
    expect(charge).toHaveBeenCalledOnce()
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2100-01-20T00:00:00Z'),
    )
    expect(await stored(id)).toMatchObject({ chargeTransactionId: null })
  })

  it('keeps no charge on a deposit whose webhook credited it before the scheduler stored it, so the next renewal charges again', async () => {
    vi.mocked(charge).mockImplementation(async ({ transactionId, amount }) => {
      const charged = transaction({ referenceId: transactionId, amount })
      await deliver(charged, TOKEN)
      return charged.id
    })
    const { id } = await dueCard()

    await runOn('2099-07-10')
    expect(await stored(id)).toMatchObject({
      nextChargeOn: '2100-01-10',
      chargeTransactionId: null,
    })

    await runOn('2100-01-10')
    expect(charge).toHaveBeenCalledTimes(2)
  })

  it('gives up after the last try even while a charge is under way, and refunds that charge if it completes', async () => {
    chargesEnd('waiting')
    const { userId, id } = await dueCard()
    for (const day of [
      '2099-07-10',
      '2099-07-11',
      '2099-07-13',
      '2099-07-17',
      '2099-07-18',
    ]) {
      await runOn(day)
    }

    expect(charge).toHaveBeenCalledOnce()
    expect(deleteToken).toHaveBeenCalledWith(TOKEN)
    expect(await stored(id)).toBeUndefined()

    const charged = [...transactions.values()].at(-1)!
    charged.status = 'confirmed'
    await deliver(charged, TOKEN)
    expect(refund).toHaveBeenCalledWith(charged.id, 6 * MONTHLY_PRICE)
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2099-07-20T00:00:00Z'),
    )
  })

  it('credits a last charge that arrived but whose webhook never came, without charging again', async () => {
    const { userId, id, transactionId } = await dueCard({
      nextChargeOn: '2099-07-11',
    })
    const lastCharge = transaction({
      referenceId: transactionId,
      amount: 6 * MONTHLY_PRICE,
      time: new Date('2099-07-10T12:00:00Z'),
    })
    await db
      .update(deposits)
      .set({ chargeTransactionId: lastCharge.id })
      .where(eq(deposits.id, id))

    await runOn('2099-07-11')

    expect(charge).not.toHaveBeenCalled()
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2100-01-20T00:00:00Z'),
    )
    expect(await stored(id)).toMatchObject({ nextChargeOn: '2100-01-11' })
  })

  it('deletes the token and the deposit of a charge refunded in full before we credited it, and charges nothing more', async () => {
    const { userId, id, transactionId } = await dueCard({
      nextChargeOn: '2099-07-11',
    })
    const lastCharge = transaction({
      referenceId: transactionId,
      amount: 6 * MONTHLY_PRICE,
      refunded: 6 * MONTHLY_PRICE,
      time: new Date('2099-07-10T12:00:00Z'),
    })
    await db
      .update(deposits)
      .set({ chargeTransactionId: lastCharge.id })
      .where(eq(deposits.id, id))

    await runOn('2099-07-11')

    expect(charge).not.toHaveBeenCalled()
    expect(deleteToken).toHaveBeenCalledExactlyOnceWith(TOKEN)
    expect(await stored(id)).toBeUndefined()
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2099-07-20T00:00:00Z'),
    )
  })

  it('credits a charge once when its webhook arrives after the scheduler credited it', async () => {
    chargesEnd('confirmed')
    const { userId } = await dueCard()
    await runOn('2099-07-10')
    const credited = await payment(userId)
    const [charged] = [...transactions.values()]

    expect(await deliver(charged!, TOKEN)).toBe(200)

    expect(await payment(userId)).toEqual(credited)
    expect(refund).not.toHaveBeenCalled()
  })
})
