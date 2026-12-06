import { eq } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { generateKeyPairSync, randomInt, randomUUID, sign } from 'node:crypto'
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
  POSTFINANCE_MINIMUM,
  RECURRING_INTERVALS,
} from '../lib/shared'
import { MAX_EXTRA_DAYS } from '../lib/paidUntil'
import { createFixtures, type Fixtures } from '../sync/tables/fixtures'
import {
  adminTokenValid,
  cancelDeposit,
  chargeDueDeposits,
  createDeposit,
  creditManualDeposit,
  handlePostFinanceWebhook,
  listDeposits,
  type DepositRequest,
  type DepositView,
} from './deposits.service'
import {
  createCharge,
  createPaymentPage,
  deleteToken,
  PostFinanceError,
  processCharge,
  readRefund,
  readTransaction,
  refund,
  webhookKey,
  type PostFinanceTransaction,
} from './postfinance'

// runs the deposits against Postgres, with every PostFinance call replaced
// each test commits and deletes what it wrote

vi.mock('./postfinance', async (importOriginal) => {
  const { PostFinanceError } =
    await importOriginal<typeof import('./postfinance')>()
  return {
    PostFinanceError,
    postFinanceConfigured: vi.fn(() => true),
    createPaymentPage: vi.fn(),
    readTransaction: vi.fn(),
    createCharge: vi.fn(),
    processCharge: vi.fn(),
    refund: vi.fn(),
    deleteToken: vi.fn(),
    readRefund: vi.fn(),
    webhookKey: vi.fn(),
  }
})

// the extra days a payment adds are random. we draw none, unless a test asks for its own
vi.mock('node:crypto', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:crypto')>()),
  randomInt: vi.fn(),
}))

const ADMIN_TOKEN = 'admin-token'

vi.mock('./secrets', () => ({
  PostFinanceSpaceId: () => '1',
  PostFinanceUserId: () => '2',
  PostFinanceAuthKey: () => 'a2V5',
  AdminToken: () => ADMIN_TOKEN,
}))

const CARD = {
  recurringInterval: null,
  gateway: { method: 'card', amount: 600 },
} as const
const RECURRING_CARD = {
  recurringInterval: 6,
  gateway: { method: 'card', amount: 6 * MONTHLY_PRICE },
} as const
const BANK = { recurringInterval: null } as const

// PostFinance signs its webhooks with a key we fetch by its id. the test signs with a key pair of its own
const signingKeys = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const KEY_ID = randomUUID()

let fixtures: Fixtures

/**
 * The transactions PostFinance holds, as `readTransaction` returns them
 */
const transactions = new Map<number, PostFinanceTransaction>()
let transactionIds = 5000

