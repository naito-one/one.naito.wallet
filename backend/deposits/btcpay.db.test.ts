import { eq, inArray } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { createHmac, randomInt, randomUUID } from 'node:crypto'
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
import { btcpayInvoices, deposits, users } from '../db/schema'
import { paidTime } from '../lib/shared'
import { countFailure } from '../stats/stats.service'
import { createFixtures, type Fixtures } from '../sync/tables/fixtures'
import {
  BTCPayError,
  createInvoice,
  invalidateInvoice,
  readInvoice,
  type BTCPayInvoice,
} from './btcpay'
import {
  cancelDeposit,
  createDeposit,
  handleBTCPayWebhook,
  listDeposits,
  settleOpenInvoices,
} from './deposits.service'

// runs the BTCPay deposits against Postgres, with every BTCPay call replaced
// each test commits and deletes what it wrote

vi.mock('./btcpay', async (importOriginal) => {
  const { BTCPayError } = await importOriginal<typeof import('./btcpay')>()
  return {
    BTCPayError,
    btcpayConfigured: vi.fn(() => true),
    createInvoice: vi.fn(),
    readInvoice: vi.fn(),
    invalidateInvoice: vi.fn(),
    checkoutLink: (id: string) => `https://btcpay.example/i/${id}`,
  }
})

vi.mock('../stats/stats.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../stats/stats.service')>()),
  countFailure: vi.fn(),
}))

vi.mock('./postfinance', () => ({
  postFinanceConfigured: vi.fn(() => true),
  deleteToken: vi.fn(),
}))

// the extra days a payment adds are random. we draw none
vi.mock('node:crypto', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:crypto')>()),
  randomInt: vi.fn(),
}))

const WEBHOOK_SECRET = 'webhook-secret'

vi.mock('./secrets', () => ({
  BTCPayWebhookSecret: () => WEBHOOK_SECRET,
  AdminToken: () => 'admin-token',
}))

const BITCOIN = {
  recurringInterval: null,
  gateway: { method: 'btcpay', amount: 1200 },
} as const

let fixtures: Fixtures

/**
 * The invoices BTCPay holds, as `readInvoice` returns them
 */
const invoices = new Map<string, BTCPayInvoice>()

beforeEach(() => {
  fixtures = createFixtures()
  vi.mocked(createInvoice).mockImplementation(async () => {
    const id = randomUUID()
    invoices.set(id, {
      id,
      status: 'New',
      settled: 0,
      processing: false,
      monitoringEnd: DateTime.utc().plus({ days: 1 }).toJSDate(),
    })
    return { id, link: `https://btcpay.example/i/${id}` }
  })
  vi.mocked(readInvoice).mockImplementation(async (id) => {
    const found = invoices.get(id)
    if (!found) {
      throw new BTCPayError('not found', 404)
    }
    return { ...found }
  })
  vi.mocked(invalidateInvoice).mockResolvedValue()
  vi.mocked(randomInt).mockReturnValue(0 as never)
})

afterEach(async () => {
  vi.clearAllMocks()
  vi.restoreAllMocks()
  await db
    .delete(btcpayInvoices)
    .where(inArray(btcpayInvoices.id, [...invoices.keys()]))
  invoices.clear()
  await fixtures.cleanup()
})

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

async function paidUntil(userId: string) {
  const [user] = await db
    .select({ paidUntil: users.paidUntil })
    .from(users)
    .where(eq(users.id, userId))
  return user!.paidUntil
}

/**
 * The end of the paid time a payment of `amount` centimes gives an account that never paid, with no random days
 */
function paidFor(amount: number) {
  return DateTime.utc()
    .plus(paidTime(amount))
    .startOf('day')
    .plus({ days: 1 })
    .toJSDate()
}

/**
 * Create a Bitcoin deposit, and return it with its invoice
 */
async function bitcoinDeposit(userId: string) {
  const created = await createDeposit(userId, BITCOIN)
  if (typeof created === 'string') {
    throw new Error(`Expected a deposit, got ${created}`)
  }
  const [row] = await db
    .select({ invoiceId: deposits.invoiceId })
    .from(deposits)
    .where(eq(deposits.id, created.deposit.id))
  return { ...created, invoice: invoices.get(row!.invoiceId!)! }
}

async function stored(id: string) {
  const [row] = await db.select().from(deposits).where(eq(deposits.id, id))
  return row
}

/**
 * Build a webhook delivery in the shape BTCPay sends, signed with the store's webhook secret
 */
function webhook(invoiceId: string, type = 'InvoiceSettled') {
  const body = Buffer.from(
    JSON.stringify({
      deliveryId: randomUUID(),
      webhookId: 'webhook',
      isRedelivery: false,
      type,
      timestamp: Math.floor(Date.now() / 1000),
      storeId: 'store',
      invoiceId,
      metadata: {},
    }),
  )
  const signature = createHmac('sha256', WEBHOOK_SECRET)
    .update(body)
    .digest('hex')
  return { body, header: `sha256=${signature}` }
}

