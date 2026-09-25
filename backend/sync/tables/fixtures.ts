import { eq, inArray, TransactionRollbackError } from 'drizzle-orm'
import { db, type Executor } from '../../db/database'
import {
  accounts,
  categories,
  debts,
  knownUsers,
  labels,
  planned,
  plannedEntries,
  plannedLabels,
  records,
  recordLabels,
  sessions,
  users,
  walletGrants,
  walletRotations,
  wallets,
} from '../../db/schema'
import { acceptWrites } from '../engine'
import { createDrizzleSyncStore } from '../store'
import { Caller, Row, SyncTableConfig } from '../types'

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

/**
 * Newer than every fixture, so last-write-wins stores a write dated with it, and not far enough ahead of the server's clock to be refused
 */
export const LATER = new Date()

export const SESSION = '55555555-5555-4555-8555-555555555555'
export const OTHER_SESSION = '66666666-6666-4666-8666-666666666666'

export const caller = (userId: string, sessionId = SESSION): Caller => ({
  userId,
  sessionId,
})

const sealed = { payload: MATERIAL, cipherSuite: 'suite' }

/**
 * What a stream does with one incoming batch, rolled back once stored
 *
 * @returns The rows `config`'s table holds for the ids written once the batch is stored, in the order written. A row last-write-wins kept comes back as it was
 */
export async function write(
  config: SyncTableConfig,
  who: Caller,
  domainId: string,
  rows: Row[],
): Promise<Row[]> {
  let stored: Row[] = []
  try {
    await db.transaction(async (tx) => {
      const written = await acceptWrites(
        config,
        who,
        domainId,
        rows,
        createDrizzleSyncStore(config, tx),
      )
      const ids = written.map((row) => row[config.keys.id] as string)
      if (ids.length > 0) {
        const found = (await tx
          .select()
          .from(config.table)
          .where(inArray(config.columns.id, ids))) as Row[]
        const byId = new Map(found.map((row) => [row[config.keys.id], row]))
        stored = ids.map((id) => byId.get(id)!)
      }
      tx.rollback()
    })
  } catch (err) {
    if (!(err instanceof TransactionRollbackError)) {
      throw err
    }
  }
  return stored
}

export interface GrantFixture {
  userId: string
  walletId: string
  grantedBy: string
  accessLevel?: 'read' | 'write'
  deleted?: boolean
}

/**
 * Create rows through `executor` and, for a suite that commits rather than rolling back, delete them again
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

    async label(walletId: string) {
      const [label] = await executor
        .insert(labels)
        .values({ walletId, ...sealed, opTime: BEFORE })
        .returning()
      return label!
    },

    async debt(walletId: string) {
      const [debt] = await executor
        .insert(debts)
        .values({ walletId, ...sealed, opTime: BEFORE })
        .returning()
      return debt!
    },

    async planned(accountId: string, categoryId: string) {
      const [row] = await executor
        .insert(planned)
        .values({ accountId, categoryId, ...sealed, opTime: BEFORE })
        .returning()
      return row!
    },

    async plannedEntry(plannedId: string) {
      const [entry] = await executor
        .insert(plannedEntries)
        .values({ plannedId, ...sealed, opTime: BEFORE })
        .returning()
      return entry!
    },

    async plannedLabel(plannedId: string, labelId: string) {
      const [link] = await executor
        .insert(plannedLabels)
        .values({ plannedId, labelId, ...sealed, opTime: BEFORE })
        .returning()
      return link!
    },

    async recordLabel(recordId: string, labelId: string) {
      const [link] = await executor
        .insert(recordLabels)
        .values({ recordId, labelId, ...sealed, opTime: BEFORE })
        .returning()
      return link!
    },

    async knownUser(ownerId: string) {
      const [entry] = await executor
        .insert(knownUsers)
        .values({ ownerId, ...sealed, opTime: BEFORE })
        .returning()
      return entry!
    },

    /**
     * A session of `userId`, expired when `expiresAt` is past
     */
    async session(
      userId: string,
      expiresAt = new Date(Date.now() + 60 * 1000),
    ) {
      const [session] = await executor
        .insert(sessions)
        .values({
          userId,
          tokenHash: Buffer.from(crypto.randomUUID()),
          expiresAt,
        })
        .returning({ id: sessions.id })
      return session!.id
    },

    /**
     * The rotation flag row alone, without the `wallets.rotating` column `lockWallet` publishes beside it. Enough for the access checks, which read this row. A test that reads the column takes the lock through `lockWallet` instead
     */
    async lockRow(walletId: string, sessionId: string) {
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
