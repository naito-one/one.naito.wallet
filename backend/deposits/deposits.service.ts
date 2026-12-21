import {
  and,
  eq,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  sql,
  type SQL,
} from 'drizzle-orm'
import { DateTime, Duration } from 'luxon'
import { createHmac } from 'node:crypto'
import { db, type Executor } from '../db/database'
import {
  btcpayInvoices,
  deposits,
  payrexxTokenDeletions,
  payrexxTransactions,
  users,
} from '../db/schema'
import { PRG, sameSecret } from '../lib/crypto'
import { creditedPaidUntil } from '../lib/paidUntil'
import {
  depositAllowed,
  MONTHLY_PRICE,
  normalizeTransactionId,
  paidTime,
  PAYMENT_METHODS,
  RECURRING_INTERVALS,
  renewalInterval,
  type PaymentMethodName,
} from '../lib/shared'
import {
  charge,
  createPaymentPage,
  deletePaymentPage,
  deleteToken,
  PAGE_VALIDITY,
  PayrexxError,
  readPageToken,
  readTransaction,
  refund,
  takesTestPayments,
  type PayrexxTransaction,
} from './payrexx'
import {
  BTCPayError,
  btcpayConfigured,
  checkoutLink,
  createInvoice,
  invalidateInvoice,
  readInvoice,
  type BTCPayInvoice,
} from './btcpay'
import { reportFailure } from '../stats/stats.service'
import { AdminToken, BTCPayWebhookSecret, PayrexxWebhookKey } from './secrets'

/**
 * Bytes of `PRG` per group of five digits of a transaction id
 */
const CHUNK_BYTES = 5

/**
 * How long we remember a handled Payrexx transaction, in ms. We ignore a transaction made longer ago, since it may have been handled already
 */
export const PAYREXX_RETENTION = Duration.fromObject({ days: 30 }).toMillis()

/**
 * How long we remember a handled BTCPay invoice after BTCPay stops watching it, in ms. BTCPay sends no event about an invoice it no longer watches
 */
export const BTCPAY_RETENTION = Duration.fromObject({ days: 30 }).toMillis()

/**
 * How long the cleanup keeps a deposit after its next payment was due, in ms
 */
export const DEPOSIT_RETENTION = Duration.fromObject({ days: 90 }).toMillis()

/**
 * SQL for the last UTC day the cleanup keeps a deposit
 *
 * That is `DEPOSIT_RETENTION` after its next payment is due. A deposit with a Payrexx payment page is only kept `PAGE_VALIDITY` after `updatedOn`, because Payrexx tells us nothing when the page expires unpaid
 */
// raw SQL, because Drizzle can't add an interval to a date. the due day follows the same rule as `dueOn`
export const depositExpiresOn = sql<string>`(CASE
  WHEN ${deposits.gatewayId} IS NOT NULL
    THEN ${deposits.updatedOn} + make_interval(days => ${Duration.fromMillis(PAGE_VALIDITY).as('days')})
  ELSE ${deposits.updatedOn} + make_interval(
    months => CASE WHEN ${deposits.credited} THEN ${deposits.recurringInterval} ELSE 0 END,
    days => ${Duration.fromMillis(DEPOSIT_RETENTION).as('days')}
  )
END)::date`

/**
 * Days after the due day on which a failed renewal charge is tried again
 */
const RETRY_DAYS = [1, 3, 7]

/**
 * Statuses of a Payrexx transaction that failed for good, such as a declined card
 */
const FAILED = ['declined', 'error', 'cancelled', 'expired']

/**
 * Statuses of a Payrexx transaction the payer took back through their bank
 */
const REVERSED = ['chargeback', 'disputed']

export interface DepositRequest {
  /**
   * Months between two charges of a recurring payment, one of `RECURRING_INTERVALS`. Null for a single payment
   */
  recurringInterval: number | null
  /**
   * The payment to start at the method's provider. A bank transfer or cash payment has none, because an admin credits it by hand
   */
  gateway?: {
    method: PaymentMethodName
    /**
     * In centimes
     */
    amount: number
  }
}

/**
 * A deposit as its user sees it
 */
