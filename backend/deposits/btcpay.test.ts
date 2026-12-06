import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BTCPayError, invalidateInvoice, readInvoice } from './btcpay'

vi.mock('./secrets', () => ({
  BTCPayUrl: () => 'https://btcpay.example',
  BTCPayStoreId: () => 'store',
  BTCPayApiKey: () => 'api-key',
}))

// it reads the environment from the Encore runtime, which a plain test doesn't run
vi.mock('./resultPage', () => ({
  frontendOrigin: () => 'https://wallet.example',
  RESULT_PAGE: '/subscription/?payment=',
}))

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

const MONITORING_END = 1_800_000_000

/**
 * Answer the invoice endpoint with an invoice of `status`, and its payment methods endpoint with `methods`
 */
function btcpay(status: string, methods: object[]) {
  fetchMock.mockImplementation(async (input, init) => {
    expect(new Headers(init?.headers).get('authorization')).toBe(
      'token api-key',
    )
    const url = String(input)
    if (url === 'https://btcpay.example/api/v1/stores/store/invoices/inv') {
      return Response.json({
        id: 'inv',
        status,
        checkoutLink: 'https://btcpay.example/i/inv',
        monitoringExpiration: MONITORING_END,
      })
    }
    if (
      url ===
      'https://btcpay.example/api/v1/stores/store/invoices/inv/payment-methods'
    ) {
      return Response.json(methods)
    }
    return new Response(null, { status: 404 })
  })
}

function payment(value: string, status: string, fee = '0') {
  return { value, fee, status, id: 'tx-0', receivedDate: 0, destination: '' }
}

describe('readInvoice', () => {
  it('counts the confirmed payments net of the network fee, in centimes at the invoice rate', async () => {
    btcpay('Settled', [
      {
        currency: 'BTC',
        rate: '80000.00',
        payments: [
          payment('0.00015', 'Settled', '0.00000500'),
          payment('0.00002', 'Settled'),
        ],
      },
    ])

    // (0.00015 - 0.000005 + 0.00002) * 80000 = 13.20
    expect(await readInvoice('inv')).toEqual({
      id: 'inv',
      status: 'Settled',
      settled: 1320,
      processing: false,
      monitoringEnd: new Date(MONITORING_END * 1000),
    })
  })

  it('leaves out payments still confirming or never confirmed, and says one is confirming', async () => {
    btcpay('Expired', [
      {
        currency: 'BTC',
        rate: '80000',
        payments: [
          payment('0.0001', 'Settled'),
          payment('0.0001', 'Processing'),
          payment('0.0001', 'Invalid'),
        ],
      },
    ])

    expect(await readInvoice('inv')).toMatchObject({
      settled: 800,
      processing: true,
    })
  })

  it('rounds to the nearest centime, so an exact payment counts in full', async () => {
    // 0.00013333 * 90003.75 = 11.99999...
    btcpay('Settled', [
      {
        currency: 'BTC',
        rate: '90003.75',
        payments: [payment('0.00013333', 'Settled')],
      },
    ])

    expect((await readInvoice('inv')).settled).toBe(1200)
  })

  it("fails with a permanent error for an invoice BTCPay doesn't know", async () => {
    btcpay('Settled', [])

    const failed = await readInvoice('other').catch((err) => err)

    expect(failed).toBeInstanceOf(BTCPayError)
    expect(failed.permanent).toBe(true)
  })
})

describe('invalidateInvoice', () => {
  it('leaves an invoice BTCPay refuses to mark invalid as it is', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 422 }))

    await expect(invalidateInvoice('inv')).resolves.toBeUndefined()
  })

  it("fails when BTCPay can't be reached or refuses the key", async () => {
    for (const status of [500, 403]) {
      fetchMock.mockResolvedValue(new Response(null, { status }))

      await expect(invalidateInvoice('inv')).rejects.toThrow(BTCPayError)
    }
  })
})
