import { reportFailure } from '../stats/stats.service'
import {
  and,
  eq,
  inArray,
  not,
  sql,
  TransactionRollbackError,
} from 'drizzle-orm'
import { Duration } from 'luxon'
import { randomInt } from 'node:crypto'
import {
  db,
  ensureListening,
  lostNotificationHandlers,
  subscriber,
  type Executor,
} from '../db/database'
import {
  apiKeys,
  deposits,
  importTemplates,
  seenTips,
  knownUsers,
  payrexxTokenDeletions,
  supportProofs,
  users,
  walletGrants,
  wallets,
} from '../db/schema'
import { deleteQueuedTokens } from '../deposits/deposits.service'
import { takeSeat } from './openBeta'
import { creditedPaidUntil } from '../lib/paidUntil'
import { claimInvite, inviteReserves } from '../invites/invites.service'
import { paymentsOn } from '../deposits/providers'
import { deleteOtherSessions } from '../sessions/sessions.service'
import { sHASH, verifySHASH } from '../lib/crypto'
import {
  GRACE_PERIOD,
  normalizeProofCode,
  PROOF_CODE_LENGTH,
} from '../lib/shared'
import { acceptWrites } from '../sync/engine'
import { getSyncTable } from '../sync/registry'
import { storageUsage } from '../sync/storage'
import { createDrizzleSyncStore } from '../sync/store'
import { importTemplatesSync } from '../sync/tables/importTemplates'
import { seenTipsSync } from '../sync/tables/seenTips'
import { knownUsersSync } from '../sync/tables/knownUsers'
import { userDomain } from '../sync/tables/domains'
import { issuedWalletGrantsSync } from '../sync/tables/walletGrants'
import { Caller, InvalidRowError, Row } from '../sync/types'
import { findSessionPayment, paidUntil, paidUp, type Payment } from './payments'
import {
  cancelQueuedSubscriptions,
  queueCancellations,
} from '../stores/stores.service'
import { WORDS } from './words'

/**
 * Public keys a peer needs to encrypt for a user and verify their signatures, as base64 (docs/security-whitepaper.md, Section 7.1)
 */
export interface PublishedKeys {
  encryptionPublicKey: string
  signingPublicKey: string
  encryptionPublicKeySignature: string
  /**
   * Account suite as `PBKDF_KDF_KGenE_KGenS` (docs/security-whitepaper.md, Section 4)
   */
  cipherSuite: string
}

/**
 * Key material of an account, binary values as base64 (docs/security-whitepaper.md, Section 5.2)
 */
export interface AccountKeys extends PublishedKeys {
  /**
   * Salt of the account, as base64
   */
  salt: string
  authKey: string // we store sHASH of the base64 text, because sHASH only takes UTF-8
}

export interface NewUser extends AccountKeys {
  username: string
}

/**
 * Thrown when a rewritten row isn't newer than the stored row
 *
 * The `replace_if_newer` trigger then keeps the stored row, which uses the old keys
 */
export class StaleRowError extends Error {}

/**
 * Why `createUser` refused an account. A refusal changes nothing in the database
 *
 * `openBetaFull`: every open beta seat is taken. Until the open beta ends, only an invite can sign up
 */
export type SignupRefusal =
  'registrationClosed' | 'inviteInvalid' | 'usernameTaken' | 'openBetaFull'

/**
 * Returns true if anyone may sign up without an invite. Only `OPEN_REGISTRATION=true` opens registration, so a server without configuration is closed
 */
function registrationOpen(): boolean {
  return process.env.OPEN_REGISTRATION === 'true'
}

/**
 * Create a user and return their id, and the months they got for free if they took an open beta seat. `invite` is the token of their invite link, needed while registration is closed
 */