export interface DepositView {
  id: string
  transactionId: string
  /**
   * Months between two charges. Null for a single payment
   */
  recurringInterval: number | null
  /**
   * The UTC day the deposit was created, or last credited if it is recurring, as `YYYY-MM-DD`
   */
  updatedOn: string
  /**
   * The UTC day the next payment is due, as `YYYY-MM-DD`
   */
  dueOn: string
  /**
   * The last UTC day the cleanup keeps the deposit if no payment arrives, as `YYYY-MM-DD`
   */
  expiresOn: string
  /**
   * True for a payment through Payrexx or BTCPay
   */
  provider: boolean
  /**
   * The BTCPay checkout page the deposit is paid on. Null for any other deposit
   */
  link: string | null
  /**
   * True once a payment was credited. Only a recurring deposit can be, since a single one is deleted when credited
   */
  credited: boolean
}

export interface CreatedDeposit {
  deposit: DepositView
  /**
   * The Payrexx or BTCPay page to pay on. Null for a deposit an admin credits
   */
  link: string | null
}

const viewColumns = {
  id: deposits.id,
  transactionId: deposits.transactionId,
  recurringInterval: deposits.recurringInterval,
  updatedOn: deposits.updatedOn,
  tokenId: deposits.tokenId,
  gatewayId: deposits.gatewayId,
  credited: deposits.credited,
  invoiceId: deposits.invoiceId,
}

type ViewRow = Pick<typeof deposits.$inferSelect, keyof typeof viewColumns>

function toView({
  tokenId,
  gatewayId,
  invoiceId,
  ...deposit
}: ViewRow): DepositView {
  const due = dueOn(deposit)
  return {
    ...deposit,
    // the stored interval of a card deposit only changes when its next charge is credited
    recurringInterval:
      tokenId === null || deposit.recurringInterval === null
        ? deposit.recurringInterval
        : renewalInterval(deposit.recurringInterval),
    dueOn: due,
    expiresOn: DateTime.fromISO(due, { zone: 'utc' })
      .plus(DEPOSIT_RETENTION)
      .toISODate()!,
    // a bank or cash deposit never holds a Payrexx payment page or token, or a BTCPay invoice
    provider: tokenId !== null || gatewayId !== null || invoiceId !== null,
    // a server may have unset `BTCPayUrl` after the deposit was created
    link:
      invoiceId !== null && btcpayConfigured() ? checkoutLink(invoiceId) : null,
  }
}

/**
 * Generate a transaction id: 15 digits a person can copy onto a slip of paper
 *
 * Each group of five digits comes from 5 bytes of `PRG`, the way Signal builds a safety number
 */
export function generateTransactionId(): string {
  const bytes = PRG(CHUNK_BYTES * 3)
  let digits = ''
  for (let i = 0; i < bytes.length; i += CHUNK_BYTES) {
    // no bitwise operators, which would overflow past 32 bits
    let x = 0
    for (const byte of bytes.subarray(i, i + CHUNK_BYTES)) {
      x = x * 256 + byte
    }
    digits += String(x % 10 ** CHUNK_BYTES).padStart(CHUNK_BYTES, '0')
  }
  return digits
}

/**
 * Create a deposit for `userId`, and its payment page at the method's provider when `gateway` is given
 *
 * @returns `not_allowed` for an interval not offered, a gateway `depositAllowed` refuses, or a gateway for a method no provider takes.
 * @throws PayrexxError or BTCPayError if the payment page can't be created. We keep no deposit then
 */
