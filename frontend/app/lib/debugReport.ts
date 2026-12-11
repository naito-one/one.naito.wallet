import { count, getTableColumns, is, max, min, sql } from 'drizzle-orm'
import { PgTable, type PgColumn } from 'drizzle-orm/pg-core'
import { Duration } from 'luxon'
import type { LocalDb } from '~/db/database'
import * as schema from '~/db/schema'
import type { users } from './client'
import { clockOffset, describe, readDebugLog } from './debugLog'

/**
 * How long we wait for the local database, in ms. A report without it beats no report
 */
const DATABASE_TIMEOUT = Duration.fromObject({ seconds: 5 }).toMillis()

export interface DebugReportInput {
  db: LocalDb
  appVersion: string
  /**
   * The user of the stored session. Null without one
   */
  userId: string | null
  /**
   * What the server last said about the account. Null without a session, or before it answered
   */
  account: users.CurrentUser | null
}

/**
 * Gather what support needs to debug a problem on this device: the environment, the server's verdicts on the account, the debug log and the state of the local database. Holds ids, but no wallet content
 */
export async function buildDebugReport({
  db,
  appVersion,
  userId,
  account,
}: DebugReportInput) {
  const database = await withTimeout(databaseState(db))
  return {
    createdAt: new Date().toISOString(),
    environment: await environment(appVersion),
    account: {
      userId,
      active: account?.active ?? null,
      paid: account?.paid ?? null,
      readable: account?.readable ?? null,
    },
    database,
    // last, so it holds what went wrong while we gathered the rest
    log: readDebugLog(),
  }
}

async function environment(appVersion: string) {
  const storage = globalThis.navigator?.storage
  return {
    appVersion,
    build: import.meta.native || 'web',
    appEnv: import.meta.appEnv,
    userAgent: globalThis.navigator?.userAgent,
    language: globalThis.navigator?.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    online: globalThis.navigator?.onLine,
    clockOffsetMs: clockOffset.value,
    storagePersisted: (await storage?.persisted().catch(() => null)) ?? null,
    storageEstimate: (await storage?.estimate().catch(() => null)) ?? null,
  }
}

/**
 * Resolve to `promise`'s value, or to an error once it takes longer than `DATABASE_TIMEOUT`
 */
async function withTimeout<T>(
  promise: Promise<T>,
): Promise<T | { error: string }> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<{ error: string }>((resolve) => {
    timer = setTimeout(
      () =>
        resolve({
          error: `The local database didn't answer within ${DATABASE_TIMEOUT} ms`,
        }),
      DATABASE_TIMEOUT,
    )
  })
  try {
    return await Promise.race([promise, timeout])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Row counts per table and wallet, and the sync engine's own tables without their content. A section that fails holds its error, so the others still come out
 */
async function databaseState(db: LocalDb) {
  const tables = Object.entries(schema as Record<string, unknown>).filter(
    (entry): entry is [string, PgTable] => is(entry[1], PgTable),
  )
  const sections = {
    rowCounts: Promise.all(
      tables.map(async ([name, table]) => [name, await rowCount(db, table)]),
    ).then(Object.fromEntries),
    outbox: db
      .select({
        table: schema.syncOutbox.tableName,
        rows: count(),
        oldest: min(schema.syncOutbox.opTime),
      })
      .from(schema.syncOutbox)
      .groupBy(schema.syncOutbox.tableName),
    cursors: db
      .select({
        stream: schema.syncCursors.stream,
        syncedAt: schema.syncCursors.syncedAt,
        caughtUp: schema.syncCursors.caughtUp,
      })
      .from(schema.syncCursors),
    // `wire` is the row's content
    undecoded: db
      .select({
        table: schema.syncUndecoded.table,
        domain: schema.syncUndecoded.domain,
        rows: count(),
        oldest: min(schema.syncUndecoded.opTime),
        newest: max(schema.syncUndecoded.opTime),
      })
      .from(schema.syncUndecoded)
      .groupBy(schema.syncUndecoded.table, schema.syncUndecoded.domain),
    // `domainKey` is the wallet's key in plaintext
    keyRotations: db
      .select({
        walletId: schema.keyRotations.walletId,
        stage: schema.keyRotations.stage,
        fromLocalCopy: schema.keyRotations.fromLocalCopy,
        leaseId: schema.keyRotations.leaseId,
        startedAt: schema.keyRotations.startedAt,
      })
      .from(schema.keyRotations),
    walletRotations: db
      .select({
        walletId: schema.walletRotations.walletId,
        leaseId: schema.walletRotations.leaseId,
        syncedAt: schema.walletRotations.syncedAt,
      })
      .from(schema.walletRotations),
    migrations: db
      .execute(
        sql`SELECT count(*)::int AS applied, max(created_at) AS last FROM drizzle.__drizzle_migrations`,
      )
      .then(({ rows }) => rows[0]),
  }
  const settled = await Promise.all(
    Object.entries(sections).map(async ([name, section]) => [
      name,
      await Promise.resolve(section).catch((err: unknown) => ({
        error: describe([err]),
      })),
    ]),
  )
  return Object.fromEntries(settled)
}

/**
 * Count the rows of `table`, per wallet and deleted flag where it has them
 */
async function rowCount(db: LocalDb, table: PgTable) {
  const columns = getTableColumns(table) as Record<string, PgColumn>
  const groups: Record<string, PgColumn> = {}
  const wallet = table === schema.wallets ? columns.id : columns.walletId
  if (wallet) {
    groups.walletId = wallet
  }
  if (columns.deleted) {
    groups.deleted = columns.deleted
  }
  return db
    .select({ ...groups, rows: count() })
    .from(table)
    .groupBy(...Object.values(groups))
}