async function deliver(invoice: BTCPayInvoice, type?: string) {
  const { body, header } = webhook(invoice.id, type)
  return handleBTCPayWebhook(body, header)
}

/**
 * Make BTCPay stop watching `invoice`, as it does a day after the invoice expires
 */
function stopWatching(invoice: BTCPayInvoice) {
  invoice.monitoringEnd = DateTime.utc().minus({ minutes: 1 }).toJSDate()
}

describe('creating a Bitcoin deposit', () => {
  it('creates an invoice for the amount, and lists the deposit as paid through a provider with its checkout page', async () => {
    const userId = await fixtures.user({})

    const created = await bitcoinDeposit(userId)

    expect(createInvoice).toHaveBeenCalledWith(1200)
    expect(created.link).toBe(`https://btcpay.example/i/${created.invoice.id}`)
    expect(created.deposit).toMatchObject({
      provider: true,
      credited: false,
      link: created.link,
    })
    expect(await listDeposits(userId)).toEqual([created.deposit])
  })

  it('keeps no deposit when BTCPay fails to create the invoice', async () => {
    const userId = await fixtures.user({})
    vi.mocked(createInvoice).mockRejectedValue(new BTCPayError('down'))

    await expect(createDeposit(userId, BITCOIN)).rejects.toThrow(BTCPayError)
    expect(await listDeposits(userId)).toEqual([])
  })
})

describe('the BTCPay webhook', () => {
  it('refuses a delivery whose signature is missing or wrong', async () => {
    const { body, header } = webhook(randomUUID())

    for (const bad of [
      undefined,
      'nonsense',
      header.replace('sha256=', 'sha1='),
      `sha256=${createHmac('sha256', 'other').update(body).digest('hex')}`,
    ]) {
      expect(await handleBTCPayWebhook(body, bad)).toBe(401)
    }
    expect(readInvoice).not.toHaveBeenCalled()
  })

  it('credits the confirmed payments of a settled invoice, overpayment included, and deletes its deposit', async () => {
    const userId = await fixtures.user({})
    const { deposit, invoice } = await bitcoinDeposit(userId)
    Object.assign(invoice, { status: 'Settled', settled: 1500 })

    expect(await deliver(invoice)).toBe(200)

    expect(await paidUntil(userId)).toEqual(paidFor(1500))
    expect(await stored(deposit.id)).toBeUndefined()
  })

  it('waits while a payment of a settled invoice is still confirming, whatever the delivery says', async () => {
    const userId = await fixtures.user({})
    const { deposit, invoice } = await bitcoinDeposit(userId)
    Object.assign(invoice, {
      status: 'Settled',
      settled: 1200,
      processing: true,
    })

    expect(await deliver(invoice)).toBe(200)

    expect(await paidUntil(userId)).toBeNull()
    expect(await stored(deposit.id)).toBeDefined()
  })

  it('waits for BTCPay to stop watching an expired invoice before crediting it, since more can still arrive', async () => {
    const userId = await fixtures.user({})
    const { deposit, invoice } = await bitcoinDeposit(userId)
    Object.assign(invoice, { status: 'Expired', settled: 700 })

    expect(await deliver(invoice, 'InvoicePaymentSettled')).toBe(200)

    expect(await paidUntil(userId)).toBeNull()
    expect(await stored(deposit.id)).toBeDefined()
  })

  it('credits an invoice once when two deliveries race', async () => {
    const userId = await fixtures.user({})
    const { invoice } = await bitcoinDeposit(userId)
    Object.assign(invoice, { status: 'Settled', settled: 1200 })

    await Promise.all([deliver(invoice), deliver(invoice)])

    expect(await paidUntil(userId)).toEqual(paidFor(1200))
  })

  it('credits nothing again on a later event of a credited invoice', async () => {
    const userId = await fixtures.user({})
    const { invoice } = await bitcoinDeposit(userId)
    Object.assign(invoice, { status: 'Settled', settled: 1200 })
    await deliver(invoice, 'InvoiceSettled')

    expect(await deliver(invoice, 'InvoicePaymentSettled')).toBe(200)

    expect(await paidUntil(userId)).toEqual(paidFor(1200))
    expect(countFailure).not.toHaveBeenCalled()
  })

  it('counts it for an admin when more was paid to an invoice after it was credited', async () => {
    const userId = await fixtures.user({})
    const { invoice } = await bitcoinDeposit(userId)
    Object.assign(invoice, { status: 'Settled', settled: 1200 })
    await deliver(invoice)
    invoice.settled = 1800

    expect(await deliver(invoice, 'InvoicePaymentSettled')).toBe(200)

    expect(await paidUntil(userId)).toEqual(paidFor(1200))
    expect(countFailure).toHaveBeenCalledTimes(1)
  })

  it('credits nothing and counts it for an admin when the deposit was cancelled, or the account has lifetime', async () => {
    const cancelling = await fixtures.user({})
    const cancelled = await bitcoinDeposit(cancelling)
    await cancelDeposit(cancelling, cancelled.deposit.id)
    const lifetime = await fixtures.user({})
    const forLifetime = await bitcoinDeposit(lifetime)
    await db.update(users).set({ lifetime: true }).where(eq(users.id, lifetime))

    for (const { invoice } of [cancelled, forLifetime]) {
      Object.assign(invoice, { status: 'Settled', settled: 1200 })
      expect(await deliver(invoice)).toBe(200)
    }

    expect(await paidUntil(cancelling)).toBeNull()
    expect(await paidUntil(lifetime)).toBeNull()
    expect(countFailure).toHaveBeenCalledTimes(2)
  })

  it("asks BTCPay to retry when it can't be reached", async () => {
    const userId = await fixtures.user({})
    const { invoice } = await bitcoinDeposit(userId)
    vi.mocked(readInvoice).mockRejectedValue(new BTCPayError('down'))

    expect(await deliver(invoice)).toBe(500)
  })

  it("answers a delivery about an invoice BTCPay doesn't know as handled, since BTCPay would only send it again", async () => {
    expect(
      await deliver({
        id: randomUUID(),
        status: 'Settled',
        settled: 1200,
        processing: false,
        monitoringEnd: new Date(),
      }),
    ).toBe(200)
  })
})