export async function createDeposit(
  userId: string,
  { recurringInterval, gateway }: DepositRequest,
): Promise<CreatedDeposit | 'not_allowed'> {
  const allowed = gateway
    ? PAYMENT_METHODS[gateway.method].provider !== null &&
      depositAllowed(gateway.method, recurringInterval, gateway.amount)
    : recurringInterval === null ||
      RECURRING_INTERVALS.includes(recurringInterval)
  if (!allowed) {
    return 'not_allowed'
  }
  if (gateway && PAYMENT_METHODS[gateway.method].provider === 'btcpay') {
    // an invoice whose deposit we fail to insert expires unpaid
    const invoice = await createInvoice(gateway.amount)
    const deposit = await insertDeposit({
      userId,
      recurringInterval,
      invoiceId: invoice.id,
    })
    return { deposit: toView(deposit), link: invoice.link }
  }
  const deposit = await insertDeposit({ userId, recurringInterval })
  if (!gateway) {
    return { deposit: toView(deposit), link: null }
  }
  try {
    const page = await createPaymentPage({
      ...gateway,
      transactionId: deposit.transactionId,
      recurring: recurringInterval !== null,
    })
    await db
      .update(deposits)
      .set({ gatewayId: page.id })
      .where(eq(deposits.id, deposit.id))
    return {
      deposit: toView({ ...deposit, gatewayId: page.id }),
      link: page.link,
    }
  } catch (err) {
    await db.delete(deposits).where(eq(deposits.id, deposit.id))
    throw err
  }
}

/**
 * Insert a deposit under a new transaction id, drawing it again while it is taken
 */
async function insertDeposit(
  values: Pick<
    typeof deposits.$inferInsert,
    'userId' | 'recurringInterval' | 'invoiceId'
  >,
): Promise<ViewRow> {
  let inserted: ViewRow | undefined
  while (!inserted) {
    ;[inserted] = await db
      .insert(deposits)
      .values({ ...values, transactionId: generateTransactionId() })
      .onConflictDoNothing({ target: deposits.transactionId })
      .returning(viewColumns)
  }
  return inserted
}

export async function listDeposits(userId: string): Promise<DepositView[]> {
  const rows = await db
    .select(viewColumns)
    .from(deposits)
    .where(eq(deposits.userId, userId))
    .orderBy(deposits.updatedOn)
  return rows.map(toView)
}

/**
 * Delete the deposit `id` of `userId`, the Payrexx token its renewals charge and its open Payrexx payment page
 *
 * A payment made on the page just before we delete it matches nothing, so we refund it. A BTCPay invoice is marked invalid, so its checkout page stops taking payments
 *
 * @returns `paying` for a BTCPay deposit whose invoice already received a payment, since we never refund Bitcoin
 * @throws PayrexxError if Payrexx fails to delete the token or the page, or BTCPayError if BTCPay fails to read or mark the invoice. We keep the deposit then
 */
export async function cancelDeposit(
  userId: string,
  id: string,
): Promise<'cancelled' | 'not_found' | 'paying'> {
  const owned = and(eq(deposits.id, id), eq(deposits.userId, userId))
  return db.transaction(async (tx) => {
    // the deposit stays locked until we delete it. A payment credited in between would store a token we never read, and that token would stay on file
    const [deposit] = await tx
      .select({
        tokenId: deposits.tokenId,
        gatewayId: deposits.gatewayId,
        invoiceId: deposits.invoiceId,
      })
      .from(deposits)
      .where(owned)
      .for('update')
    if (!deposit) {
      return 'not_found'
    }
    if (deposit.tokenId !== null) {
      await deleteToken(deposit.tokenId)
    }
    if (deposit.gatewayId !== null) {
      await deletePaymentPage(deposit.gatewayId)
    }
    if (deposit.invoiceId !== null) {
      const invoice = await readInvoice(deposit.invoiceId)
      if (invoice.settled > 0 || invoice.processing) {
        return 'paying'
      }
      await invalidateInvoice(deposit.invoiceId)
    }
    await tx.delete(deposits).where(owned)
    return 'cancelled'
  })
}

/**
 * Find the deposit matching `where`, with the payment state of its user. Both rows stay locked until `tx` ends
 */
async function lockDeposit(tx: Executor, where: SQL) {
  const [found] = await tx
    .select({
      id: deposits.id,
      userId: deposits.userId,
      recurringInterval: deposits.recurringInterval,
      tokenId: deposits.tokenId,
      gatewayId: deposits.gatewayId,
      paidUntil: users.paidUntil,
    })
    .from(deposits)
    .innerJoin(users, eq(users.id, deposits.userId))
    .where(where)
    .limit(1)
    .for('update')
  return found
}

/**
 * Get the UTC day the next payment of a deposit is due. That is `recurringInterval` months after `updatedOn` once a payment was credited, and `updatedOn` before
 */
