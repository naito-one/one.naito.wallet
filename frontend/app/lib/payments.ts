import { and, asc, eq, exists, ne, not, notExists, sql } from 'drizzle-orm'
import { shallowRef } from 'vue'
import * as schema from '~/db/schema'
import type { LocalDb, LocalTx } from '~/sync/store'
import { createCategoriser, type Categoriser } from './import/categorise'
import {
  amountCurrency,
  guessDecimal,
  parseAmount,
  type DecimalMark,
} from './import/sheet/values'
import { negateMoney, type Money } from './money'
import { insertRecords, type RecordInput } from './records'

/**
 * A payment the Apple Pay actions queued on the phone, in `PaymentIntents.swift`
 */
export interface Payment {
  id: string
  /**
   * The amount as Shortcuts wrote it, such as "CHF 12.50" or "12,50 €"
   */
  amount: string | null
  currency: string | null
  merchant: string | null
  /**
   * Name of the card the user paid with
   */
  card: string | null
  /**
   * Wallet and account the user chose in the action. Null for Other
   */
  walletId: string | null
  accountId: string | null
  /**
   * True if the user wants to check the record before it is stored
   */
  review: boolean
  /**
   * When the action ran
   */
  at: Date
}

/**
 * The payments the actions queued, in the phone's storage
 */
export interface PaymentQueue {
  list(): Promise<Payment[]>
  remove(ids: string[]): Promise<void>
}

/**
 * An account the actions offer, in a wallet the user can write to
 */
export interface PaymentAccount {
  walletId: string
  walletName: string
  accountId: string
  accountName: string
  currency: string
}

/**
 * Condition on `wallets` matching the wallets the user can write to, but demos. Same rule as `canWrite` in `useWalletItems`: a wallet without a grant of ours is our own
 */
function writableWallet(tx: LocalDb | LocalTx, userId: string | null) {
  const conditions = [
    not(schema.wallets.deleted),
    // a real payment never goes into made-up data
    notExists(
      tx
        .select({ id: schema.demoWallets.walletId })
        .from(schema.demoWallets)
        .where(eq(schema.demoWallets.walletId, schema.wallets.id)),
    ),
  ]
  // without a user account, there are no grants
  if (userId) {
    const readOnly = tx
      .select({ id: schema.walletGrants.id })
      .from(schema.walletGrants)
      .where(
        and(
          eq(schema.walletGrants.walletId, schema.wallets.id),
          eq(schema.walletGrants.userId, userId),
          not(schema.walletGrants.deleted),
          ne(schema.walletGrants.accessLevel, 'write'),
        ),
      )
    conditions.push(not(exists(readOnly)))
  }
  return and(...conditions)
}

/**
 * Accounts the actions offer: those of every wallet the user can write to
 */
export function paymentAccountsQuery(
  tx: LocalDb | LocalTx,
  userId: string | null,
) {
  return tx
    .select({
      // a live query keys its rows on the account's `id`, so the wallet's columns take other names
      walletId: sql<string>`${schema.wallets.id}`.as('wallet_id'),
      walletName: sql<string>`${schema.wallets.name}`.as('wallet_name'),
      accountId: schema.accounts.id,
      accountName: schema.accounts.name,
      currency: schema.accounts.currency,
    })
    .from(schema.accounts)
    .innerJoin(schema.wallets, eq(schema.wallets.id, schema.accounts.walletId))
    .where(and(not(schema.accounts.deleted), writableWallet(tx, userId)))
    .orderBy(asc(schema.wallets.created), asc(schema.accounts.name))
}

/**
 * A new record filled from a payment, for the user to check
 */
export interface PaymentReview {
  payment: Payment
  walletId: string
  /**
   * Null value when Shortcuts gave no amount, which the user types
   */
  input: Omit<RecordInput, 'value' | 'labelIds'> & { value: Money | null }
}

/**
 * The payment the record form shows, until the user saves it or closes the form
 */
export const reviewedPayment = shallowRef<{
  review: PaymentReview
  /**
   * Called once: the user saved the record, or closed the form and chose to keep the payment for later or discard it
   */
  done(outcome: 'saved' | 'later' | 'discard'): void
} | null>(null)

/**
 * The payments the user picks a wallet for, while the list of them is open
 */
export const unfiledPayments = shallowRef<{
  payments: Payment[]
  /**
   * Wallets the user can write to that have an account
   */
  wallets: { id: string; name: string }[]
  /**
   * The user picked the wallet of a payment, which closes the list
   */
  pick(payment: Payment, walletId: string): void
  /**
   * The user discarded one payment, which leaves the list
   */
  discard(payment: Payment): void
  /**
   * The user closed the list, keeping every payment for later or discarding them all
   */
  close(outcome: 'later' | 'discard'): void
} | null>(null)

/**
 * Payments we stored in one wallet without asking
 */
export interface RecordedPayments {
  walletId: string
  accountIds: string[]
  /**
   * Time of the first and the last payment
   */
  from: Date
  to: Date
  count: number
}

/**
 * Decimal mark of the phone's language, which Shortcuts writes amounts in
 */
function localDecimal(): DecimalMark {
  const mark = new Intl.NumberFormat()
    .formatToParts(1.5)
    .find((part) => part.type === 'decimal')?.value
  return mark === ',' ? ',' : '.'
}