export async function createUser(
  user: NewUser,
  invite?: string,
  now = new Date(),
): Promise<{ userId: string; freeMonths: number | null } | SignupRefusal> {
  if (invite === undefined && !registrationOpen()) {
    return 'registrationClosed'
  }
  const authKeyHash = await sHASH(user.authKey)
  let refusal: SignupRefusal = 'usernameTaken'
  try {
    return await db.transaction(async (tx) => {
      if (
        invite !== undefined &&
        !(await claimInvite(tx, invite, user.username, now))
      ) {
        return 'inviteInvalid'
      }
      if (await inviteReserves(tx, user.username, now)) {
        tx.rollback()
      }
      const [created] = await tx
        .insert(users)
        .values({
          username: user.username,
          salt: user.salt,
          authKeyHash,
          encryptionPublicKey: user.encryptionPublicKey,
          signingPublicKey: user.signingPublicKey,
          encryptionPublicKeySignature: user.encryptionPublicKeySignature,
          cipherSuite: user.cipherSuite,
        })
        .onConflictDoNothing({ target: users.username })
        .returning({ id: users.id })
      if (!created) {
        tx.rollback()
      }
      // after the insert, so a taken username never waits for the seat row
      const seat = paymentsOn() ? await takeSeat(tx, now) : null
      if (seat === 'full' && invite === undefined) {
        refusal = 'openBetaFull'
        tx.rollback()
      }
      const freeMonths = typeof seat === 'number' ? seat : null
      if (freeMonths !== null) {
        await tx
          .update(users)
          .set({
            paidUntil: creditedPaidUntil(
              null,
              Duration.fromObject({ months: freeMonths }),
            ),
            // as a payment does, so nothing keeps when the account signed up
            createdAt: null,
          })
          .where(eq(users.id, created!.id))
      }
      return { userId: created!.id, freeMonths }
    })
  } catch (err) {
    // rolling back gives back the invite we claimed
    if (err instanceof TransactionRollbackError) {
      return refusal
    }
    throw err
  }
}

/**
 * Returns the id of the user if `authKey` is theirs, otherwise undefined
 */
export async function authenticateUser(
  username: string,
  authKey: string,
): Promise<string | undefined> {
  const [user] = await db
    .select({ id: users.id, authKeyHash: users.authKeyHash })
    .from(users)
    .where(eq(users.username, username))
  if (!user || !(await verifySHASH(user.authKeyHash, authKey))) {
    return undefined
  }
  return user.id
}

export async function findPublishedKeys(
  userId: string,
): Promise<PublishedKeys | undefined> {
  const [user] = await db
    .select({
      encryptionPublicKey: users.encryptionPublicKey,
      signingPublicKey: users.signingPublicKey,
      encryptionPublicKeySignature: users.encryptionPublicKeySignature,
      cipherSuite: users.cipherSuite,
    })
    .from(users)
    .where(eq(users.id, userId))
  return user
}

/**
 * Result of `replaceKeys`
 *
 * - `replaced`: the keys and the rows depending on them are replaced
 * - `wrong_auth_key`: `authKey` isn't the account's
 * - `payment_required`: the account has no time paid. The change starts a rotation of every wallet it owns, which needs time paid
 */
export type ReplaceKeysResult =
  'replaced' | 'wrong_auth_key' | 'payment_required'

/**
 * Rows signed or sealed with the account's keys, as their sync registrations accept them
 */
export interface UserRows {
  /** Every grant the account issued that isn't dropped */
  grants: Row[]
  /** Every entry of the account's list, deleted ones too */
  knownUsers: Row[]
  /** Every template of the account, deleted ones too */
  importTemplates: Row[]
  /** Every seen tip of the account, deleted ones too */
  seenTips: Row[]
}

/**
 * Replace the keys of the account, store the rows depending on them rewritten with the new keys, log out every other session and delete every API key (docs/security-whitepaper.md, Section 5.4)
 *
 * We delete the API keys because whoever had the old password could have created one. Such a key would keep reaching the wallets shared with the user
 *
 * We do it in one transaction, so a failure can't leave wallets wrapped for keys the user no longer has. The rows go through their sync registrations, so they get the same checks as on a stream
 *
 * @param authKey The current `authKey` of the account
 * @throws InvalidRowError if a row is left out
 * @throws StaleRowError if a row wasn't newer than the stored version
 * @throws StorageFullError if the rows grow past the user's storage limit
 * @throws The error of the first row a stream would refuse, such as a ProtectionError
 */
