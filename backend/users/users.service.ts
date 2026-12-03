import log from 'encore.dev/log'
import { and, count, eq, gt, inArray, not, or } from 'drizzle-orm'
import { randomInt } from 'node:crypto'
import { db, type Executor } from '../db/database'
import {
  deposits,
  importTemplates,
  knownUsers,
  postFinanceTokenDeletions,
  users,
  walletGrants,
  wallets,
} from '../db/schema'
import { deleteQueuedTokens } from '../deposits/deposits.service'
import { postFinanceConfigured } from '../deposits/postfinance'
import { deleteOtherSessions } from '../sessions/sessions.service'
import { sHASH, verifySHASH } from '../lib/crypto'
import { paidUp } from '../lib/shared'
import { acceptWrites } from '../sync/engine'
import { getSyncTable } from '../sync/registry'
import { storageUsage } from '../sync/storage'
import { createDrizzleSyncStore } from '../sync/store'
import { importTemplatesSync } from '../sync/tables/importTemplates'
import { knownUsersSync } from '../sync/tables/knownUsers'
import { userDomain } from '../sync/tables/domains'
import { issuedWalletGrantsSync } from '../sync/tables/walletGrants'
import { Caller, InvalidRowError, Row } from '../sync/types'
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
 * Create a user and return their id. Returns undefined if `username` is taken
 *
 * Without a payment provider nobody can pay, so the account gets lifetime. This is the default for someone self-hosting for personal or internal use
 */
export async function createUser(user: NewUser): Promise<string | undefined> {
  const [created] = await db
    .insert(users)
    .values({
      username: user.username,
      salt: user.salt,
      authKeyHash: await sHASH(user.authKey),
      encryptionPublicKey: user.encryptionPublicKey,
      signingPublicKey: user.signingPublicKey,
      encryptionPublicKeySignature: user.encryptionPublicKeySignature,
      cipherSuite: user.cipherSuite,
      lifetime: !postFinanceConfigured(),
    })
    .onConflictDoNothing({ target: users.username })
    .returning({ id: users.id })
  return created?.id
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

/**
 * Count the accounts with lifetime or with time paid beyond `now`. An account in its grace period doesn't count
 */
export async function countPaidUsers(
  executor: Executor = db,
  now = new Date(),
): Promise<number> {
  const [row] = await executor
    .select({ count: count() })
    .from(users)
    .where(or(users.lifetime, gt(users.paidUntil, now)))
  return row!.count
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
}

/**
 * Replace the keys of the account, store the rows depending on them rewritten with the new keys, and log out every other session (docs/security-whitepaper.md, Section 5.4)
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
        paidUntil: users.paidUntil,
        lifetime: users.lifetime,
      })
      .from(users)
      .where(eq(users.id, userId))
      .for('update')
    if (!user || !(await verifySHASH(user.authKeyHash, authKey))) {
      return 'wrong_auth_key'
    }
    if (!paidUp(user.paidUntil, user.lifetime, new Date())) {
      return 'payment_required'
    }
    const authKeyHash = await sHASH(keys.authKey)
    // before writing anything, so we wait for the batches of other sessions instead of holding a row they wait for
    await deleteOtherSessions(userId, caller.sessionId, tx)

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
 * The PostFinance tokens of its deposits are queued, then deleted. Nothing may stop a user from deleting their account, so a token PostFinance fails to delete stays queued for the renewal scheduler
 *
 * @returns False if PostFinance failed to delete a token. The user may have to ask us to cancel their recurring payment
 */
export async function deleteAccount(userId: string): Promise<boolean> {
  const tokenIds = await db.transaction(async (tx) => {
    // a write referencing the user, such as a new grant, waits for us and then fails, instead of making our delete of the user fail
    await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for('update')
    // locked, so a payment being credited finishes first. A payment arriving later matches no deposit, and is refunded
    const held = await tx
      .select({ tokenId: deposits.tokenId })
      .from(deposits)
      .where(eq(deposits.userId, userId))
      .for('update')
    const ids = held.flatMap(({ tokenId }) =>
      tokenId === null ? [] : [tokenId],
    )
    if (ids.length > 0) {
      await tx
        .insert(postFinanceTokenDeletions)
        .values(ids.map((tokenId) => ({ tokenId })))
        .onConflictDoNothing()
    }
    // a wallet has no owner column. Only its owner issues grants on it, and their grants reference the user without ON DELETE
    await tx
      .delete(wallets)
      .where(
        inArray(
          wallets.id,
          tx
            .select({ id: walletGrants.walletId })
            .from(walletGrants)
            .where(eq(walletGrants.grantedBy, userId)),
        ),
      )
    await tx.delete(users).where(eq(users.id, userId))
    return ids
  })
  // the account is gone, so a failure here must not fail the request. The renewal timer retries every queued token
  try {
    return (await deleteQueuedTokens(tokenIds)).length === 0
  } catch (err) {
    log.error(err, 'Failed to delete the tokens of a deleted account')
    return false
  }
}

/**
 * Make sure `sent` contains every row of `stored`
 *
 * @throws InvalidRowError if a row is missing
 */
async function assertComplete(
  sent: Row[],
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