function dueOn({
  updatedOn,
  recurringInterval,
  credited,
}: Pick<
  typeof deposits.$inferSelect,
  'updatedOn' | 'recurringInterval' | 'credited'
>): string {
  // a credited deposit is recurring, since a single one is deleted when credited
  const months = credited ? recurringInterval! : 0
  return DateTime.fromISO(updatedOn, { zone: 'utc' })
    .plus({ months })
    .toISODate()!
}

/**
 * The UTC day `days` days after the UTC day `day`
 */
function addDays(day: string, days: number): string {
  return DateTime.fromISO(day, { zone: 'utc' }).plus({ days }).toISODate()!
}

/**
 * Set the `paidUntil` of the user of `deposit` and forget when the user signed up, then delete the deposit, unless it is recurring
 *
 * A recurring deposit starts its interval again today. With a token, its next charge is due at the end of that interval
 *
 * @param tokenId The Payrexx token renewals charge. We store it on a recurring deposit at its first payment
 */
async function credit(
  tx: Executor,
  deposit: Pick<
    typeof deposits.$inferSelect,
    'id' | 'userId' | 'recurringInterval' | 'tokenId'
  >,
  paidUntil: Date,
  tokenId = deposit.tokenId,
): Promise<void> {
  await tx
    .update(users)
    .set({ paidUntil, createdAt: null })
    .where(eq(users.id, deposit.userId))
  if (deposit.recurringInterval === null) {
    await tx.delete(deposits).where(eq(deposits.id, deposit.id))
    return
  }
  const today = DateTime.utc().toISODate()
  // a deposit not linked to a token (such as bank) keeps its interval, since we never charge it
  const recurringInterval =
    tokenId === null
      ? deposit.recurringInterval
      : renewalInterval(deposit.recurringInterval)
  await tx
    .update(deposits)
    .set({
      updatedOn: today,
      tokenId,
      recurringInterval,
      credited: true,
      nextChargeOn:
        tokenId === null
          ? null
          : dueOn({ updatedOn: today, recurringInterval, credited: true }),
      chargeTransactionId: null,
      gatewayId: null,
    })
    .where(eq(deposits.id, deposit.id))
}

/**
 * Credit a Payrexx payment that arrived to the deposit it matches, once. A recurring deposit keeps the token of its first payment, for its renewals
 *
 * Any other payment is refunded, and its token deleted. That covers a payment matching no deposit, or in a currency other than CHF. What was already refunded, such as by hand in Payrexx, counts as never paid
 *
 * @param tokenId The token the payment created or charged, when the caller knows it. Null for a single payment
 * @throws PayrexxError if reading the payment page, deleting the token or the refund fails. The transaction then stays unhandled, for the next delivery or renewal run
 */
async function settle(
  transaction: PayrexxTransaction,
  tokenId: number | null,
): Promise<void> {
  // its row in payrexx_transactions may be gone, so it may have been handled already
  if (transaction.time.getTime() < Date.now() - PAYREXX_RETENTION) {
    reportFailure('Ignored a Payrexx transaction made too long ago')
    return
  }
  const paid = transaction.amount - transaction.refunded
  await db.transaction(async (tx) => {
    // a concurrent delivery of the same transaction waits here until we commit, then finds it handled
    const [fresh] = await tx
      .insert(payrexxTransactions)
      .values({ id: transaction.id })
      .onConflictDoNothing()
      .returning({ id: payrexxTransactions.id })
    if (!fresh) {
      return
    }
    const reference = normalizeTransactionId(transaction.referenceId)
    const deposit =
      reference && transaction.currency === 'CHF' && paid > 0
        ? await lockDeposit(tx, eq(deposits.transactionId, reference))
        : undefined
    if (deposit) {
      let kept = deposit.tokenId ?? tokenId
      // the first payment of a recurring deposit, delivered without its token. We read the token from the payment page instead
      if (
        kept === null &&
        deposit.recurringInterval !== null &&
        deposit.gatewayId !== null
      ) {
        kept = await readPageToken(deposit.gatewayId, transaction.id)
      }
      await credit(
        tx,
        deposit,
        creditedPaidUntil(deposit.paidUntil, paidTime(paid)),
        kept,
      )
      // nothing can charge it again
      if (deposit.recurringInterval !== null && kept === null) {
        await tx.delete(deposits).where(eq(deposits.id, deposit.id))
      }
      // a token the deposit doesn't keep would stay on file with the payment method
      if (tokenId !== null && tokenId !== kept) {
        await deleteToken(tokenId)
      }
      return
    }
    // both inside the transaction, so a failed call leaves the transaction unhandled
    // the token goes first. If only the refund went through, the retry would find nothing left to refund and the token would stay
    if (tokenId !== null) {
      await deleteToken(tokenId)
      // a renewal charge refunded in full before we credited it also comes here. Its deposit holds the token we just deleted, so we delete the deposit too
      await tx.delete(deposits).where(eq(deposits.tokenId, tokenId))
    }
    if (paid > 0) {
      await refund(transaction.id, paid)
    }
  })
}