export async function replaceKeys(
  caller: Caller,
  authKey: string,
  keys: AccountKeys,
  rows: UserRows,
): Promise<ReplaceKeysResult> {
  const { userId } = caller

  return db.transaction(async (tx) => {
    // lock the user, so a second password change waits for this one and then fails the check
    // both slow hashes run under the lock, but it only blocks other changes to the same account
    const [user] = await tx
      .select({
        authKeyHash: users.authKeyHash,
        paidUntil,
      })
      .from(users)
      .where(eq(users.id, userId))
      .for('update')
    if (!user || !(await verifySHASH(user.authKeyHash, authKey))) {
      return 'wrong_auth_key'
    }
    if (!paidUp(user.paidUntil, new Date())) {
      return 'payment_required'
    }
    const authKeyHash = await sHASH(keys.authKey)
    // before writing anything, so we wait for the batches of other sessions instead of holding a row they wait for
    await deleteOtherSessions(userId, caller.sessionId, tx)
    await tx.delete(apiKeys).where(eq(apiKeys.userId, userId))

    await assertComplete(
      rows.grants,
      tx
        .select({ id: walletGrants.id })
        .from(walletGrants)
        .where(
          and(eq(walletGrants.grantedBy, userId), not(walletGrants.deleted)),
        ),
      'grant',
    )
    await assertComplete(
      rows.knownUsers,
      tx
        .select({ id: knownUsers.id })
        .from(knownUsers)
        .where(eq(knownUsers.ownerId, userId)),
      'known-users entry',
    )
    await assertComplete(
      rows.importTemplates,
      tx
        .select({ id: importTemplates.id })
        .from(importTemplates)
        .where(eq(importTemplates.ownerId, userId)),
      'import template',
    )
    await assertComplete(
      rows.seenTips,
      tx
        .select({ id: seenTips.id })
        .from(seenTips)
        .where(eq(seenTips.ownerId, userId)),
      'seen tip',
    )

    await tx
      .update(users)
      .set({
        salt: keys.salt,
        authKeyHash,
        encryptionPublicKey: keys.encryptionPublicKey,
        signingPublicKey: keys.signingPublicKey,
        encryptionPublicKeySignature: keys.encryptionPublicKeySignature,
        cipherSuite: keys.cipherSuite,
      })
      .where(eq(users.id, userId))

    const store = createDrizzleSyncStore(tx)
    const { stored, refused } = await acceptWrites(
      userDomain,
      caller,
      userId,
      [
        { table: issuedWalletGrantsSync.name, rows: rows.grants },
        { table: knownUsersSync.name, rows: rows.knownUsers },
        { table: importTemplatesSync.name, rows: rows.importTemplates },
        { table: seenTipsSync.name, rows: rows.seenTips },
      ],
      store,
      { storageUsage },
    )
    // the keys change for every row or for none
    if (refused[0]) {
      throw refused[0].error
    }
    for (const { table, rows: written } of stored) {
      const config = getSyncTable(table)
      const ids = written.map((row) => row[config.keys.id] as string)
      const current = new Map(
        (await store.selectByIdsInDomain(config, userId, ids)).map((row) => [
          row[config.keys.id],
          row[config.keys.opTime] as Date,
        ]),
      )
      for (const row of written) {
        const opTime = row[config.keys.opTime] as Date
        if (current.get(row[config.keys.id])?.valueOf() !== opTime.valueOf()) {
          throw new StaleRowError(
            `${config.name} row ${row[config.keys.id]} is older than the stored one`,
          )
        }
      }
    }

    return 'replaced'
  })
}

/**
 * Delete the account of `userId`, with every wallet it issued a grant on. So a wallet it shared is deleted for everyone
 *
 * The Payrexx tokens of its deposits and its running Google Play subscriptions are queued, then deleted and cancelled. Nothing may stop a user from deleting their account, so what Payrexx or Google fail to delete or cancel stays queued for the renewal scheduler
 *
 * @returns Which of Payrexx and Google failed. The user may then have to ask us to stop their recurring payment, or cancel their subscription in Google Play
 */
export async function deleteAccount(
  userId: string,
): Promise<{ tokensDeleted: boolean; subscriptionsCancelled: boolean }> {
  const queued = await db.transaction((tx) => removeAccount(tx, userId))
  return {
    tokensDeleted: await deleteTokensNow(queued.tokenIds),
    subscriptionsCancelled: await cancelSubscriptionsNow(queued.purchaseTokens),
  }
}

