import { eq, inArray, sql, TransactionRollbackError } from 'drizzle-orm'
import { db, type Executor } from '../../db/database'
import {
  apiKeys,
  apiKeyWallets,
  budgetAmounts,
  budgetLabels,
  budgets,
  accounts,
  categories,
  debts,
  domainStorage,
  importTemplates,
  seenTips,
  knownUsers,
  labels,
  planned,
  plannedEntries,
  plannedLabels,
  records,
  recordLabels,
  sessions,
  users,
  type User,
  walletGrants,
  walletRotations,
  wallets,
} from '../../db/schema'
import { acceptWrites } from '../engine'
import { createDrizzleSyncStore } from '../store'
import { Caller, Refusal, Row, SyncTableConfig } from '../types'
import { DateTime, Duration } from 'luxon'
import { delay } from '../../lib/shared'
import { HASH, PRG } from '../../lib/crypto'

// fixtures for the `*.db.test.ts` suites
// nothing reads key material, so binary columns hold one byte and cipher suites are placeholders

const MATERIAL = Buffer.from([0]).toString('base64')

/**
 * Date of every fixture. Old enough that an incremental sync from it covers every row a test wrote
 */
export const BEFORE = DateTime.utc().minus({ minutes: 1 }).toJSDate()

/**
 * Newer than every fixture, so last-write-wins keeps a write with this date. Close enough to the server's clock to be accepted
 */
export const LATER = new Date()

export const SESSION = '55555555-5555-4555-8555-555555555555'
export const OTHER_SESSION = '66666666-6666-4666-8666-666666666666'

export const caller = (userId: string, sessionId = SESSION): Caller => ({
  userId,
  sessionId,
})

/**
 * The caller of a request made with the API key `apiKeyId`
 */
export const keyCaller = (userId: string, apiKeyId: string): Caller => ({
  userId,
  sessionId: apiKeyId,
  apiKeyId,
})

const sealed = { payload: MATERIAL, cipherSuite: 'suite' }

/**
 * Store one batch the way a stream does, then roll it back
 *
 * @returns The stored version of each row, in the order written, and the rows refused. A row rejected by last-write-wins comes back unchanged
 */
