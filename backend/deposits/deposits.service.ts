import { and, eq, inArray, isNotNull, isNull, lte, type SQL } from 'drizzle-orm'
import log from 'encore.dev/log'
import { DateTime, Duration } from 'luxon'
import { randomInt, verify } from 'node:crypto'
import { db, type Executor } from '../db/database'
import {
  deposits,
  postFinanceTokenDeletions,
  postFinanceTransactions,
  users,
} from '../db/schema'
import { PRG, sameSecret } from '../lib/crypto'
import {
  depositAllowed,
  isUuid,
  MONTHLY_PRICE,
  normalizeTransactionId,
  PAYMENT_METHODS,
  RECURRING_INTERVALS,
  renewalInterval,
  type PaymentMethodName,
} from '../lib/shared'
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
import { AdminToken } from './secrets'

/**
 * Bytes of `PRG` per group of five digits of a transaction id
 */
const CHUNK_BYTES = 5

/**
 * Most days of paid time a payment adds on top of what it pays for
 */
const MAX_EXTRA_DAYS = 6

/**
 * Latest `paidUntil` a payment can buy. A larger amount stops there, so the date stays one Postgres can store
 */
const LATEST_PAID_UNTIL = DateTime.fromISO('9999-12-31', { zone: 'utc' })

/**
 * How long we remember a handled PostFinance transaction, in ms. We ignore a transaction completed longer ago, since it may have been handled already
 */
export const POSTFINANCE_RETENTION = Duration.fromObject({
  days: 30,
}).toMillis()

/**
 * Days after the due day on which a failed renewal charge is tried again
 */
const RETRY_DAYS = [1, 3, 7]

/**
 * Transaction states of a charge PostFinance is still processing
 */
const UNDER_WAY = ['CONFIRMED', 'PROCESSING', 'AUTHORIZED', 'COMPLETED']

/**
 * Refund types of a reversal the payer started, such as a chargeback
 */
const REVERSALS = ['CUSTOMER_INITIATED_AUTOMATIC', 'CUSTOMER_INITIATED_MANUAL']

export interface DepositRequest {
  /**
   * Months between two charges of a recurring payment, one of `RECURRING_INTERVALS`. Null for a single payment
   */
  recurringInterval: number | null
  /**
   * The PostFinance payment to start. A bank transfer or cash payment has none, because an admin credits it by hand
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
}

export interface CreatedDeposit {
  deposit: DepositView
  /**
   * The PostFinance page to pay on. Null for a deposit an admin credits
   */
  link: string | null
}