/**
 * Delete the account of `userId` through `executor`, like `deleteAccount`, but only queue its Payrexx tokens and Google Play subscriptions
 *
 * @returns What we queued
 */
export async function removeAccount(
  executor: Executor,
  userId: string,
): Promise<{ tokenIds: number[]; purchaseTokens: string[] }> {
  // a write referencing the user, such as a new grant, waits for us and then fails, instead of making our delete of the user fail
  await executor
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .for('update')
  const tokenIds = await cancelDeposits(executor, userId)
  const purchaseTokens = await queueCancellations(executor, userId)
  // a wallet has no owner column. Only its owner issues grants on it, and their grants reference the user without ON DELETE
  await executor
    .delete(wallets)
    .where(
      inArray(
        wallets.id,
        executor
          .select({ id: walletGrants.walletId })
          .from(walletGrants)
          .where(eq(walletGrants.grantedBy, userId)),
      ),
    )
  await executor.delete(users).where(eq(users.id, userId))
  return { tokenIds, purchaseTokens }
}

/**
 * Delete the deposits of `userId`, and queue the Payrexx tokens their renewals charge
 *
 * A payment being credited finishes first. A payment arriving later matches no deposit, and is refunded
 *
 * @returns The queued tokens
 */
async function cancelDeposits(
  executor: Executor,
  userId: string,
): Promise<number[]> {
  const cancelled = await executor
    .delete(deposits)
    .where(eq(deposits.userId, userId))
    .returning({ tokenId: deposits.tokenId })
  const tokenIds = cancelled.flatMap(({ tokenId }) =>
    tokenId === null ? [] : [tokenId],
  )
  if (tokenIds.length > 0) {
    await executor
      .insert(payrexxTokenDeletions)
      .values(tokenIds.map((tokenId) => ({ tokenId })))
      .onConflictDoNothing()
  }
  return tokenIds
}

/**
 * Delete the queued `tokenIds` at Payrexx, once the change that queued them is committed
 *
 * The change is done, so a failure here must not fail the request. The renewal timer retries every queued token
 *
 * @returns False if Payrexx failed to delete one
 */
async function deleteTokensNow(tokenIds: number[]): Promise<boolean> {
  try {
    return (await deleteQueuedTokens(tokenIds)).length === 0
  } catch (err) {
    reportFailure('Failed to delete the tokens of cancelled deposits', err)
    return false
  }
}

/**
 * Cancel the queued Google Play subscriptions `purchaseTokens`, once the deletion that queued them is committed
 *
 * The deletion is done, so a failure here must not fail the request. The renewal timer retries every queued subscription
 *
 * @returns False if Google failed to cancel one
 */
async function cancelSubscriptionsNow(
  purchaseTokens: string[],
): Promise<boolean> {
  try {
    return (await cancelQueuedSubscriptions(purchaseTokens)).length === 0
  } catch (err) {
    reportFailure(
      'Failed to cancel the Google Play subscriptions of a deleted account',
      err,
    )
    return false
  }
}

/**
 * Make sure `sent` contains every row of `stored`
 *
 * @throws InvalidRowError if a row is missing
 */
async function assertComplete(
  sent: { id?: unknown }[],
  stored: Promise<{ id: string }[]>,
  what: string,
) {
  const ids = new Set(sent.map((row) => row.id))
  const missing = (await stored).find((row) => !ids.has(row.id))
  if (missing) {
    throw new InvalidRowError(`The ${what} ${missing.id} was left out`)
  }
}

export type KeyDerivation = Pick<AccountKeys, 'salt' | 'cipherSuite'>

export async function findKeyDerivation(
  username: string,
): Promise<KeyDerivation | undefined> {
  const [user] = await db
    .select({ salt: users.salt, cipherSuite: users.cipherSuite })
    .from(users)
    .where(eq(users.username, username))
  return user
}

/**
 * Number of usernames checked in one query
 */
// the odds that every candidate is taken drop sharply with each one, and a round costs one query either way
const CANDIDATES_PER_ROUND = 8

