import {
  and,
  eq,
  getTableColumns,
  inArray,
  isNull,
  not,
  notInArray,
  or,
  sql,
} from 'drizzle-orm'
import type { PgliteDatabase } from 'drizzle-orm/pglite'
import * as schema from '../db/schema'
import { buildConflictUpdateColumns } from '../lib/shared'
import { syncTableList, type ClientSyncTable, type Row } from './registry'

export type LocalDb = PgliteDatabase<typeof schema>

/**
 * Rows per INSERT statement when applying received rows, far under Postgres's 65535 bind parameters for the widest table
 */
const APPLY_CHUNK_SIZE = 500

/**
 * Everything the sync engine reads and writes in the local database
 */
export function createLocalStore(db: LocalDb) {
  const { syncCursor, syncOutbox } = schema

  // joins a table onto its own outbox entries
  const queued = (table: ClientSyncTable) =>
    and(eq(syncOutbox.tableName, table.sqlName), eq(syncOutbox.rowId, table.id))

  return {
    /**
     * Store rows received from the server without queueing them for upload, and move the stream's cursor forward
     */
    async applyRemote(
      table: ClientSyncTable,
      rows: Row[],
      cursor?: { stream: string; syncedAt: Date },
    ) {
      await db.transaction(async (tx) => {
        // read by the triggers `stamp_op_time`, `replace_if_newer` and `queue_upload` and reset when the transaction ends
        await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
        for (let i = 0; i < rows.length; i += APPLY_CHUNK_SIZE) {
          await tx
            .insert(table.table)
            .values(rows.slice(i, i + APPLY_CHUNK_SIZE))
            .onConflictDoUpdate({
              target: table.id,
              set: buildConflictUpdateColumns(table.table),
            })
        }
        if (cursor) {
          await tx
            .insert(syncCursor)
            .values(cursor)
            .onConflictDoUpdate({
              target: syncCursor.stream,
              set: {
                syncedAt: sql`greatest(${syncCursor.syncedAt}, excluded.synced_at)`,
              },
            })
        }
      })
    },

    /**
     * Get cursor by stream or undefined if there isn't one
     */
    async getCursor(stream: string): Promise<Date | undefined> {
      const rows = await db
        .select({ syncedAt: syncCursor.syncedAt })
        .from(syncCursor)
        .where(eq(syncCursor.stream, stream))
      return rows[0]?.syncedAt
    },

    /**
     * Domains of `table` with rows waiting in the outbox
     */
    async queuedDomains(table: ClientSyncTable): Promise<string[]> {
      const rows = await table.joinDomain(
        db
          .selectDistinct({ domain: table.domain })
          .from(table.table)
          .$dynamic()
          .innerJoin(syncOutbox, queued(table)),
      )
      return (rows as { domain: string }[]).map((r) => r.domain)
    },

    /**
     * Wallets of `domainId` with rows of `table` waiting in the outbox
     */
    async queuedWallets(
      table: ClientSyncTable,
      domainId: string,
    ): Promise<string[]> {
      if (!table.wallet) {
        return []
      }
      const rows = await table
        .joinDomain(
          db
            .selectDistinct({ wallet: table.wallet })
            .from(table.table)
            .$dynamic()
            .innerJoin(syncOutbox, queued(table)),
        )
        .where(eq(table.domain, domainId))
      return (rows as { wallet: string }[]).map((r) => r.wallet)
    },

    /**
     * Rows of `domainId` waiting in the outbox, leaving out those of `excludeWallets`
     */
    async queuedRows(
      table: ClientSyncTable,
      domainId: string,
      limit: number,
      excludeWallets: string[],
    ): Promise<Row[]> {
      const conditions = [eq(table.domain, domainId)]
      if (table.wallet && excludeWallets.length > 0) {
        conditions.push(notInArray(table.wallet, excludeWallets))
      }
      const rows = await table
        .joinDomain(
          db
            .select(getTableColumns(table.table))
            .from(table.table)
            .$dynamic()
            .innerJoin(syncOutbox, queued(table)),
        )
        .where(and(...conditions))
        .limit(limit)
      return rows as Row[]
    },

    /**
     * Take acknowledged rows off the outbox, unless they changed again since
     */
    async unqueue(table: ClientSyncTable, rows: Row[]) {
      if (rows.length === 0) {
        return
      }
      await db
        .delete(syncOutbox)
        .where(
          and(
            eq(syncOutbox.tableName, table.sqlName),
            or(
              ...rows.map((row) =>
                and(
                  eq(syncOutbox.rowId, row.id as string),
                  eq(syncOutbox.opTime, row.opTime as Date),
                ),
              ),
            ),
          ),
        )
    },

    /**
     * Take rows off the outbox whatever their version, for rows the server refuses
     */
    async dropQueued(table: ClientSyncTable, ids: string[]) {
      await db
        .delete(syncOutbox)
        .where(
          and(
            eq(syncOutbox.tableName, table.sqlName),
            inArray(syncOutbox.rowId, ids),
          ),
        )
    },

    /**
     * Grants `userId` holds, including soft-deleted ones
     */
    async heldGrants(userId: string): Promise<schema.WalletAccess[]> {
      return db
        .select()
        .from(schema.walletAccess)
        .where(eq(schema.walletAccess.userId, userId))
    },

    /**
     * Known users of `ownerId`, including soft-deleted ones
     */
    async knownUsers(ownerId: string): Promise<schema.KnownUser[]> {
      return db
        .select()
        .from(schema.knownUser)
        .where(eq(schema.knownUser.ownerId, ownerId))
    },

    /**
     * Delete every synced row, cursor and queued change
     */
    async clear() {
      await db.transaction(async (tx) => {
        for (const table of new Set(syncTableList.map((t) => t.table))) {
          await tx.delete(table)
        }
        await tx.delete(syncCursor)
        await tx.delete(syncOutbox)
      })
    },

    /**
     * Get ids of wallets for which `userId` has a grant but that we don't have locally
     */
    async missingWallets(userId: string): Promise<string[]> {
      const rows = await db
        .select({ walletId: schema.walletAccess.walletId })
        .from(schema.walletAccess)
        .leftJoin(
          schema.wallet,
          eq(schema.wallet.id, schema.walletAccess.walletId),
        )
        .where(
          and(
            eq(schema.walletAccess.userId, userId),
            not(schema.walletAccess.deleted),
            isNull(schema.wallet.id),
          ),
        )
      return rows.map((r) => r.walletId)
    },

    /**
     * Delete everything in a wallet from this device, including the cursors of its streams so we can sync again from scratch if needed. The caller must delete the wallet and grants themselves
     *
     * Since we don't have any integrity constraints, rows that cannot be traced back to their wallet (ex: record with missing account) won't be deleted
     *
     * To prevent orphaned data, the caller should therefore settle the required tables from the sync engine before calling
     */
    async forgetWalletContents(walletId: string) {
      // children first, since they reach their wallet through their parents
      const tables = syncTableList
        .filter((t) => t.scope === 'wallet')
        .sort((a, b) => b.level - a.level)
      await db.transaction(async (tx) => {
        for (const table of tables) {
          const ids = table
            .joinDomain(
              tx.select({ id: table.id }).from(table.table).$dynamic(),
            )
            .where(eq(table.wallet!, walletId))
          await tx.delete(table.table).where(inArray(table.id, ids))
        }
        await tx.delete(syncCursor).where(
          inArray(
            syncCursor.stream,
            tables.map((t) => `${t.name}:${walletId}`),
          ),
        )
      })
    },
  }
}

export type LocalStore = ReturnType<typeof createLocalStore>
