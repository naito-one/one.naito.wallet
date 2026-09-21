import { eq, inArray } from 'drizzle-orm'
import { db, type Executor } from '../../db/database'
import {
  accounts,
  categories,
  records,
  users,
  walletGrants,
  walletRotations,
  wallets,
} from '../../db/schema'

/**
 * Rows for the `*.db.test.ts` suites, which `encore test` runs against a database of its own
 *
 * Nothing here reads key material, so every binary column holds one byte and every cipher suite is a placeholder
 */

const MATERIAL = Buffer.from([0]).toString('base64')

/**
 * Old enough that an incremental sync since it covers every row a test wrote
 */
export const BEFORE = new Date(Date.now() - 60 * 1000)

const sealed = { payload: MATERIAL, cipherSuite: 'suite' }

export interface GrantFixture {
  userId: string
  walletId: string
  grantedBy: string
  accessLevel?: 'read' | 'write'
  deleted?: boolean
}

/**
 * Create rows through `executor` and, for a suite that commits rather than rolling back, delete them again
 *
 * A test of `protect` or of `access.ts` has to commit: both read through the module-level `db` rather than the executor they were called under, so they cannot see an open transaction's writes
 */
export function createFixtures(executor: Executor = db) {
  const userIds: string[] = []
  const walletIds: string[] = []

  return {
    async user(): Promise<string> {
      const [user] = await executor
        .insert(users)
        .values({
          username: crypto.randomUUID(),
          salt: MATERIAL,
          authKeyHash: 'hash',
          encryptionPublicKey: MATERIAL,
          signingPublicKey: MATERIAL,
          encryptionPublicKeySignature: MATERIAL,
          cipherSuite: 'suite',
        })
        .returning({ id: users.id })
      userIds.push(user!.id)
      return user!.id
    },

    async wallet(): Promise<string> {
      const [wallet] = await executor
        .insert(wallets)
        .values({ ...sealed, opTime: BEFORE })
        .returning({ id: wallets.id })
      walletIds.push(wallet!.id)
      return wallet!.id
    },

    async grant(fixture: GrantFixture) {
      const [grant] = await executor
        .insert(walletGrants)
        .values({
          userId: fixture.userId,
          walletId: fixture.walletId,
          grantedBy: fixture.grantedBy,
          accessLevel: fixture.accessLevel ?? 'write',
          deleted: fixture.deleted ?? false,
          cipher: MATERIAL,
          encDomainKey: MATERIAL,
          grantedAt: BEFORE,
          cipherSuite: 'suite',
          signature: MATERIAL,
          opTime: BEFORE,
        })
        .returning()
      return grant!
    },

    async account(walletId: string) {
      const [account] = await executor
        .insert(accounts)
        .values({ walletId, ...sealed, opTime: BEFORE })
        .returning()
      return account!
    },

    async category(walletId: string) {
      const [category] = await executor
        .insert(categories)
        .values({ walletId, ...sealed, opTime: BEFORE })
        .returning()
      return category!
    },

    async record(accountId: string, categoryId: string) {
      const [record] = await executor
        .insert(records)
        .values({ accountId, categoryId, ...sealed, opTime: BEFORE })
        .returning()
      return record!
    },

    /**
     * Give `walletId` the rotation flag of `sessionId`, as `POST /api/wallets/:id/rotation` does
     */
    async lock(walletId: string, sessionId: string) {
      await executor.insert(walletRotations).values({ walletId, sessionId })
    },

    /**
     * A wallet id no row uses, for the case of a wallet deleted while a device was offline
     */
    async goneWallet(): Promise<string> {
      const [wallet] = await executor
        .insert(wallets)
        .values({ ...sealed, opTime: BEFORE })
        .returning({ id: wallets.id })
      await executor.delete(wallets).where(eq(wallets.id, wallet!.id))
      return wallet!.id
    },

    /**
     * Delete everything created here. Wallets first, since a grant a user issued has no cascade back to them
     */
    async cleanup() {
      if (walletIds.length > 0) {
        await executor.delete(wallets).where(inArray(wallets.id, walletIds))
      }
      if (userIds.length > 0) {
        await executor.delete(users).where(inArray(users.id, userIds))
      }
    },
  }
}

export type Fixtures = ReturnType<typeof createFixtures>