const viewColumns = {
  id: deposits.id,
  transactionId: deposits.transactionId,
  recurringInterval: deposits.recurringInterval,
  updatedOn: deposits.updatedOn,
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
 * Get the `paidUntil` an account reaches when `amount` centimes are added to its current `paidUntil`, capped at `LATEST_PAID_UNTIL`
 *
 * The time counts from `paidUntil`, or from now if it has passed. Whole `MONTHLY_PRICE`s count as calendar months. The rest counts as days, at 30 days per `MONTHLY_PRICE`, rounded down
 *
 * We also add up to `MAX_EXTRA_DAYS` random days, then round up to the next UTC midnight. This keeps `paidUntil` from pointing at the time or the amount of a payment
 */
function amountToPaidUntil(paidUntil: Date | null, amount: number): Date {
  const now = DateTime.utc()
  const from =
    paidUntil && paidUntil > now.toJSDate()
      ? DateTime.fromJSDate(paidUntil, { zone: 'utc' })
      : now
  const end = from.plus({
    months: Math.floor(amount / MONTHLY_PRICE),
    days:
      Math.floor(((amount % MONTHLY_PRICE) * 30) / MONTHLY_PRICE) +
      randomInt(MAX_EXTRA_DAYS + 1),
  })
  const midnight = end.startOf('day')
  const roundedUp = midnight < end ? midnight.plus({ days: 1 }) : midnight
  // past the largest Date, Luxon gives an invalid DateTime. Its value is NaN, so the comparison fails and we return LATEST_PAID_UNTIL
  return (
    roundedUp < LATEST_PAID_UNTIL ? roundedUp : LATEST_PAID_UNTIL
  ).toJSDate()
}

/**
 * Create a deposit for `userId`, and its PostFinance payment page when `gateway` is given
 *
 * @returns `not_allowed` for an interval not offered, a gateway `depositAllowed` refuses, or a gateway for a method PostFinance doesn't take. `lifetime` for a lifetime account, because it never pays
 * @throws PostFinanceError if the payment page can't be created. We keep no deposit then
 */
export async function createDeposit(
  userId: string,
  { recurringInterval, gateway }: DepositRequest,
): Promise<CreatedDeposit | 'not_allowed' | 'lifetime'> {
  const allowed = gateway
    ? PAYMENT_METHODS[gateway.method].postfinance !== null &&
      depositAllowed(gateway.method, recurringInterval, gateway.amount)
    : recurringInterval === null ||
      RECURRING_INTERVALS.includes(recurringInterval)
  if (!allowed) {
    return 'not_allowed'
  }
  const [user] = await db
    .select({ lifetime: users.lifetime })
    .from(users)
    .where(eq(users.id, userId))
  if (user?.lifetime) {
    return 'lifetime'
  }
  const deposit = await insertDeposit({ userId, recurringInterval })
  if (!gateway) {
    return { deposit, link: null }
  }
  try {
    const page = await createPaymentPage({
      ...gateway,
      transactionId: deposit.transactionId,
      recurring: recurringInterval !== null,
    })
    await db
      .update(deposits)
      .set({ chargeTransactionId: page.id })
      .where(eq(deposits.id, deposit.id))
    return { deposit, link: page.link }
  } catch (err) {
    await db.delete(deposits).where(eq(deposits.id, deposit.id))
    throw err
  }
}

/**
 * Insert a deposit under a new transaction id, drawing it again while it is taken
 */
async function insertDeposit(
  values: Pick<typeof deposits.$inferInsert, 'userId' | 'recurringInterval'>,
): Promise<DepositView> {
  let inserted: DepositView | undefined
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
    .select({ ...viewColumns, tokenId: deposits.tokenId })
    .from(deposits)
    .where(eq(deposits.userId, userId))
    .orderBy(deposits.updatedOn)
  // the stored interval of a card deposit only changes when its next charge is credited
  return rows.map(({ tokenId, ...deposit }) => ({
    ...deposit,
    recurringInterval:
      tokenId === null || deposit.recurringInterval === null
        ? deposit.recurringInterval
        : renewalInterval(deposit.recurringInterval),
  }))
}

/**
 * Delete the deposit `id` of `userId`, and the PostFinance token renewals charge
 *
 * An open payment page stays payable until it expires. Its payment then matches nothing, so we refund it
 *
 * @throws PostFinanceError if PostFinance fails to delete the token. We keep the deposit then
 */
export async function cancelDeposit(
  userId: string,
  id: string,
): Promise<'cancelled' | 'not_found'> {
  const owned = and(eq(deposits.id, id), eq(deposits.userId, userId))
  const [deposit] = await db
    .select({ tokenId: deposits.tokenId })
    .from(deposits)
    .where(owned)
  if (!deposit) {
    return 'not_found'
  }
  if (deposit.tokenId !== null) {
    await deleteToken(deposit.tokenId)
  }
  // an admin may have credited it meanwhile
  const deleted = await db
    .delete(deposits)
    .where(owned)
    .returning({ id: deposits.id })
  return deleted.length > 0 ? 'cancelled' : 'not_found'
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
      paidUntil: users.paidUntil,
      lifetime: users.lifetime,
    })
    .from(deposits)
    .innerJoin(users, eq(users.id, deposits.userId))
    .where(where)
    .limit(1)
    .for('update')
  return found
}

/**
 * The UTC day the next payment of a recurring deposit is due: `recurringInterval` months after `updatedOn`
 */
