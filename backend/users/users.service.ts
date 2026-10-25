import { and, eq, inArray, not } from 'drizzle-orm'
import { randomInt } from 'node:crypto'
import { db } from '../db/database'
import {
  knownUsers as knownUsersTable,
  users,
  walletGrants,
} from '../db/schema'
import { deleteOtherSessions } from '../sessions/sessions.service'
import { sHASH, verifySHASH } from '../lib/crypto'
import { acceptWrites } from '../sync/engine'
import { getSyncTable } from '../sync/registry'
import { createDrizzleSyncStore } from '../sync/store'
import { knownUsersSync } from '../sync/tables/knownUsers'
import { userDomain } from '../sync/tables/domains'
import { issuedWalletGrantsSync } from '../sync/tables/walletGrants'
import { Caller, InvalidRowError, Row } from '../sync/types'
import { WORDS } from './words'

/**
 * Key material of an account, binary values as base64 (docs/security-whitepaper.md, Section 5.2)
 */
export interface AccountKeys {
  salt: string
  authKey: string // we store sHASH of the base64 text, because sHASH only takes UTF-8
  encryptionPublicKey: string
  signingPublicKey: string
  encryptionPublicKeySignature: string
  cipherSuite: string
}

export interface NewUser extends AccountKeys {
  username: string
}

/**
 * Public keys a peer needs to encrypt for a user and verify their signatures, as base64 (docs/security-whitepaper.md, Section 7.1)
 */
export interface PublishedKeys {
  encryptionPublicKey: string
  signingPublicKey: string
  encryptionPublicKeySignature: string
  /**
   * Account suite as `PBKDF_KDF_KGenE_KGenS`
   */
  cipherSuite: string
}

/**
 * Thrown when a rewritten row isn't newer than the stored row
 *
 * The `replace_if_newer` trigger then keeps the stored row, which uses the old keys
 */
export class StaleRowError extends Error {}

/**
 * Create a user and return their id. Returns undefined if `username` is taken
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
 * Replace the keys of the account, store its grants and known users rewritten with the new keys, and log out every other session (docs/security-whitepaper.md, Section 5.4)
 *
 * We do it in one transaction, so a failure can't leave wallets wrapped for keys the user no longer has. The rows go through their sync registrations, so they get the same checks as on a stream
 *
 * @param authKey The current `authKey` of the account
 * @param grants As `wallet_grants_issued` accepts them. Must include every grant the account issued that isn't dropped
 * @param knownUsers As `known_users` accepts them. Must include every entry of the account's list, deleted ones too
 * @returns False if `authKey` isn't the account's
 * @throws InvalidRowError if a grant or a known-users entry is left out
 * @throws StaleRowError if a row wasn't newer than the stored version
 * @throws The error of the first row a stream would refuse, such as a ProtectionError
 */
export async function replaceKeys(
  caller: Caller,
  authKey: string,
  keys: AccountKeys,
  grants: Row[],
  knownUsers: Row[],
): Promise<boolean> {
  const { userId } = caller

  return db.transaction(async (tx) => {
    // lock the user, so a second password change waits for this one and then fails the check
    // both slow hashes run under the lock, but it only blocks other changes to the same account
    const [user] = await tx
      .select({ authKeyHash: users.authKeyHash })
      .from(users)
      .where(eq(users.id, userId))
      .for('update')
    if (!user || !(await verifySHASH(user.authKeyHash, authKey))) {
      return false
    }
    const authKeyHash = await sHASH(keys.authKey)

    await assertComplete(
      grants,
      tx
        .select({ id: walletGrants.id })
        .from(walletGrants)
        .where(
          and(eq(walletGrants.grantedBy, userId), not(walletGrants.deleted)),
        ),
      'grant',
    )
    await assertComplete(
      knownUsers,
      tx
        .select({ id: knownUsersTable.id })
        .from(knownUsersTable)
        .where(eq(knownUsersTable.ownerId, userId)),
      'known-users entry',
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
        { table: issuedWalletGrantsSync.name, rows: grants },
        { table: knownUsersSync.name, rows: knownUsers },
      ],
      store,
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

    await deleteOtherSessions(userId, caller.sessionId, tx)
    return true
  })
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

export interface KeyDerivation {
  salt: string
  cipherSuite: string
}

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