/**
 * Fields we read from a Payrexx webhook delivery. Everything else we read back from Payrexx, since a delivery can be outdated by the time it arrives
 */
interface WebhookDelivery {
  transaction?: {
    id?: unknown
    /**
     * Id of the token the transaction created or charged. A token carries its own id here
     */
    preAuthorizationId?: unknown
  }
}

/**
 * Handle a Payrexx webhook delivery about a transaction
 *
 * A payment that arrived is settled. A payment that failed for good is cleaned up after. A payment the payer took back, such as a chargeback, deletes the token and the deposit of its reference, so the payer is never charged again. The credit stays
 *
 * A delivery also tells us about the payments of an environment in the other mode, when both share a Payrexx instance. We leave those alone, since refunding them would take the payments of that environment
 *
 * @param body The raw body. `signature` is computed over it
 * @param signature The `X-Webhook-Signature` header
 * @returns The HTTP status to answer. Payrexx retries a delivery answered with anything but 2xx
 */
export async function handlePayrexxWebhook(
  body: Buffer,
  signature: string | undefined,
): Promise<number> {
  let key
  try {
    key = PayrexxWebhookKey()
  } catch {
    // Encore throws when the secret isn't set. Then we never registered a webhook
    return 401
  }
  const expected = createHmac('sha256', key).update(body).digest('hex')
  if (!signature || !sameSecret(signature, expected)) {
    return 401
  }
  let delivery: WebhookDelivery | undefined
  try {
    delivery = JSON.parse(body.toString('utf8'))
  } catch {
    // Payrexx signed it, so answering 400 would only make it retry
  }
  const { id, preAuthorizationId } = delivery?.transaction ?? {}
  if (typeof id !== 'number') {
    reportFailure(
      'Ignored a signed Payrexx webhook delivery without a transaction id',
    )
    return 200
  }
  const tokenId =
    typeof preAuthorizationId === 'number' && preAuthorizationId > 0
      ? preAuthorizationId
      : null
  let transaction
  try {
    transaction = await readTransaction(id)
  } catch (err) {
    // a delivery about a token we deleted since. Payrexx no longer finds it, and we only act on a token through its charges
    if (tokenId === id && err instanceof PayrexxError && err.status === 404) {
      return 200
    }
    // Payrexx just told us about this transaction, so it will find it when it sends the delivery again
    reportFailure(
      'Failed to read the transaction of a Payrexx webhook delivery',
      err,
    )
    return 500
  }
  if (transaction.test !== takesTestPayments()) {
    reportFailure('Ignored a Payrexx transaction made in the other mode')
    return 200
  }
  try {
    if (transaction.status === 'confirmed') {
      await settle(transaction, tokenId)
    } else if (FAILED.includes(transaction.status)) {
      await cleanUpFailedPayment(transaction, tokenId)
    } else if (REVERSED.includes(transaction.status)) {
      await deleteReversedDeposit(transaction)
    }
  } catch (err) {
    // the same request would be refused again
    if (err instanceof PayrexxError && err.permanent) {
      reportFailure('Payrexx refused a call for a webhook delivery', err)
      return 200
    }
    reportFailure('Failed to handle a Payrexx webhook delivery', err)
    return 500
  }
  return 200
}

