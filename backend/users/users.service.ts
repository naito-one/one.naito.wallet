import { eq } from 'drizzle-orm'
import { secret } from 'encore.dev/config'
import { db } from '../db/database'
import { users } from '../db/schema'
import { MAC, PRG, sHASH, verifySHASH } from '../lib/crypto'
import { CURRENT_ACCOUNT_CIPHER_SUITE } from '../lib/shared'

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
export interface NewUser {
  username: string
  salt: string
  authKey: string // AK, stored only as sHASH(AK) of this base64 text, since sHASH only takes UTF-8
  encryptionPublicKey: string
  signingPublicKey: string
  encryptionPublicKeySignature: string
  cipherSuite: string
}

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