describe('settling open invoices', () => {
  it('credits a settled invoice whose webhook never came', async () => {
    const userId = await fixtures.user({})
    const { deposit, invoice } = await bitcoinDeposit(userId)
    Object.assign(invoice, { status: 'Settled', settled: 1200 })

    await settleOpenInvoices()

    expect(await paidUntil(userId)).toEqual(paidFor(1200))
    expect(await stored(deposit.id)).toBeUndefined()
  })

  it.each(['Expired', 'Invalid', 'Settled'])(
    'credits what confirmed on an invoice left %s once BTCPay stops watching it, even with a payment that never confirmed',
    async (status) => {
      const userId = await fixtures.user({})
      const { invoice } = await bitcoinDeposit(userId)
      Object.assign(invoice, { status, settled: 700, processing: true })
      stopWatching(invoice)

      await settleOpenInvoices()

      expect(await paidUntil(userId)).toEqual(paidFor(700))
    },
  )

  it('deletes the deposit of an invoice nobody paid once BTCPay stops watching it', async () => {
    const userId = await fixtures.user({})
    const { deposit, invoice } = await bitcoinDeposit(userId)
    invoice.status = 'Expired'
    stopWatching(invoice)

    await settleOpenInvoices()

    expect(await stored(deposit.id)).toBeUndefined()
    expect(countFailure).not.toHaveBeenCalled()
  })

  it("keeps an open invoice's deposit while BTCPay can't be reached", async () => {
    const userId = await fixtures.user({})
    const { deposit } = await bitcoinDeposit(userId)
    vi.mocked(readInvoice).mockRejectedValue(new BTCPayError('down'))

    await settleOpenInvoices()

    expect(await stored(deposit.id)).toBeDefined()
  })
})

describe('cancelling a Bitcoin deposit', () => {
  it('marks its invoice invalid, so the checkout page stops taking payments', async () => {
    const userId = await fixtures.user({})
    const { deposit, invoice } = await bitcoinDeposit(userId)

    expect(await cancelDeposit(userId, deposit.id)).toBe('cancelled')

    expect(invalidateInvoice).toHaveBeenCalledWith(invoice.id)
    expect(await stored(deposit.id)).toBeUndefined()
  })

  it('refuses once a payment was sent to its invoice, since Bitcoin is never refunded', async () => {
    const userId = await fixtures.user({})
    const { deposit, invoice } = await bitcoinDeposit(userId)
    invoice.processing = true

    expect(await cancelDeposit(userId, deposit.id)).toBe('paying')

    expect(invalidateInvoice).not.toHaveBeenCalled()
    expect(await stored(deposit.id)).toBeDefined()
  })

  it("keeps the deposit when BTCPay can't be reached", async () => {
    const userId = await fixtures.user({})
    const { deposit } = await bitcoinDeposit(userId)
    vi.mocked(invalidateInvoice).mockRejectedValue(new BTCPayError('down'))

    await expect(cancelDeposit(userId, deposit.id)).rejects.toThrow(BTCPayError)

    expect(await stored(deposit.id)).toBeDefined()
  })
})