function dueOn(updatedOn: string, recurringInterval: number): string {
  return DateTime.fromISO(updatedOn, { zone: 'utc' })
    .plus({ months: recurringInterval })
    .toISODate()!
}

/**
 * The UTC day `days` days after the UTC day `day`
 */
function addDays(day: string, days: number): string {
  return DateTime.fromISO(day, { zone: 'utc' }).plus({ days }).toISODate()!
}

/**
 * Set the `paidUntil` of the user of `deposit`, then delete the deposit, unless it is recurring
 *
 * A recurring deposit starts its interval again today. With a token, its next charge is due at the end of that interval
 *
 * @param tokenId The PostFinance token renewals charge. We store it on a recurring deposit at its first payment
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
  await tx.update(users).set({ paidUntil }).where(eq(users.id, deposit.userId))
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
      nextChargeOn: tokenId === null ? null : dueOn(today, recurringInterval),
      chargeTransactionId: null,
    })
    .where(eq(deposits.id, deposit.id))
}

/**
 * Credit a fulfilled PostFinance transaction to the deposit it matches, once
 *
 * Any other transaction is refunded, and its token deleted. That covers a transaction matching no deposit, in a currency other than CHF, of no amount, or for a lifetime account
 *
 * @throws PostFinanceError if the refund fails. The transaction then stays unhandled, for the next delivery or renewal run
 */
async function settle(transaction: PostFinanceTransaction): Promise<void> {
  // its row in postfinance_transactions may be gone, so it may have been handled already
  if (transaction.completedOn.getTime() < Date.now() - POSTFINANCE_RETENTION) {
    log.error(
      'Ignored a PostFinance transaction completed too long ago, an admin has to credit or refund it',
      { transactionId: transaction.id },
    )
    return
  }
  await db.transaction(async (tx) => {
    // a concurrent delivery of the same transaction waits here until we commit, then finds it handled
    const [fresh] = await tx
      .insert(postFinanceTransactions)
      .values({ id: transaction.id })
      .onConflictDoNothing()
      .returning({ id: postFinanceTransactions.id })
    if (!fresh) {
      return
    }
    const reference = normalizeTransactionId(transaction.merchantReference)
    const deposit =
      reference && transaction.currency === 'CHF' && transaction.amount > 0
        ? await lockDeposit(tx, eq(deposits.transactionId, reference))
        : undefined
    if (deposit && !deposit.lifetime) {
      const tokenId = deposit.tokenId ?? transaction.tokenId
      await credit(
        tx,
        deposit,
        amountToPaidUntil(deposit.paidUntil, transaction.amount),
        tokenId,
      )
      // nothing can charge it again
      if (deposit.recurringInterval !== null && tokenId === null) {
        await tx.delete(deposits).where(eq(deposits.id, deposit.id))
      }
      // a token the deposit doesn't keep would stay on file with the card
      if (transaction.tokenId !== null && transaction.tokenId !== tokenId) {
        await deleteToken(transaction.tokenId)
      }
      return
    }
    // inside the transaction, so a failed call leaves the transaction unhandled
    await refund(transaction.id, transaction.amount)
    if (transaction.tokenId !== null) {
      await deleteToken(transaction.tokenId)
    }
  })
}

/**
 * Read the key id and the signature from PostFinance's `x-signature` header
 */
function parseSignature(
  header: string,
): { keyId: string; signature: Buffer } | undefined {
  const fields = new Map(
    header.split(/,\s*/).map((field) => {
      const at = field.indexOf('=')
      return [field.slice(0, at), field.slice(at + 1)] as const
    }),
  )
  const keyId = fields.get('keyId')
  const signature = fields.get('signature')
  if (
    fields.get('algorithm') !== 'SHA256withECDSA' ||
    !keyId ||
    // it goes into the path of a request to PostFinance
    !isUuid(keyId) ||
    !signature
  ) {
    return undefined
  }
  return { keyId, signature: Buffer.from(signature, 'base64') }
}

/**
 * Returns the HTTP status to answer a PostFinance webhook delivery whose signature fails, or undefined if it verifies
 */