/**
 * Read the amount of a payment as an expense
 *
 * @returns null if Shortcuts gave no amount we can read
 */
export function paymentValue(amount: string | null): Money | null {
  if (!amount) {
    return null
  }
  const value = parseAmount(amount, guessDecimal([amount]) ?? localDecimal())
  if (value === null) {
    return null
  }
  // an Apple Pay payment is always money out, whatever sign Shortcuts writes
  return value.startsWith('-') ? value : negateMoney(value)
}

/**
 * Currency of a payment, from the action's field or from the amount's text
 */
export function paymentCurrency(payment: Payment): string | null {
  return (
    payment.currency?.trim().toUpperCase() || amountCurrency(payment.amount)
  )
}

/**
 * Get a function returning the categoriser of a wallet, created once per wallet
 */
function walletCategorisers(tx: LocalDb) {
  const created = new Map<string, Promise<Categoriser>>()
  return (walletId: string) => {
    let categoriser = created.get(walletId)
    if (!categoriser) {
      categoriser = tx
        .select({ id: schema.wallets.id, idKey: schema.wallets.idKey })
        .from(schema.wallets)
        .where(eq(schema.wallets.id, walletId))
        .then(([wallet]) => createCategoriser(tx, wallet!, true))
      created.set(walletId, categoriser)
    }
    return categoriser
  }
}

/**
 * Fill a new record from a payment, on the given account, under the category the categoriser picks for its merchant
 */
function fillReview(
  categoriser: Categoriser,
  payment: Payment,
  account: PaymentAccount,
): PaymentReview {
  const value = paymentValue(payment.amount)
  return {
    payment,
    walletId: account.walletId,
    input: {
      accountId: account.accountId,
      // the categoriser reads the sign, so a payment without an amount still counts as an expense
      categoryId: categoriser({
        payee: payment.merchant,
        description: null,
        value: value ?? negateMoney('1'),
      }),
      payee: payment.merchant,
      description: null,
      datetime: payment.at,
      value,
    },
  }
}

/**
 * Fill a new record from a payment the user chose the wallet of, on the account named after its card, or else the wallet's first account
 *
 * @param accounts Accounts the actions offer, with at least one in `walletId`
 */
export async function paymentReview(
  tx: LocalDb,
  payment: Payment,
  walletId: string,
  accounts: PaymentAccount[],
): Promise<PaymentReview> {
  const inWallet = accounts.filter((one) => one.walletId === walletId)
  const card = payment.card?.trim().toLowerCase()
  const account =
    inWallet.find((one) => one.accountName.trim().toLowerCase() === card) ??
    inWallet[0]!
  const categoriser = await walletCategorisers(tx)(walletId)
  return fillReview(categoriser, payment, account)
}

/**
 * Store the payments we can file without asking, and sort the others into the ones the user checks in the record form and the ones the user picks a wallet for
 *
 * A payment goes in by itself when the user chose an account they can still write to, and it has an amount. A stored payment leaves the queue. The record takes the payment's id, so a payment whose removal failed is never stored twice
 */
export async function takePayments(
  tx: LocalDb,
  queue: PaymentQueue,
  userId: string | null,
): Promise<{
  recorded: RecordedPayments[]
  reviews: PaymentReview[]
  /**
   * Payments without an account the user can write to, such as those on Other
   */
  unfiled: Payment[]
}> {
  const payments = (await queue.list()).sort(
    (a, b) => a.at.getTime() - b.at.getTime(),
  )
  if (payments.length === 0) {
    return { recorded: [], reviews: [], unfiled: [] }
  }
  const accounts = new Map(
    (await paymentAccountsQuery(tx, userId)).map((account) => [
      account.accountId,
      account,
    ]),
  )
  const categoriser = walletCategorisers(tx)

  const silent: PaymentReview[] = []
  const reviews: PaymentReview[] = []
  const unfiled: Payment[] = []
  for (const payment of payments) {
    const account = payment.accountId
      ? accounts.get(payment.accountId)
      : undefined
    if (!account) {
      unfiled.push(payment)
      continue
    }
    // a payment in another currency keeps its number, since we may have no rate for it
    const review = fillReview(
      await categoriser(account.walletId),
      payment,
      account,
    )
    // without an amount, the user types it in the form
    if (payment.review || review.input.value === null) {
      reviews.push(review)
    } else {
      silent.push(review)
    }
  }

  if (silent.length > 0) {
    await tx.transaction(async (inner) => {
      await insertRecords(
        inner,
        silent.map(({ payment, input }) => ({
          input: { ...input, value: input.value!, labelIds: [] },
          links: { id: payment.id },
        })),
        'keep',
      )
    })
    await queue.remove(silent.map(({ payment }) => payment.id))
  }

  const recorded = new Map<string, RecordedPayments>()
  for (const { walletId, input } of silent) {
    const batch = recorded.get(walletId)
    if (batch) {
      if (!batch.accountIds.includes(input.accountId)) {
        batch.accountIds.push(input.accountId)
      }
      batch.to = input.datetime
      batch.count += 1
    } else {
      recorded.set(walletId, {
        walletId,
        accountIds: [input.accountId],
        from: input.datetime,
        to: input.datetime,
        count: 1,
      })
    }
  }
  return { recorded: [...recorded.values()], reviews, unfiled }
}
