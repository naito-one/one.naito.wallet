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
import { issuedWalletGrantsSync } from '../sync/tables/walletGrants'
import { Caller, InvalidRowError, Row, SyncTableConfig } from '../sync/types'
import { WORDS } from './words'

// binary values are base64. docs/security-whitepaper.md, Section 5.2 describes each one
export interface AccountKeys {
  salt: string
  authKey: string // AK, stored only as sHASH(AK) of this base64 text, since sHASH only takes UTF-8
  encryptionPublicKey: string
  signingPublicKey: string
  encryptionPublicKeySignature: string
  cipherSuite: string
}

export interface NewUser extends AccountKeys {
  username: string
}

/**
 * What any peer needs to encrypt to a user and verify their signatures (docs/security-whitepaper.md, Section 7.1). Binary values are base64
 */
export interface PublishedKeys {
  encryptionPublicKey: string
  signingPublicKey: string
  encryptionPublicKeySignature: string
  /**
   * `PBKDF_KDF_KGenE_KGenS`, naming the suites the keys above belong to
   */
  cipherSuite: string
}

/**
 * A rewritten row was no newer than the stored version, so the `replace_if_newer` trigger kept the one sealed or signed under the old keys
 */
export class StaleRowError extends Error {}

/**
 * The new user's id, or undefined if `username` is taken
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
 * The id of the user `authKey` authenticates, if any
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
 * The keys `userId` published, if the account exists
 */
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
 * Replace the account's key material, store the grants it issued and its known-users list rewritten under the new keys, and end every other session of the account, all in one transaction so a failure can't leave the account's wallets wrapped for keys it no longer has (docs/security-whitepaper.md, Section 5.4)
 *
 * The rows go through the registrations of the streams that would otherwise carry them, so they are checked exactly as those would check them
 *
 * @param authKey The account's current `AK`
 * @param grants As `wallet_grants_issued` accepts them. Must include every grant the account issued that isn't dropped
 * @param knownUsers As `known_users` accepts them. Must include every entry of the account's list, deleted ones too
 * @returns False if `authKey` isn't the account's
 * @throws InvalidRowError if a grant or a known-users entry is left out
 * @throws StaleRowError if a row wasn't newer than the stored version
 * @throws ProtectionError, SyncPermissionError or InvalidRowError as a stream would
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
    // locked, so a second change made with the same password waits for this one and then fails its check. both slow hashes run under the lock, which only holds back another change to the same account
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

    const writes: [SyncTableConfig, Row[]][] = [
      [getSyncTable(issuedWalletGrantsSync.name), grants],
      [getSyncTable(knownUsersSync.name), knownUsers],
    ]
    for (const [config, rows] of writes) {
      const store = createDrizzleSyncStore(config, tx)
      const written = await acceptWrites(config, caller, userId, rows, store)

      const stored = new Map(
        (
          await store.selectByIdsInDomain(
            userId,
            written.map((row) => row[config.keys.id] as string),
          )
        ).map((row) => [row[config.keys.id], row[config.keys.opTime] as Date]),
      )
      for (const row of written) {
        const opTime = row[config.keys.opTime] as Date
        if (stored.get(row[config.keys.id])?.valueOf() !== opTime.valueOf()) {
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
 * @throws InvalidRowError if a row `stored` returns is missing from `sent`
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

/**
 * What the user's keys are derived with, if the account exists
 */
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
 * How many candidates one round offers the database at once. A round costs a single query whatever this is, and the odds that every candidate is taken fall off a cliff with each one
 */
const CANDIDATES_PER_ROUND = 8

/**
 * How many rounds to draw before giving up, which only happens once the dictionary is nearly exhausted
 */
const ROUNDS = 4

/**
 * Two different words joined by a dash, each drawn uniformly from `WORDS`. Not necessarily free
 */
function drawUsername(): string {
  const first = randomInt(WORDS.length)
  // shift the second draw past the first so the two words always differ, without rejecting and drawing again
  const second = (first + 1 + randomInt(WORDS.length - 1)) % WORDS.length
  return `${WORDS[first]}-${WORDS[second]}`
}

/**
 * A username no account holds, for the client to register with (docs/security-whitepaper.md, Section 5.6)
 *
 * Nothing reserves it, so two clients asking at the same moment can be handed the same one and the second registration loses the unique constraint on `users.username`. The client asks again in that case
 *
 * @throws Error if every candidate drawn was taken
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