/**
 * Number of rounds before giving up. Only happens when nearly every word pair is taken
 */
const ROUNDS = 4

/**
 * Draw two different random words from `WORDS`, joined by a dash. The username may be taken
 */
function drawUsername(): string {
  const first = randomInt(WORDS.length)
  // skip past the first word, so the two words always differ without drawing again
  const second = (first + 1 + randomInt(WORDS.length - 1)) % WORDS.length
  return `${WORDS[first]}-${WORDS[second]}`
}

/**
 * Get a random username nobody uses yet (docs/security-whitepaper.md, Section 5.6)
 *
 * We don't reserve it. Two clients can get the same username, and the second registration then fails on the unique constraint. The client asks again in that case
 *
 * @throws Error if every candidate was taken
 */
export async function getUniqueRandomUsername(): Promise<string> {
  for (let round = 0; round < ROUNDS; round++) {
    const candidates = new Set<string>()
    while (candidates.size < CANDIDATES_PER_ROUND) {
      candidates.add(drawUsername())
    }

    const taken = await db
      .select({ username: users.username })
      .from(users)
      .where(inArray(users.username, [...candidates]))
    for (const { username } of taken) {
      candidates.delete(username)
    }

    const [free] = candidates
    if (free) {
      return free
    }
  }
  throw new Error(
    `no free username in ${ROUNDS * CANDIDATES_PER_ROUND} candidates`,
  )
}

/**
 * Set how much the account `username` may store, in MB, or `null` for the default
 *
 * @returns False if no account has this username
 */
export async function setStorageLimit(
  username: string,
  limitMb: number | null,
  executor: Executor = db,
): Promise<boolean> {
  const updated = await executor
    .update(users)
    .set({ storageLimitMb: limitMb })
    .where(eq(users.username, username))
    .returning({ id: users.id })
  return updated.length > 0
}

/**
 * How long support lets an expired account read, in ms. Long enough for its owner to log in and export their wallets
 */
export const READ_WINDOW = Duration.fromObject({ days: 14 }).toMillis()

/**
 * How long a support proof waits for support to take it, in ms. The cleanup then deletes it
 */
export const PROOF_RETENTION = Duration.fromObject({ days: 30 }).toMillis()

/**
 * What support sees of an account, once its owner proved it is theirs
 */
export interface AccountStatus extends Omit<
  Payment,
  'createdAt' | 'store' | 'renews' | 'activeUntil' | 'depositsExpireOn'
> {
  username: string
  /**
   * See `users.storageLimitMb`
   */
  storageLimitMb: number | null
}

const accountStatus = {
  username: users.username,
  paidUntil,
  readableUntil: users.readableUntil,
  storageLimitMb: users.storageLimitMb,
}

/**
 * Link the support proof code `typed` to `userId`, so support can learn which account is theirs
 *
 * - `claimed`: the code is linked to `userId`, now or by an earlier call
 * - `taken`: another account entered the code first
 * - `malformed`: the code doesn't have the length support gives out
 */
export async function claimProof(
  userId: string,
  typed: string,
): Promise<'claimed' | 'taken' | 'malformed'> {
  const code = normalizeProofCode(typed)
  if (code.length !== PROOF_CODE_LENGTH) {
    return 'malformed'
  }
  await db.insert(supportProofs).values({ code, userId }).onConflictDoNothing()
  const [proof] = await db
    .select({ userId: supportProofs.userId })
    .from(supportProofs)
    .where(eq(supportProofs.code, code))
  return proof?.userId === userId ? 'claimed' : 'taken'
}

/**
 * Delete the proof of the code `typed`, and return the account that entered it. Undefined if no account did
 */
export async function takeProof(
  typed: string,
): Promise<AccountStatus | undefined> {
  return db.transaction(async (tx) => {
    const [proof] = await tx
      .delete(supportProofs)
      .where(eq(supportProofs.code, normalizeProofCode(typed)))
      .returning({ userId: supportProofs.userId })
    if (!proof) {
      return undefined
    }
    const [account] = await tx
      .select(accountStatus)
      .from(users)
      .where(eq(users.id, proof.userId))
    return account
  })
}