/**
 * Clean up after `transaction`, a payment that failed for good
 *
 * We delete its token unless a deposit holds it. No deposit holds the token of a failed first payment. A deposit keeps the token of a failed renewal charge, because the charge is tried again
 *
 * We delete a deposit still waiting for its first payment, with its payment page. A deposit credited another way no longer holds the page, so we keep it
 *
 * Every step can run again, so a retried delivery needs no record
 */
async function cleanUpFailedPayment(
  transaction: PayrexxTransaction,
  tokenId: number | null,
): Promise<void> {
  if (tokenId !== null) {
    const [holder] = await db
      .select({ id: deposits.id })
      .from(deposits)
      .where(eq(deposits.tokenId, tokenId))
      .limit(1)
    if (!holder) {
      await deleteToken(tokenId)
    }
  }
  const waiting = and(
    eq(deposits.transactionId, normalizeTransactionId(transaction.referenceId)),
    isNull(deposits.tokenId),
    isNotNull(deposits.gatewayId),
  )
  const [deposit] = await db
    .select({ gatewayId: deposits.gatewayId })
    .from(deposits)
    .where(waiting)
  if (deposit) {
    // before the deposit, so a failed call leaves the deposit for the retry to find
    await deletePaymentPage(deposit.gatewayId!)
    await db.delete(deposits).where(waiting)
  }
}

/**
 * Delete the token of the deposit the reversed payment `transaction` was for, and the deposit
 *
 * Both deletes can run again, so a retried delivery needs no record
 */
async function deleteReversedDeposit(
  transaction: PayrexxTransaction,
): Promise<void> {
  const [deposit] = await db
    .select({ tokenId: deposits.tokenId })
    .from(deposits)
    .where(
      and(
        eq(
          deposits.transactionId,
          normalizeTransactionId(transaction.referenceId),
        ),
        isNotNull(deposits.tokenId),
      ),
    )
  if (!deposit) {
    return
  }
  await deleteToken(deposit.tokenId!)
  await db.delete(deposits).where(eq(deposits.tokenId, deposit.tokenId!))
}

/**
 * Credit the confirmed payments of a BTCPay invoice to its deposit, once BTCPay can add no more to them
 *
 * That is when the invoice is settled with no payment still confirming, or when BTCPay stops watching it. Before then, an expired invoice can still receive a late payment, and a payment can still confirm. Bitcoin is never refunded, so a payment we can't credit is left to an admin
 */
async function settleInvoice(invoice: BTCPayInvoice): Promise<void> {
  const watched = invoice.monitoringEnd.getTime() > Date.now()
  if (watched && (invoice.status !== 'Settled' || invoice.processing)) {
    return
  }
  await db.transaction(async (tx) => {
    // a concurrent delivery of the same invoice waits here until we commit, then finds it handled
    const [fresh] = await tx
      .insert(btcpayInvoices)
      .values({
        id: invoice.id,
        settled: invoice.settled,
        monitoringEnd: invoice.monitoringEnd,
      })
      .onConflictDoNothing()
      .returning({ id: btcpayInvoices.id })
    if (!fresh) {
      const [grown] = await tx
        .update(btcpayInvoices)
        .set({ settled: invoice.settled })
        .where(
          and(
            eq(btcpayInvoices.id, invoice.id),
            lt(btcpayInvoices.settled, invoice.settled),
          ),
        )
        .returning({ id: btcpayInvoices.id })
      if (grown) {
        reportFailure(
          'More Bitcoin confirmed on a BTCPay invoice after we handled it',
        )
      }
      return
    }
    const deposit = await lockDeposit(tx, eq(deposits.invoiceId, invoice.id))
    if (deposit && invoice.settled > 0) {
      await credit(
        tx,
        deposit,
        creditedPaidUntil(deposit.paidUntil, paidTime(invoice.settled)),
      )
      return
    }
    if (deposit) {
      await tx.delete(deposits).where(eq(deposits.id, deposit.id))
    }
    if (invoice.settled > 0) {
      // this also covers an invoice we forgot after `BTCPAY_RETENTION`. It may have been credited
      reportFailure('Bitcoin confirmed on a BTCPay invoice without a deposit')
    }
  })
}

