import { hash, verify } from '@node-rs/argon2'
import { createHmac, randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { secret } from 'encore.dev/config'
import { db } from '../db/database'
import { users } from '../db/schema'

/**
 * In bytes, PRG(32) (docs/security-whitepaper.md, Section 5.2). Also the length of a decoy salt, so the two cannot be told apart
 */
export const SALT_LENGTH = 32

/**
 * Keys the decoy salts returned for unknown usernames (docs/security-whitepaper.md, Section 5.3)
 */
const decoySaltKey = secret('DecoySaltKey')

// verified against when the username is unknown, so a login takes as long whether or not the account exists
const dummyHash = hashAuthKey(randomBytes(64))

// binary values are base64. docs/security-whitepaper.md, Section 5.2 describes each one
export interface NewUser {
  username: string
  salt: string
  authKey: string // AK, stored only as sHASH(AK)
  encryptionPublicKey: string
  signingPublicKey: string
  encryptionPublicKeySignature: string
  cipherSuite: string
}

/**
 * sHASH(AK): Argon2id, the library's default algorithm, at RFC 9106's second recommended option. The PHC string it returns carries its own salt and parameters
 *
 * AK is hashed as its canonical base64 text, since `verify` rejects a password that is not valid UTF-8
 */
function hashAuthKey(authKey: Buffer) {
  return hash(authKey.toString('base64'), {
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  })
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
      authKeyHash: await hashAuthKey(Buffer.from(user.authKey, 'base64')),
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

  const valid = await verify(
    user?.authKeyHash ?? dummy,
    // same canonical base64 text as hashAuthKey
    Buffer.from(authKey, 'base64').toString('base64'),
  )
  return valid ? user?.id : undefined
}

/**
 * The user's salt, or for an unknown username a decoy that is deterministic and indistinguishable from a real one without the server's key
 */
export async function findSalt(username: string): Promise<string> {
  // always generate the dummy salt to prevent side-channel attacks
  const key = decoySaltKey()
  // an unset secret reads as empty on self-hosted environments too, which would let anyone compute the decoys
  if (!key) {
    throw new Error('The DecoySaltKey secret is not set')
  }
  const dummySalt = createHmac('sha256', key).update(username).digest('base64')

  const [user] = await db
    .select({ salt: users.salt })
    .from(users)
    .where(eq(users.username, username))

  if (user) {
    return user.salt
  }

  return dummySalt
}