/**
 * Get the account of `username`, as support sees it
 */
export async function findAccountStatus(
  username: string,
): Promise<AccountStatus | undefined> {
  const [account] = await db
    .select(accountStatus)
    .from(users)
    .where(eq(users.username, username))
  return account
}

/**
 * Let the account of `username` read for `READ_WINDOW` from now, whatever it paid
 *
 * @returns When the window ends. Undefined if no account has this username
 */
export async function openReadWindow(
  username: string,
): Promise<Date | undefined> {
  const [updated] = await db
    .update(users)
    .set({ readableUntil: new Date(Date.now() + READ_WINDOW) })
    .where(eq(users.username, username))
    .returning({ readableUntil: users.readableUntil })
  return updated?.readableUntil ?? undefined
}

/**
 * End the paid time of the account of `username` at once, for a refund: its grace period and read window end too, and its deposits are cancelled
 *
 * A `paidUntil` already further in the past stays, so the account's deletion date doesn't move
 *
 * @returns False if no account has this username
 */
export async function endPaidTime(username: string): Promise<boolean> {
  const tokenIds = await db.transaction(async (tx) => {
    const ended = new Date(Date.now() - GRACE_PERIOD)
    const [user] = await tx
      .update(users)
      .set({
        // raw SQL, because Drizzle has no LEAST. LEAST skips a null `paid_until`, so an account that never paid gets the end of its grace period
        paidUntil: sql`LEAST(${users.paidUntil}, ${ended.toISOString()}::timestamptz)`,
        readableUntil: null,
      })
      .where(eq(users.username, username))
      .returning({ id: users.id })
    return user ? cancelDeposits(tx, user.id) : undefined
  })
  if (!tokenIds) {
    return false
  }
  await deleteTokensNow(tokenIds)
  return true
}

/**
 * Postgres NOTIFY channel carrying the id of a user whose payment may have changed. Sent by the triggers of `0007_payment_changes.sql`
 */
const PAYMENT_CHANNEL = 'payment_changes'

// the callbacks of every running `watchPayment`, by user id. a single listener calls them, so a notification costs one map lookup
const paymentWatchers = new Map<string, Set<() => void>>()
let paymentListenerAdded = false

function addPaymentListener() {
  if (paymentListenerAdded) {
    return
  }
  paymentListenerAdded = true
  subscriber.notifications.on(PAYMENT_CHANNEL, (({
    userId,
  }: {
    userId: string
  }) => {
    for (const watcher of paymentWatchers.get(userId) ?? []) {
      watcher()
    }
  }) as never)
  lostNotificationHandlers.add(() => {
    for (const watchers of paymentWatchers.values()) {
      for (const watcher of watchers) {
        watcher()
      }
    }
  })
}

/**
 * Call `send` with the payment of the account of the session `sessionId`, then again each time it may have changed. We stop when `stop` settles or the session has ended
 *
 * One read runs at a time. Changes that arrive during a read are covered by the next one, so the last message sent is always the latest payment
 */
export async function watchPayment(
  userId: string,
  sessionId: string,
  send: (payment: Payment) => Promise<void>,
  stop: Promise<void>,
): Promise<void> {
  let due = true
  let stopped = false
  let wake = () => {}
  const watcher = () => {
    due = true
    wake()
  }
  void stop.then(() => {
    stopped = true
    wake()
  })
  // returns true once a read is due, false once we stop
  const changed = async () => {
    while (!due && !stopped) {
      await new Promise<void>((resolve) => (wake = resolve))
    }
    return !stopped
  }

  addPaymentListener()
  let watchers = paymentWatchers.get(userId)
  if (!watchers) {
    watchers = new Set()
    paymentWatchers.set(userId, watchers)
  }
  watchers.add(watcher)
  try {
    while (await changed()) {
      due = false
      // listening before each read means the read sees any change we weren't notified of. it also listens again after the listener failed
      await ensureListening(PAYMENT_CHANNEL)
      const payment = await findSessionPayment(sessionId, db)
      if (!payment) {
        return
      }
      await send(payment)
    }
  } finally {
    watchers.delete(watcher)
    if (watchers.size === 0) {
      paymentWatchers.delete(userId)
    }
  }
}
