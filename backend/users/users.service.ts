import { eq } from 'drizzle-orm'
import { secret } from 'encore.dev/config'
import { db } from '../db/database'
import { users } from '../db/schema'
import { MAC, PRG, sHASH, verifySHASH } from '../lib/crypto'
import { CURRENT_ACCOUNT_CIPHER_SUITE } from '../lib/shared'
import { prepareWrites } from '../sync/engine'
import { getSyncTable } from '../sync/registry'
import { createDrizzleSyncStore } from '../sync/store'
import { knownUserSync } from '../sync/tables/knownUser'
import { issuedWalletAccessSync } from '../sync/tables/walletAccess'
import { Row, SyncTableConfig } from '../sync/types'

/**
 * In bytes, PRG(32) (docs/security-whitepaper.md, Section 5.2). Also the length of a decoy salt, so the two cannot be told apart
 */
export const SALT_LENGTH = 32

/**
 * Keys the decoy salts returned for unknown usernames (docs/security-whitepaper.md, Section 5.3)
 */
const decoySaltKey = secret('DecoySaltKey')

// verified against when the username is unknown, so a login takes as long whether or not the account exists
const dummyHash = sHASH(PRG(64).toString('base64'))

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
   * `KDF_KGenE_KGenS`, naming the suites the keys above belong to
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
  // always generate the dummy hash to prevent side-channel attacks
  const dummy = await dummyHash

  const [user] = await db
    .select({ id: users.id, authKeyHash: users.authKeyHash })
    .from(users)
    .where(eq(users.username, username))

  const valid = await verifySHASH(user?.authKeyHash ?? dummy, authKey)
  return valid ? user?.id : undefined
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
 * Replace the account's key material, and store the grants it issued and its known-users list rewritten under the new keys, all in one transaction so a failure can't leave the account's wallets wrapped for keys it no longer has (docs/security-whitepaper.md, Section 5.4)
 *
 * The rows go through the registrations of the streams that would otherwise carry them, so they are checked exactly as those would check them
 *
 * @param authKey The account's current `AK`
 * @param grants As `wallet_access_issued` accepts them
 * @param knownUsers As `known_user` accepts them
 * @returns False if `authKey` isn't the account's
 * @throws StaleRowError if a row wasn't newer than the stored version
 * @throws ProtectionError, SyncPermissionError or InvalidRowError as a stream would
 */
export async function replaceKeys(
  userId: string,
  authKey: string,
  keys: AccountKeys,
  grants: Row[],
  knownUsers: Row[],
): Promise<boolean> {
  const [user] = await db
    .select({ authKeyHash: users.authKeyHash })
    .from(users)
    .where(eq(users.id, userId))
  // TODO: prevent side channel attack similar to login
  // check the identify from the old user's auth key
  if (!user || !(await verifySHASH(user.authKeyHash, authKey))) {
    return false
  }
  // hash the new auth key
  const authKeyHash = await sHASH(keys.authKey)

  await db.transaction(async (tx) => {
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
      [getSyncTable(issuedWalletAccessSync.name), grants],
      [getSyncTable(knownUserSync.name), knownUsers],
    ]
    for (const [config, rows] of writes) {
      const store = createDrizzleSyncStore(config, tx)
      const written = await prepareWrites(config, userId, userId, rows, store)
      await store.upsert(written)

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
  })
  return true
}

export interface KeyDerivation {
  salt: string
  cipherSuite: string
}

/**
 * What the user's keys are derived with, or for an unknown username a decoy: a salt that is deterministic and indistinguishable from a real one without the server's key, and the suite a new account would register under
 */
export async function findKeyDerivation(
  username: string,
): Promise<KeyDerivation> {
  // always generate the dummy salt to prevent side-channel attacks
  const key = decoySaltKey()
  // an unset secret reads as empty on self-hosted environments too, which would let anyone compute the decoys
  if (!key) {
    throw new Error('The DecoySaltKey secret is not set')
  }
  const dummySalt = MAC(key, username).toString('base64')

  const [user] = await db
    .select({ salt: users.salt, cipherSuite: users.cipherSuite })
    .from(users)
    .where(eq(users.username, username))

  return user ?? { salt: dummySalt, cipherSuite: CURRENT_ACCOUNT_CIPHER_SUITE }
}