async function refuseSignature(
  body: Buffer,
  header: string | undefined,
): Promise<number | undefined> {
  const parsed = header ? parseSignature(header) : undefined
  if (!parsed) {
    return 401
  }
  let key
  try {
    key = await webhookKey(parsed.keyId)
  } catch (err) {
    if (err instanceof PostFinanceError && err.permanent) {
      return 401
    }
    log.error(err, 'Failed to fetch a PostFinance signing key')
    return 500
  }
  try {
    return verify('sha256', body, key, parsed.signature) ? undefined : 401
  } catch {
    // a signature that isn't DER
    return 401
  }
}

/**
 * Fields we read from a PostFinance webhook delivery. We never trust its `state`, and read the entity back instead
 */
interface WebhookDelivery {
  entityId: number
  listenerEntityTechnicalName: string
}

/**
 * Handle a PostFinance webhook delivery
 *
 * A fulfilled transaction is settled. A failed one deletes the deposit its payment page was for. A refund the payer started, such as a chargeback, deletes its token and the deposit holding it, so the card is never charged again. The credit stays
 *
 * We read the entity back from PostFinance, since the delivery holds no amount or reference. We still check the signature. Without it, a payer could post their own transaction after we forgot it, and we would refund a payment we credited
 *
 * @param body The raw body, which `signature` signs
 * @param signature The `x-signature` header
 * @returns The HTTP status to answer. PostFinance retries a delivery answered with anything but 2xx, and deactivates a listener that keeps failing
 */
export async function handlePostFinanceWebhook(
  body: Buffer,
  signature: string | undefined,
): Promise<number> {
  const refused = await refuseSignature(body, signature)
  if (refused) {
    return refused
  }
  let delivery: Partial<WebhookDelivery> | undefined
  try {
    delivery = JSON.parse(body.toString('utf8'))
  } catch {
    // PostFinance signed it, so answering 400 would only make it retry
  }
  const { entityId, listenerEntityTechnicalName } = delivery ?? {}
  if (typeof entityId !== 'number') {
    log.error(
      'Ignored a signed PostFinance webhook delivery without an entity id',
    )
    return 200
  }
  try {
    if (listenerEntityTechnicalName === 'Transaction') {
      const transaction = await readTransaction(entityId)
      if (transaction.state === 'FULFILL') {
        await settle(transaction)
      } else if (transaction.state === 'FAILED') {
        await deleteFailedDeposit(transaction.id)
      }
    } else if (listenerEntityTechnicalName === 'Refund') {
      await deleteReversedToken(entityId)
    }
  } catch (err) {
    // the same request would fail again, and retrying until PostFinance deactivates the listener would stop every credit
    if (err instanceof PostFinanceError && err.permanent) {
      log.error(err, 'PostFinance refused a call for a webhook delivery')
      return 200
    }
    log.error(err, 'Failed to handle a PostFinance webhook delivery')
    return 500
  }
  return 200
}

/**
 * Delete the deposit of the payment page whose transaction `transactionId` failed, such as when the payer cancelled
 *
 * We keep a deposit holding a token, because a failed renewal charge is tried again. A deposit credited another way no longer holds the page's transaction, so we keep it too
 */
async function deleteFailedDeposit(transactionId: number): Promise<void> {
  await db
    .delete(deposits)
    .where(
      and(
        eq(deposits.chargeTransactionId, transactionId),
        isNull(deposits.tokenId),
      ),
    )
}

/**
 * If the refund `refundId` is a reversal the payer started, delete the token of the transaction it refunds, and the deposit holding it
 *
 * Both deletes are idempotent, so a retried delivery needs no record
 */
async function deleteReversedToken(refundId: number): Promise<void> {
  const { type, transactionId } = await readRefund(refundId)
  if (!REVERSALS.includes(type)) {
    return
  }
  const { tokenId } = await readTransaction(transactionId)
  if (tokenId === null) {
    return
  }
  await deleteToken(tokenId)
  await db.delete(deposits).where(eq(deposits.tokenId, tokenId))
}