export async function attempt(
  config: SyncTableConfig,
  who: Caller,
  domainId: string,
  rows: Row[],
): Promise<{ stored: Row[]; refused: Refusal[] }> {
  let stored: Row[] = []
  let refused: Refusal[] = []
  try {
    await db.transaction(async (tx) => {
      const accepted = await acceptWrites(
        config.domainType,
        who,
        domainId,
        [{ table: config.name, rows }],
        createDrizzleSyncStore(tx),
      )
      refused = accepted.refused
      const ids = accepted.stored.flatMap(({ rows }) =>
        rows.map((row) => row[config.keys.id] as string),
      )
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
  return { stored, refused }
}

/**
 * Store one batch the way a stream does, then roll it back. Every row of the batch is expected to be stored
 *
 * @returns The stored version of each row, in the order written
 * @throws The error of the first row refused
 */
export async function write(
  config: SyncTableConfig,
  who: Caller,
  domainId: string,
  rows: Row[],
): Promise<Row[]> {
  const { stored, refused } = await attempt(config, who, domainId, rows)
  if (refused[0]) {
    throw refused[0].error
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
 * Create test rows through `executor`. A suite that commits instead of rolling back deletes them with `cleanup`
 */
export function createFixtures(executor: Executor = db) {
  const userIds: string[] = []
  const walletIds: string[] = []

  return {
    /**
     * Create a user. Paid for a year unless `payment` says otherwise, so it may sync
     */
    async user(
      payment: Partial<
        Pick<User, 'paidUntil' | 'readableUntil' | 'username' | 'createdAt'>
      > = {
        paidUntil: DateTime.utc().plus({ years: 1 }).toJSDate(),
      },
    ): Promise<string> {
      const [user] = await executor
        .insert(users)
        .values({
          username: crypto.randomUUID(),
          ...payment,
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

    async budget(walletId: string, categoryId: string | null = null) {
      const [row] = await executor
        .insert(budgets)
        .values({ walletId, categoryId, ...sealed, opTime: BEFORE })
        .returning()
      return row!
    },

    async budgetLabel(budgetId: string, labelId: string) {
      const [link] = await executor
        .insert(budgetLabels)
        .values({ budgetId, labelId, ...sealed, opTime: BEFORE })
        .returning()
      return link!
    },

    async budgetAmount(budgetId: string) {
      const [amount] = await executor
        .insert(budgetAmounts)
        .values({ budgetId, ...sealed, opTime: BEFORE })
        .returning()
      return amount!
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
     * Create an import template of `ownerId`
     */
    async importTemplate(ownerId: string, deleted = false) {
      const [template] = await executor
        .insert(importTemplates)
        .values({ ownerId, ...sealed, opTime: BEFORE, deleted })
        .returning()
      return template!
    },

    /**
     * Create a seen tip of `ownerId`
     */
    async seenTip(ownerId: string, deleted = false) {
      const [tip] = await executor
        .insert(seenTips)
        .values({ ownerId, ...sealed, opTime: BEFORE, deleted })
        .returning()
      return tip!
    },

    /**
     * Create a session of `userId`. Pass an `expiresAt` in the past for an expired session
     */
    /**
     * Create an API key of `userId` reaching `wallets`, each with a copy of its domain key
     *
     * @returns The key's id. Its token is `token`, the base64 of K_API as the SDK sends it
     */
    async apiKey(
      userId: string,
      wallets: { walletId: string; accessLevel?: 'read' | 'write' }[],
      token: string = PRG(32).toString('base64'),
    ): Promise<string> {
      const id = crypto.randomUUID()
      await executor.insert(apiKeys).values({
        id,
        userId,
        keyHash: HASH(Buffer.from(token, 'base64')),
        ...sealed,
      })
      if (wallets.length > 0) {
        await executor.insert(apiKeyWallets).values(
          wallets.map(({ walletId, accessLevel }) => ({
            apiKeyId: id,
            walletId,
            encDomainKey: MATERIAL,
            accessLevel: accessLevel ?? 'write',
          })),
        )
      }
      return id
    },

    async session(
      userId: string,
      expiresAt = DateTime.utc().plus({ minutes: 1 }).toJSDate(),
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
     * Insert only the `wallet_rotations` row of a rotation lock, without setting `wallets.rotation_lease` like `lockWallet` does
     *
     * The access checks only read this row. A test that reads `wallets.rotation_lease` takes the lock through `lockWallet` instead
     *
     * @returns The lease of the lock
     */
    async lockRow(walletId: string, sessionId: string): Promise<string> {
      const [lock] = await executor
        .insert(walletRotations)
        .values({ walletId, sessionId })
        .returning({ leaseId: walletRotations.leaseId })
      return lock!.leaseId
    },

    /**
     * Get the id of a deleted wallet, like a wallet hard deleted while a device was offline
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
     * Delete every row these fixtures created
     *
     * Wallets go first, because deleting a user doesn't cascade to the grants they issued
     */
    async cleanup() {
      if (walletIds.length > 0) {
        await executor.delete(wallets).where(inArray(wallets.id, walletIds))
      }
      if (userIds.length > 0) {
        await executor.delete(users).where(inArray(users.id, userIds))
      }
      const domainIds = [...walletIds, ...userIds]
      if (domainIds.length > 0) {
        await executor
          .delete(domainStorage)
          .where(inArray(domainStorage.domainId, domainIds))
      }
    },
  }
}

export type Fixtures = ReturnType<typeof createFixtures>

/**
 * Wait until `count` connections are blocked by `holder`, directly or behind another blocked connection
 *
 * Other test files run in parallel and block connections of their own. Only the connections queued behind `holder` count
 */
export async function untilBlocked(
  holder: Executor,
  count = 1,
  // below vitest's timeout, so a hung test reports what it waited for
  timeoutMs = Duration.fromObject({ seconds: 3 }).toMillis(),
) {
  const { rows } = await holder.execute<{ pid: number }>(
    sql`SELECT pg_backend_pid() AS pid`,
  )
  const holderPid = rows[0]!.pid
  const deadline = Date.now() + timeoutMs
  // postgres pushes no event when a query starts waiting, so we poll. A query stays blocked until the lock is released, so we can't miss it
  while ((await blockedBehind(holderPid)) < count) {
    if (Date.now() > deadline) {
      throw new Error(
        `timed out waiting for ${count} queries to block on a lock`,
      )
    }
    await delay(5)
  }
}

async function blockedBehind(holderPid: number): Promise<number> {
  const { rows } = await db.execute<{ waiting: number }>(sql`
    WITH RECURSIVE waiting (pid) AS (
      SELECT pid FROM pg_stat_activity WHERE ${holderPid}::int = ANY (pg_blocking_pids(pid))
      UNION
      SELECT a.pid FROM pg_stat_activity a JOIN waiting w ON w.pid = ANY (pg_blocking_pids(a.pid))
    )
    SELECT count(*)::int AS waiting FROM waiting
  `)
  return rows[0]!.waiting
}
