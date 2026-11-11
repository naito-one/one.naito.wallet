import { api, APIError, Header } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'
import { orBadRequest } from '../lib/errors'
import {
  cancelDeposit,
  createDeposit,
  creditManualDeposit,
  handlePostFinanceWebhook,
  listDeposits,
  adminTokenValid,
  type CreatedDeposit,
  type DepositRequest,
  type DepositView,
} from './deposits.service'
import { PostFinanceError } from './postfinance'

/**
 * Largest webhook body we read. PostFinance's bodies are a few hundred bytes
 */
const MAX_WEBHOOK_BODY = 64 * 1024

interface DepositParams {
  id: string
}

interface DepositList {
  deposits: DepositView[]
}

interface AdminParams {
  adminToken: Header<'X-Admin-Token'>
}

interface ManualCreditParams extends AdminParams {
  /**
   * As the payer wrote it, spaces included
   */
  transactionId: string
  /**
   * The amount that arrived, in centimes
   */
  amount: number
}

/**
 * Throw unless the request carries the admin token
 *
 * Admin routes read their own header, because `Authorization` would go through the session's auth handler
 */
function checkAdmin(token: string) {
  if (!adminTokenValid(token)) {
    throw APIError.permissionDenied('invalid admin token')
  }
}

/**
 * Await a call to PostFinance, and turn its failure into `unavailable`
 */
async function orUnavailable<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise
  } catch (err) {
    if (err instanceof PostFinanceError) {
      throw APIError.unavailable('the payment provider is unavailable')
    }
    throw err
  }
}

/**
 * Start a payment (docs/security-whitepaper.md, Section 9)
 *
 * A PostFinance payment also returns the page to pay on
 */
export const create = api(
  { expose: true, auth: true, method: 'POST', path: '/api/deposits' },
  async (request: DepositRequest): Promise<CreatedDeposit> => {
    // auth: true guarantees auth data
    const created = await orUnavailable(
      createDeposit(getAuthData()!.userID, request),
    )
    if (created === 'not_allowed') {
      throw APIError.invalidArgument(
        'this payment cannot be made this way for this amount',
      )
    }
    if (created === 'lifetime') {
      throw APIError.failedPrecondition('a lifetime account has nothing to pay')
    }
    return created
  },
)

/**
 * List the caller's deposits
 */
export const list = api(
  { expose: true, auth: true, method: 'GET', path: '/api/deposits' },
  async (): Promise<DepositList> => ({
    deposits: await listDeposits(getAuthData()!.userID),
  }),
)

/**
 * Cancel one of the caller's deposits, and delete the PostFinance token its renewals charge
 */
export const cancel = api(
  { expose: true, auth: true, method: 'DELETE', path: '/api/deposits/:id' },
  async ({ id }: DepositParams): Promise<void> => {
    const result = await orUnavailable(
      orBadRequest(cancelDeposit(getAuthData()!.userID, id)),
    )
    if (result === 'not_found') {
      throw APIError.notFound('deposit not found')
    }
  },
)

/**
 * PostFinance's webhook for transactions and refunds. Step 6.2 of docs/self-hosting.md sets up its listeners
 *
 * Raw, so we can check the signature over the body exactly as sent
 */
export const postFinanceWebhook = api.raw(
  { expose: true, method: 'POST', path: '/api/deposits/postfinance' },
  async (req, resp) => {
    const chunks: Buffer[] = []
    let size = 0
    for await (const chunk of req) {
      size += (chunk as Buffer).length
      if (size > MAX_WEBHOOK_BODY) {
        resp.writeHead(413).end()
        return
      }
      chunks.push(chunk as Buffer)
    }
    const signature = req.headers['x-signature']
    const status = await handlePostFinanceWebhook(
      Buffer.concat(chunks),
      typeof signature === 'string' ? signature : undefined,
    )
    resp.writeHead(status).end()
  },
)

/**
 * Credit the amount that arrived for a deposit, such as by bank transfer or cash, from the admin interface on the Naito One website
 */
export const creditManual = api(
  {
    expose: true,
    method: 'POST',
    path: '/api/deposits/manual/:transactionId',
  },
  async ({
    adminToken,
    transactionId,
    amount,
  }: ManualCreditParams): Promise<void> => {
    checkAdmin(adminToken)
    const result = await creditManualDeposit(transactionId, amount)
    if (result === 'not_allowed') {
      throw APIError.invalidArgument('the amount has to be positive')
    }
    if (result === 'not_found') {
      throw APIError.notFound('no deposit has this id')
    }
    if (result === 'lifetime') {
      throw APIError.failedPrecondition(
        'the account has lifetime, so the payment has to be returned',
      )
    }
  },
)