/**
 * A recurring card deposit the renewal scheduler looks at
 */
interface DueDeposit extends DepositView {
  tokenId: number | null
  nextChargeOn: string | null
  chargeTransactionId: number | null
  lifetime: boolean
}

/**
 * Delete the queued PostFinance tokens, at PostFinance and then from the queue
 *
 * @param tokenIds Only delete these tokens, if they are queued. Without it, we delete every queued token
 * @returns The tokens PostFinance failed to delete. They stay in the queue for the next try
 */
export async function deleteQueuedTokens(
  tokenIds?: number[],
): Promise<number[]> {
  const queued = await db
    .select({ tokenId: postFinanceTokenDeletions.tokenId })
    .from(postFinanceTokenDeletions)
    .where(tokenIds && inArray(postFinanceTokenDeletions.tokenId, tokenIds))
  const failed: number[] = []
  for (const { tokenId } of queued) {
    try {
      await deleteToken(tokenId)
      await db
        .delete(postFinanceTokenDeletions)
        .where(eq(postFinanceTokenDeletions.tokenId, tokenId))
    } catch (err) {
      log.error(err, 'Failed to delete the token of a deleted account', {
        tokenId,
      })
      failed.push(tokenId)
    }
  }
  return failed
}

/**
 * Charge the token of every recurring card deposit whose `nextChargeOn` has come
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
      lifetime: users.lifetime,
    })
    .from(deposits)
    .innerJoin(users, eq(users.id, deposits.userId))
    .where(and(isNotNull(deposits.tokenId), lte(deposits.nextChargeOn, today)))
  for (const deposit of due) {
    try {
      await chargeDeposit(deposit, today)
    } catch (err) {
      // the claim already moved `nextChargeOn` to the next try
      log.error(err, 'Failed to charge a renewal', { depositId: deposit.id })
    }
  }
}

async function chargeDeposit(deposit: DueDeposit, today: string) {
  // only a recurring deposit holds a token, and `nextChargeOn` is set whenever `tokenId` is
  const tokenId = deposit.tokenId!
  const recurringInterval = deposit.recurringInterval!
  const dueDay = dueOn(deposit.updatedOn, recurringInterval)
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

  if (deposit.lifetime) {
    await deleteToken(tokenId)
    await remove()
    return
  }
  let underWay = false
  if (deposit.chargeTransactionId !== null) {
    const last = await readTransaction(deposit.chargeTransactionId)
    // also covers a webhook that never arrived
    if (last.state === 'FULFILL') {
      await settle(last)
      return
    }
    underWay = UNDER_WAY.includes(last.state)
  }
  // a charge still under way that completes later matches no deposit, so it is refunded
  if (today > tries.at(-1)!) {
    await deleteToken(tokenId)
    await remove()
    return
  }
  // charging again could charge twice
  if (underWay) {
    return
  }
  const charge = await createCharge({
    tokenId,
    amount: renewalInterval(recurringInterval) * MONTHLY_PRICE,
    transactionId: deposit.transactionId,
  })
  if (charge === 'token_gone') {
    await remove()
    return
  }
  // a crash before this line leaves a transaction nothing processes, so nothing is charged
  await db
    .update(deposits)
    .set({ chargeTransactionId: charge })
    .where(eq(deposits.id, deposit.id))
  const processed = await processCharge(charge)
  // any other answer waits for the next try, which reads the charge again
  if (processed.state === 'FULFILL') {
    await settle(processed)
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
 * A recurring deposit can be credited any number of times. The admin interface on the Naito One website has to stop a double submit
 *
 * @param transactionId As the person typed it, spaces included
 * @returns `lifetime` if the deposit's account has lifetime, so the admin has to return the payment
 */
export async function creditManualDeposit(
  transactionId: string,
  amount: number,
): Promise<'credited' | 'not_found' | 'not_allowed' | 'lifetime'> {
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
    if (deposit.lifetime) {
      return 'lifetime'
    }
    await credit(tx, deposit, amountToPaidUntil(deposit.paidUntil, amount))
    return 'credited'
  })
}