/**
 * Handle a BTCPay webhook delivery about any invoice event
 *
 * We read the invoice back from BTCPay, since a delivery holds no amount and its event can be outdated by the time it arrives
 *
 * @param body The raw body. `signature` is computed over it
 * @param signature The `BTCPay-Sig` header
 * @returns The HTTP status to answer. BTCPay retries a delivery answered with anything but 2xx
 */
export async function handleBTCPayWebhook(
  body: Buffer,
  signature: string | undefined,
): Promise<number> {
  let secret
  try {
    secret = BTCPayWebhookSecret()
  } catch {
    // Encore throws when the secret isn't set. Then we never registered a webhook
    return 401
  }
  const expected = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`
  if (!signature || !sameSecret(signature, expected)) {
    return 401
  }
  let invoiceId: unknown
  try {
    ;({ invoiceId } = JSON.parse(body.toString('utf8')))
  } catch {
    // BTCPay signed it, so answering 400 would only make it retry
  }
  if (typeof invoiceId !== 'string') {
    reportFailure(
      'Ignored a signed BTCPay webhook delivery without an invoice id',
    )
    return 200
  }
  try {
    await settleInvoice(await readInvoice(invoiceId))
  } catch (err) {
    if (err instanceof BTCPayError && err.permanent) {
      reportFailure('BTCPay refused a call for a webhook delivery', err)
      return 200
    }
    reportFailure('Failed to handle a BTCPay webhook delivery', err)
    return 500
  }
  return 200
}

/**
 * Settle the invoice of every open BTCPay deposit. This catches an invoice whose webhook never arrived
 */
export async function settleOpenInvoices(): Promise<void> {
  const open = await db
    .select({ invoiceId: deposits.invoiceId })
    .from(deposits)
    .where(isNotNull(deposits.invoiceId))
  for (const { invoiceId } of open) {
    try {
      await settleInvoice(await readInvoice(invoiceId!))
    } catch (err) {
      reportFailure('Failed to settle a BTCPay invoice', err)
    }
  }
}

/**
 * Fields the renewal scheduler reads from a recurring deposit holding a token
 */
type DueDeposit = Pick<
  typeof deposits.$inferSelect,
  | 'id'
  | 'transactionId'
  | 'recurringInterval'
  | 'updatedOn'
  | 'tokenId'
  | 'nextChargeOn'
  | 'chargeTransactionId'
  | 'credited'
>

/**
 * Delete the queued Payrexx tokens, at Payrexx and then from the queue
 *
 * @param tokenIds Only delete these tokens, if they are queued. Without it, we delete every queued token
 * @returns The tokens Payrexx failed to delete. They stay in the queue for the next try
 */
export async function deleteQueuedTokens(
  tokenIds?: number[],
): Promise<number[]> {
  const queued = await db
    .select({ tokenId: payrexxTokenDeletions.tokenId })
    .from(payrexxTokenDeletions)
    .where(tokenIds && inArray(payrexxTokenDeletions.tokenId, tokenIds))
  const failed: number[] = []
  for (const { tokenId } of queued) {
    try {
      await deleteToken(tokenId)
      await db
        .delete(payrexxTokenDeletions)
        .where(eq(payrexxTokenDeletions.tokenId, tokenId))
    } catch (err) {
      reportFailure('Failed to delete the token of a deleted account', err)
      failed.push(tokenId)
    }
  }
  return failed
}

/**
 * Charge the token of every recurring deposit whose `nextChargeOn` has come
 *
 * A charge is tried on the due day, then `RETRY_DAYS` days after it. After the last try, we delete the token and the deposit, and the grace period warns the user
 *
 * Every node runs this. Each deposit is claimed before it is charged, so two runs never charge it twice
 */
export async function chargeDueDeposits(): Promise<void> {
  const today = DateTime.utc().toISODate()
  const due = await db
    .select({
      id: deposits.id,
      transactionId: deposits.transactionId,
      recurringInterval: deposits.recurringInterval,
      updatedOn: deposits.updatedOn,
      tokenId: deposits.tokenId,
      nextChargeOn: deposits.nextChargeOn,
      chargeTransactionId: deposits.chargeTransactionId,
      credited: deposits.credited,
    })
    .from(deposits)
    .innerJoin(users, eq(users.id, deposits.userId))
    .where(and(isNotNull(deposits.tokenId), lte(deposits.nextChargeOn, today)))
  for (const deposit of due) {
    try {
      await chargeDeposit(deposit, today)
    } catch (err) {
      // the claim already moved `nextChargeOn` to the next try
      reportFailure('Failed to charge a renewal', err)
    }
  }
}

/**
 * Charge the renewal of `deposit`, unless the charge an earlier try started arrived or is still under way
 *
 * @param today The UTC day, as `YYYY-MM-DD`
 */
async function chargeDeposit(deposit: DueDeposit, today: string) {
  // only a recurring deposit holds a token, and `nextChargeOn` is set whenever `tokenId` is
  const tokenId = deposit.tokenId!
  const recurringInterval = deposit.recurringInterval!
  const dueDay = dueOn(deposit)
  const tries = [dueDay, ...RETRY_DAYS.map((days) => addDays(dueDay, days))]
  // a scheduler that was down for days doesn't spend the missed tries at once
  const nextTry = tries.find((day) => day > today) ?? addDays(today, 1)
  const [claimed] = await db
    .update(deposits)
    .set({ nextChargeOn: nextTry })
    .where(
      and(
        eq(deposits.id, deposit.id),
        eq(deposits.nextChargeOn, deposit.nextChargeOn!),
      ),
    )
    .returning({ id: deposits.id })
  if (!claimed) {
    return
  }
  const remove = () => db.delete(deposits).where(eq(deposits.id, deposit.id))

  let underWay = false
  if (deposit.chargeTransactionId !== null) {
    const last = await readTransaction(deposit.chargeTransactionId)
    // also covers a webhook that never arrived
    if (last.status === 'confirmed') {
      await settle(last, tokenId)
      return
    }
    underWay = !FAILED.includes(last.status)
  }
  // a charge still under way that arrives later matches no deposit, so it is refunded
  if (today > tries.at(-1)!) {
    await deleteToken(tokenId)
    await remove()
    return
  }
  // charging again could charge twice
  if (underWay) {
    return
  }
  const charged = await charge({
    tokenId,
    amount: renewalInterval(recurringInterval) * MONTHLY_PRICE,
    transactionId: deposit.transactionId,
  })
  if (charged === 'token_gone') {
    await remove()
    return
  }
  // the next try charges again
  if (charged === 'declined') {
    return
  }
  // stored before we read the charge, so the next try reads it again instead of charging twice if the read fails
  // skipped once a webhook credited the charge. The deposit would keep a charge it no longer waits for, and its next renewal would read that one and never charge
  await db
    .update(deposits)
    .set({ chargeTransactionId: charged })
    .where(and(eq(deposits.id, deposit.id), eq(deposits.nextChargeOn, nextTry)))
  const transaction = await readTransaction(charged)
  // any other status waits. The next try reads the charge again
  if (transaction.status === 'confirmed') {
    await settle(transaction, tokenId)
  }
}

/**
 * Returns true if `token` is the admin token
 */
export function adminTokenValid(token: string): boolean {
  return sameSecret(token, AdminToken())
}

/**
 * Credit the `amount` centimes that arrived for the deposit `transactionId`, such as by bank transfer or cash
 *
 * A recurring deposit can be credited any number of times. The admin interface on the naito.one website has to stop a double submit
 *
 * @param transactionId As the person typed it, spaces included
 */
export async function creditManualDeposit(
  transactionId: string,
  amount: number,
): Promise<'credited' | 'not_found' | 'not_allowed'> {
  if (amount <= 0) {
    return 'not_allowed'
  }
  return db.transaction(async (tx) => {
    const deposit = await lockDeposit(
      tx,
      eq(deposits.transactionId, normalizeTransactionId(transactionId)),
    )
    if (!deposit) {
      return 'not_found'
    }
    await credit(
      tx,
      deposit,
      creditedPaidUntil(deposit.paidUntil, paidTime(amount)),
    )
    return 'credited'
  })
}