beforeEach(async () => {
  fixtures = createFixtures()
  vi.mocked(createPaymentPage).mockImplementation(
    async ({ transactionId }) => ({
      id: transaction({ state: 'PENDING', merchantReference: transactionId })
        .id,
      link: `https://pay.example/${transactionId}`,
    }),
  )
  vi.mocked(readTransaction).mockImplementation(async (id) => {
    const found = transactions.get(id)
    if (!found) {
      throw new PostFinanceError('not found', 404)
    }
    return found
  })
  vi.mocked(webhookKey).mockImplementation(async (keyId) => {
    if (keyId !== KEY_ID) {
      throw new PostFinanceError('not found', 404)
    }
    return signingKeys.publicKey
  })
  vi.mocked(refund).mockResolvedValue()
  vi.mocked(deleteToken).mockResolvedValue()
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
    .select({ paidUntil: users.paidUntil, lifetime: users.lifetime })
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
 * Store a transaction in the fake PostFinance, fulfilled for 6.- in CHF unless `fields` say otherwise
 */
function transaction(
  fields: Partial<PostFinanceTransaction> = {},
): PostFinanceTransaction {
  const created: PostFinanceTransaction = {
    id: ++transactionIds,
    state: 'FULFILL',
    merchantReference: '',
    currency: 'CHF',
    amount: 600,
    tokenId: null,
    completedOn: new Date(),
    ...fields,
  }
  transactions.set(created.id, created)
  return created
}

/**
 * Build a webhook delivery in the shape PostFinance sends, signed with the test's key
 */
function webhook(entity: string, entityId: number) {
  const body = Buffer.from(
    JSON.stringify({
      eventId: entityId,
      entityId,
      listenerEntityId: 1472041829003,
      listenerEntityTechnicalName: entity,
      spaceId: 1,
      webhookListenerId: 1,
      timestamp: new Date().toISOString(),
      // the delivery's state is never trusted, so it always claims a payment
      state: entity === 'Refund' ? 'SUCCESSFUL' : 'FULFILL',
    }),
  )
  const signature = sign('sha256', body, signingKeys.privateKey).toString(
    'base64',
  )
  return {
    body,
    header: `algorithm=SHA256withECDSA, keyId=${KEY_ID}, signature=${signature}`,
  }
}

/**
 * Mark the payment page transaction of the deposit `transactionId` as failed. PostFinance does this when the payer cancels
 */
function failPage(transactionId: string): PostFinanceTransaction {
  const page = [...transactions.values()].find(
    (found) =>
      found.merchantReference === transactionId && found.state === 'PENDING',
  )!
  page.state = 'FAILED'
  return page
}

async function deliver(paid: PostFinanceTransaction) {
  const { body, header } = webhook('Transaction', paid.id)
  return handlePostFinanceWebhook(body, header)
}

/**
 * Pay the first charge of a recurring card deposit, which stores `tokenId` on it
 */
async function runningCard(userId: string, tokenId: number) {
  const created = await deposit(userId, RECURRING_CARD)
  await deliver(
    transaction({
      merchantReference: created.transactionId,
      amount: RECURRING_CARD.gateway.amount,
      tokenId,
    }),
  )
  return created
}

describe('creating a deposit', () => {
  it('gives a deposit through PostFinance a 15-digit transaction id and the link of its payment page', async () => {
    const userId = await fixtures.user({})

    const created = await createDeposit(userId, {
      recurringInterval: null,
      gateway: { method: 'twint', amount: 1200 },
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
      method: 'twint',
      transactionId: created.deposit.transactionId,
      recurring: false,
    })
  })

  it('asks PostFinance for a token on a recurring card deposit', async () => {
    const userId = await fixtures.user({})

    await deposit(userId, RECURRING_CARD)

    expect(createPaymentPage).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 6 * MONTHLY_PRICE, recurring: true }),
    )
  })

  it('calls PostFinance for no bank or cash deposit', async () => {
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
        gateway: { method: 'card', amount: POSTFINANCE_MINIMUM - 1 },
      },
    ],
    [
      "a payment through a method PostFinance doesn't take",
      { recurringInterval: null, gateway: { method: 'iban', amount: 1000 } },
    ],
    [
      "a recurring payment by TWINT, whose token can't be charged",
      {
        recurringInterval: 6,
        gateway: { method: 'twint', amount: 6 * MONTHLY_PRICE },
      },
    ],
    [
      'a recurring payment charging more or less than its months cost',
      {
        recurringInterval: 6,
        gateway: { method: 'card', amount: 3 * MONTHLY_PRICE },
      },
    ],
    [
      'a recurring payment at an interval not offered',
      {
        recurringInterval: 4,
        gateway: { method: 'card', amount: 4 * MONTHLY_PRICE },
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

  it('refuses any deposit on a lifetime account', async () => {
    const userId = await fixtures.user({ lifetime: true })

    expect(await createDeposit(userId, BANK)).toBe('lifetime')
    expect(await createDeposit(userId, CARD)).toBe('lifetime')
    expect(await listDeposits(userId)).toEqual([])
  })

  it('lets a user run several recurring deposits, and lists them to cancel', async () => {
    const userId = await fixtures.user({})

    const card = await deposit(userId, RECURRING_CARD)
    const bank = await deposit(userId, { recurringInterval: 3 })

    expect((await listDeposits(userId)).map((d) => d.id).sort()).toEqual(
      [card.id, bank.id].sort(),
    )
  })

  it('lists a deposit through PostFinance apart from a bank or cash one', async () => {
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
    vi.mocked(createPaymentPage).mockRejectedValue(new PostFinanceError('down'))

    await expect(createDeposit(userId, CARD)).rejects.toThrow(PostFinanceError)
    expect(await listDeposits(userId)).toEqual([])
  })
})

describe('the PostFinance webhook', () => {
  it('refuses a delivery whose signature is missing, malformed or wrong', async () => {
    const { body, header } = webhook('Transaction', transaction().id)
    const other = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
    const forged = sign('sha256', body, other.privateKey).toString('base64')

    for (const bad of [
      undefined,
      'nonsense',
      header.replace('SHA256withECDSA', 'SHA1withECDSA'),
      header.replace(KEY_ID, '../../payment/tokens'),
      header.replace(/signature=.*/, `signature=${forged}`),
    ]) {
      expect(await handlePostFinanceWebhook(body, bad)).toBe(401)
    }
    expect(readTransaction).not.toHaveBeenCalled()
  })

  it("asks PostFinance to retry when the signing key can't be fetched", async () => {
    vi.mocked(webhookKey).mockRejectedValue(new PostFinanceError('down'))

    expect(await deliver(transaction())).toBe(500)
  })

  it('ignores a delivery about another entity', async () => {
    const { body, header } = webhook('Token', transaction().id)

    expect(await handlePostFinanceWebhook(body, header)).toBe(200)
    expect(readTransaction).not.toHaveBeenCalled()
  })

  it("answers a signed delivery it can't read as handled, since PostFinance would only send it again", async () => {
    const body = Buffer.from('not json')
    const signature = sign('sha256', body, signingKeys.privateKey).toString(
      'base64',
    )

    expect(
      await handlePostFinanceWebhook(
        body,
        `algorithm=SHA256withECDSA, keyId=${KEY_ID}, signature=${signature}`,
      ),
    ).toBe(200)
  })

  it('credits a fulfilled payment, deletes its deposit and forgets when the account signed up', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, CARD)

    expect(
      await deliver(transaction({ merchantReference: transactionId })),
    ).toBe(200)

    expect((await payment(userId)).paidUntil).not.toBeNull()
    expect(await stored(id)).toBeUndefined()
    const [user] = await db
      .select({ createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, userId))
    expect(user!.createdAt).toBeNull()
  })

  it.each(['PROCESSING', 'AUTHORIZED', 'COMPLETED', 'DECLINE', 'VOIDED'])(
    'changes nothing on a payment PostFinance reports as %s, whatever the delivery says',
    async (state) => {
      const userId = await fixtures.user({})
      const { id, transactionId } = await deposit(userId, CARD)

      expect(
        await deliver(transaction({ state, merchantReference: transactionId })),
      ).toBe(200)

      expect((await payment(userId)).paidUntil).toBeNull()
      expect(await stored(id)).toBeDefined()
      expect(refund).not.toHaveBeenCalled()
    },
  )

  it('deletes a deposit when its payment page fails, such as when the payer cancels', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)

    expect(await deliver(failPage(transactionId))).toBe(200)

    expect(await stored(id)).toBeUndefined()
    expect(refund).not.toHaveBeenCalled()
  })

  it('keeps a recurring card deposit when a renewal charge fails, so the next try charges it again', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await runningCard(userId, 78)
    const charge = transaction({
      state: 'FAILED',
      merchantReference: transactionId,
      tokenId: 78,
    })
    await db
      .update(deposits)
      .set({ chargeTransactionId: charge.id })
      .where(eq(deposits.id, id))

    await deliver(charge)

    expect(await stored(id)).toMatchObject({ tokenId: 78 })
  })

  it('keeps a deposit an admin credited when its abandoned payment page fails later', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)
    await creditManualDeposit(transactionId, RECURRING_CARD.gateway.amount)

    await deliver(failPage(transactionId))

    expect(await stored(id)).toBeDefined()
  })

  it('neither credits nor refunds a retried delivery of a credited payment', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, CARD)
    const paid = transaction({ merchantReference: transactionId })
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
      merchantReference: transactionId,
      amount: RECURRING_CARD.gateway.amount,
      tokenId: 70,
    })

    await Promise.all([deliver(paid), deliver(paid)])

    // one credit of 6 months, which rounding can push past midnight
    const { paidUntil } = await payment(userId)
    expect(paidUntil!.getTime()).toBeLessThanOrEqual(
      DateTime.utc().plus({ months: 6, days: 1 }).toMillis(),
    )
  })

  it('neither credits nor refunds a payment completed more than 30 days ago, since it may have been handled already', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, CARD)

    expect(
      await deliver(
        transaction({
          merchantReference: transactionId,
          completedOn: DateTime.utc().minus({ days: 31 }).toJSDate(),
        }),
      ),
    ).toBe(200)

    expect((await payment(userId)).paidUntil).toBeNull()
    expect(await stored(id)).toBeDefined()
    expect(refund).not.toHaveBeenCalled()
  })

  it('stores the token of a recurring card deposit, and schedules its next charge', async () => {
    const userId = await fixtures.user({})

    const { id } = await runningCard(userId, 71)

    expect((await payment(userId)).paidUntil).not.toBeNull()
    const today = DateTime.utc()
    expect(await stored(id)).toMatchObject({
      tokenId: 71,
      updatedOn: today.toISODate(),
      nextChargeOn: today.plus({ months: 6 }).toISODate(),
      chargeTransactionId: null,
    })
  })

  it('deletes a recurring deposit paid without a token, since nothing can charge it again', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, RECURRING_CARD)

    await deliver(
      transaction({
        merchantReference: transactionId,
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
        merchantReference: transactionId,
        amount: RECURRING_CARD.gateway.amount,
        tokenId: 82,
      }),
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
        merchantReference: transactionId,
        amount: RECURRING_CARD.gateway.amount,
        tokenId: 72,
      }),
    )

    expect((await payment(userId)).paidUntil).toEqual(
      DateTime.fromJSDate(afterFirst, { zone: 'utc' })
        .plus({ months: 6 })
        .toJSDate(),
    )
    expect(await stored(id)).toMatchObject({ tokenId: 72 })
  })

  it('refunds a payment that matches no deposit, and deletes its token', async () => {
    const paid = transaction({
      merchantReference: '000000000000000',
      tokenId: 73,
    })

    expect(await deliver(paid)).toBe(200)

    expect(refund).toHaveBeenCalledWith(paid.id, 600)
    expect(deleteToken).toHaveBeenCalledWith(73)
  })

  it('refunds a payment in another currency than CHF', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, CARD)
    const paid = transaction({
      merchantReference: transactionId,
      currency: 'EUR',
    })

    await deliver(paid)

    expect(refund).toHaveBeenCalledWith(paid.id, 600)
    expect((await payment(userId)).paidUntil).toBeNull()
  })

  it('refunds a payment for a lifetime account, and deletes its token', async () => {
    const userId = await fixtures.user({})
    const { transactionId } = await deposit(userId, RECURRING_CARD)
    // an admin gave the account lifetime while its payment page was open
    await db.update(users).set({ lifetime: true }).where(eq(users.id, userId))
    const paid = transaction({
      merchantReference: transactionId,
      amount: RECURRING_CARD.gateway.amount,
      tokenId: 74,
    })

    expect(await deliver(paid)).toBe(200)

    expect(refund).toHaveBeenCalledWith(paid.id, RECURRING_CARD.gateway.amount)
    expect(deleteToken).toHaveBeenCalledWith(74)
    expect(await payment(userId)).toEqual({ paidUntil: null, lifetime: true })
  })

  it('refunds a payment for a deposit cancelled while its payment page was open', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, CARD)
    await cancelDeposit(userId, id)
    const paid = transaction({ merchantReference: transactionId })

    await deliver(paid)

    expect(refund).toHaveBeenCalledWith(paid.id, 600)
    expect((await payment(userId)).paidUntil).toBeNull()
  })

  it('asks PostFinance to retry when a refund fails, and refunds on the retry', async () => {
    const paid = transaction({ merchantReference: '000000000000000' })
    vi.mocked(refund).mockRejectedValueOnce(new PostFinanceError('down'))

    expect(await deliver(paid)).toBe(500)
    expect(await deliver(paid)).toBe(200)

    expect(refund).toHaveBeenCalledTimes(2)
  })

  it.each([
    [
      'answers a permanent PostFinance error as handled, so PostFinance keeps its listener',
      404,
      200,
    ],
    ['asks PostFinance to retry after a temporary PostFinance error', 429, 500],
  ])('%s', async (_, status, answer) => {
    vi.mocked(readTransaction).mockRejectedValue(
      new PostFinanceError('refused', status),
    )

    expect(await deliver(transaction())).toBe(answer)
  })

  describe('a refund', () => {
    async function deliverRefund(type: string, refunded: number) {
      vi.mocked(readRefund).mockResolvedValue({ type, transactionId: refunded })
      const { body, header } = webhook('Refund', 9000)
      return handlePostFinanceWebhook(body, header)
    }

    it.each(['CUSTOMER_INITIATED_AUTOMATIC', 'CUSTOMER_INITIATED_MANUAL'])(
      'of type %s deletes the token and the deposit holding it, and keeps the credit',
      async (type) => {
        const userId = await fixtures.user({})
        const { id, transactionId } = await deposit(userId, RECURRING_CARD)
        const paid = transaction({
          merchantReference: transactionId,
          amount: RECURRING_CARD.gateway.amount,
          tokenId: 75,
        })
        await deliver(paid)
        const credited = await payment(userId)

        expect(await deliverRefund(type, paid.id)).toBe(200)

        expect(deleteToken).toHaveBeenCalledWith(75)
        expect(await stored(id)).toBeUndefined()
        expect(await payment(userId)).toEqual(credited)
      },
    )

    it('changes nothing when we or an admin made it', async () => {
      const userId = await fixtures.user({})
      const { id, transactionId } = await runningCard(userId, 76)
      const renewal = transaction({
        merchantReference: transactionId,
        tokenId: 76,
      })

      expect(await deliverRefund('MERCHANT_INITIATED_ONLINE', renewal.id)).toBe(
        200,
      )

      expect(deleteToken).not.toHaveBeenCalled()
      expect(await stored(id)).toMatchObject({ tokenId: 76 })
    })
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

  it('refuses to credit a lifetime account, so the admin returns the payment', async () => {
    const userId = await fixtures.user({})
    const { id, transactionId } = await deposit(userId, BANK)
    await db.update(users).set({ lifetime: true }).where(eq(users.id, userId))

    expect(await creditManualDeposit(transactionId, 2500)).toBe('lifetime')

    expect(await payment(userId)).toEqual({ paidUntil: null, lifetime: true })
    expect(await stored(id)).toBeDefined()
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
  it('deletes an unpaid deposit without asking PostFinance', async () => {
    const userId = await fixtures.user({})
    const { id } = await deposit(userId, CARD)

    expect(await cancelDeposit(userId, id)).toBe('cancelled')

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

  it('keeps the deposit when PostFinance fails to delete its token', async () => {
    const userId = await fixtures.user({})
    const { id } = await runningCard(userId, 79)
    vi.mocked(deleteToken).mockRejectedValue(new PostFinanceError('down'))

    await expect(cancelDeposit(userId, id)).rejects.toThrow(PostFinanceError)

    expect(await stored(id)).toBeDefined()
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
        chargeTransactionId: null,
        ...fields,
      })
      .where(eq(deposits.id, id))
    return { userId, id, transactionId }
  }

  /**
   * Have PostFinance answer every charge with a transaction in `state`
   */
  function chargesEnd(state: string) {
    vi.mocked(createCharge).mockImplementation(
      async ({ transactionId, amount }) =>
        transaction({
          state,
          merchantReference: transactionId,
          amount,
          tokenId: TOKEN,
        }).id,
    )
    vi.mocked(processCharge).mockImplementation(async (id) =>
      transactions.get(id)!,
    )
  }

  it('charges a card deposit on its due day and not before, then schedules the next charge', async () => {
    chargesEnd('FULFILL')
    const { userId, id, transactionId } = await dueCard()

    await runOn('2099-07-09')
    expect(createCharge).not.toHaveBeenCalled()

    await runOn('2099-07-10')
    expect(createCharge).toHaveBeenCalledExactlyOnceWith({
      tokenId: TOKEN,
      amount: 6 * MONTHLY_PRICE,
      transactionId,
    })
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2100-01-20T00:00:00Z'),
    )
    expect(await stored(id)).toMatchObject({
      updatedOn: '2099-07-10',
      nextChargeOn: '2100-01-10',
      chargeTransactionId: null,
    })
  })

  // a 1-month interval charges less than POSTFINANCE_MINIMUM. A longer interval does the same after a price drop
  it('charges a card deposit for the shortest offered interval when its own would charge less than the provider minimum, and keeps that interval', async () => {
    chargesEnd('FULFILL')
    const { userId, id, transactionId } = await dueCard({
      recurringInterval: 1,
      nextChargeOn: '2099-02-10',
    })

    await runOn('2099-02-10')

    expect(createCharge).toHaveBeenCalledExactlyOnceWith({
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
    chargesEnd('FULFILL')
    await dueCard()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2099-07-10T12:00:00Z'))

    await Promise.all([chargeDueDeposits(), chargeDueDeposits()])

    expect(createCharge).toHaveBeenCalledOnce()
  })

  it('tries again 1, 3 and 7 days after the due day, then deletes the token and the deposit', async () => {
    chargesEnd('FAILED')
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
    expect(createCharge).toHaveBeenCalledTimes(4)
    expect(await stored(id)).toBeDefined()

    await runOn('2099-07-18')
    expect(createCharge).toHaveBeenCalledTimes(4)
    expect(deleteToken).toHaveBeenCalledWith(TOKEN)
    expect(await stored(id)).toBeUndefined()
  })

  it('spends one try after a scheduler that was down, then waits for the next retry day', async () => {
    chargesEnd('FAILED')
    const { id } = await dueCard()

    await runOn('2099-07-15')

    expect(createCharge).toHaveBeenCalledOnce()
    expect(await stored(id)).toMatchObject({ nextChargeOn: '2099-07-17' })
  })

  it("waits for the next try when PostFinance can't be reached", async () => {
    vi.mocked(createCharge).mockRejectedValue(new PostFinanceError('down'))
    const { id } = await dueCard()

    await runOn('2099-07-10')

    expect(await stored(id)).toMatchObject({
      nextChargeOn: '2099-07-11',
      chargeTransactionId: null,
    })
  })

  it('deletes a deposit whose token is gone, such as one an admin deleted', async () => {
    vi.mocked(createCharge).mockResolvedValue('token_gone')
    const { id } = await dueCard()

    await runOn('2099-07-10')

    expect(await stored(id)).toBeUndefined()
  })

  it('never charges a lifetime account, and deletes its token and deposit', async () => {
    chargesEnd('FULFILL')
    const { userId, id } = await dueCard()
    await db.update(users).set({ lifetime: true }).where(eq(users.id, userId))

    await runOn('2099-07-10')

    expect(createCharge).not.toHaveBeenCalled()
    expect(deleteToken).toHaveBeenCalledWith(TOKEN)
    expect(await stored(id)).toBeUndefined()
  })

  it.each(['CONFIRMED', 'PROCESSING', 'AUTHORIZED', 'COMPLETED'])(
    'charges no second time while the last charge is %s',
    async (state) => {
      chargesEnd(state)
      const { id } = await dueCard()

      await runOn('2099-07-10')
      await runOn('2099-07-11')

      expect(createCharge).toHaveBeenCalledOnce()
      expect(await stored(id)).toMatchObject({ nextChargeOn: '2099-07-13' })
    },
  )

  it('gives up after the last try even while a charge is under way, and refunds that charge if it completes', async () => {
    chargesEnd('PROCESSING')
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

    expect(createCharge).toHaveBeenCalledOnce()
    expect(deleteToken).toHaveBeenCalledWith(TOKEN)
    expect(await stored(id)).toBeUndefined()

    const charge = [...transactions.values()].at(-1)!
    charge.state = 'FULFILL'
    await deliver(charge)
    expect(refund).toHaveBeenCalledWith(charge.id, 6 * MONTHLY_PRICE)
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2099-07-20T00:00:00Z'),
    )
  })

  it('credits a fulfilled last charge whose webhook never came, without charging again', async () => {
    const { userId, id, transactionId } = await dueCard({
      nextChargeOn: '2099-07-11',
    })
    const lastCharge = transaction({
      merchantReference: transactionId,
      amount: 6 * MONTHLY_PRICE,
      tokenId: TOKEN,
      completedOn: new Date('2099-07-10T12:00:00Z'),
    })
    await db
      .update(deposits)
      .set({ chargeTransactionId: lastCharge.id })
      .where(eq(deposits.id, id))

    await runOn('2099-07-11')

    expect(createCharge).not.toHaveBeenCalled()
    expect((await payment(userId)).paidUntil).toEqual(
      new Date('2100-01-20T00:00:00Z'),
    )
    expect(await stored(id)).toMatchObject({ nextChargeOn: '2100-01-11' })
  })

  it('credits a charge once when its webhook arrives after the scheduler credited it', async () => {
    chargesEnd('FULFILL')
    const { userId } = await dueCard()
    await runOn('2099-07-10')
    const credited = await payment(userId)
    const [charge] = [...transactions.values()]

    expect(await deliver(charge!)).toBe(200)

    expect(await payment(userId)).toEqual(credited)
    expect(refund).not.toHaveBeenCalled()
  })
})
