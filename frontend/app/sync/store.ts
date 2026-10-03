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
import {
  syncTableList,
  syncTables,
  type ClientSyncTable,
  type Row,
} from './registry'

export type LocalDb = PgliteDatabase<typeof schema>

/**
 * A transaction opened on `LocalDb`
 */
export type LocalTx = Parameters<Parameters<LocalDb['transaction']>[0]>[0]

/**
 * Rows per INSERT statement when applying received rows, far under Postgres's 65535 bind parameters for the widest table
 */
const APPLY_CHUNK_SIZE = 500

/**
 * Thrown inside a savepoint to undo a chunk that holds a row of another wallet
 */
class ForeignRowsError extends Error {
  constructor(readonly ids: Set<string>) {
    super('Rows of another wallet')
  }
}

/**
 * Everything the sync engine reads and writes in the local database
 */
export function createLocalStore(db: LocalDb) {
  const { syncCursors, syncOutbox, syncUndecoded } = schema

  // joins a table onto its own outbox entries
  const queued = (table: ClientSyncTable) =>
    and(eq(syncOutbox.tableName, table.sqlName), eq(syncOutbox.rowId, table.id))

  return {
    /**
     * Store rows received from the server without queueing them for upload, keep those that couldn't be opened, and move the stream's cursor forward
     *
     * A kept row is replaced only by a newer version, whether it can be opened or not
     *
     * @param walletId The wallet a wallet table's rows were delivered for. A row of another wallet is refused and logged: one whose stored version, own wallet column or stored parent names another wallet (docs/security-whitepaper.md, Section 6.3)
     */
    async applyRemote(
      table: ClientSyncTable,
      rows: Row[],
      cursor?: { stream: string; syncedAt: Date },
      undecoded: schema.SyncUndecoded[] = [],
      walletId?: string,
    ) {
      const insert = (executor: LocalTx, values: Row[]) =>
        values.length === 0
          ? Promise.resolve()
          : executor
              .insert(table.table)
              .values(values)
              .onConflictDoUpdate({
                target: table.id,
                set: buildConflictUpdateColumns(table.table),
              })
      await db.transaction(async (tx) => {
        // read by the triggers `stamp_op_time`, `replace_if_newer` and `queue_upload` and reset when the transaction ends
        await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
        for (let i = 0; i < rows.length; i += APPLY_CHUNK_SIZE) {
          let chunk = rows.slice(i, i + APPLY_CHUNK_SIZE)
          if (walletId && table.scope === 'wallet') {
            chunk = await insertWithinWallet(tx, table, chunk, walletId, insert)
          } else {
            await insert(tx, chunk)
          }
          if (chunk.length === 0) {
            continue
          }
          const opened = new Map(
            chunk.map((row) => [row.id as string, row.opTime as Date]),
          )
          const kept = await tx
            .select({
              rowId: syncUndecoded.rowId,
              opTime: syncUndecoded.opTime,
            })
            .from(syncUndecoded)
            .where(
              and(
                eq(syncUndecoded.table, table.name),
                inArray(syncUndecoded.rowId, [...opened.keys()]),
              ),
            )
          const superseded = kept
            .filter((entry) => entry.opTime <= opened.get(entry.rowId)!)
            .map((entry) => entry.rowId)
          if (superseded.length > 0) {
            await tx
              .delete(syncUndecoded)
              .where(
                and(
                  eq(syncUndecoded.table, table.name),
                  inArray(syncUndecoded.rowId, superseded),
                ),
              )
          }
        }
        if (undecoded.length > 0) {
          await tx
            .insert(syncUndecoded)
            .values(undecoded)
            .onConflictDoUpdate({
              target: [syncUndecoded.table, syncUndecoded.rowId],
              set: buildConflictUpdateColumns(syncUndecoded),
              setWhere: sql`excluded.op_time > ${syncUndecoded.opTime}`,
            })
        }
        if (cursor) {
          await tx
            .insert(syncCursors)
            .values(cursor)
            .onConflictDoUpdate({
              target: syncCursors.stream,
              set: {
                syncedAt: sql`greatest(${syncCursors.syncedAt}, excluded.synced_at)`,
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
        .select({ syncedAt: syncCursors.syncedAt })
        .from(syncCursors)
        .where(eq(syncCursors.stream, stream))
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
      excludeWallets: string[] = [],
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
     * The grant each wallet's domain key came from
     */
    async keySources(): Promise<schema.KeySource[]> {
      return db.select().from(schema.keySources)
    },

    /**
     * Record the grant each of these wallets' domain keys came from now
     *
     * @param executor A transaction also storing the grants, for a grant this device wrote itself
     */
    async saveKeySources(
      sources: schema.KeySource[],
      executor: LocalDb | LocalTx = db,
    ) {
      if (sources.length === 0) {
        return
      }
      await executor
        .insert(schema.keySources)
        .values(sources)
        .onConflictDoUpdate({
          target: schema.keySources.walletId,
          set: buildConflictUpdateColumns(schema.keySources),
        })
    },

    /**
     * Every grant and known-users entry stored, deleted ones included. The local database only holds ones for the current user: the grants they hold or issued, and their own known users
     */
    async grantsAndKnownUsers(): Promise<{
      grants: schema.WalletGrant[]
      knownUsers: schema.KnownUser[]
    }> {
      const [grants, knownUsers] = await Promise.all([
        db.select().from(schema.walletGrants),
        db.select().from(schema.knownUsers),
      ])
      return { grants, knownUsers }
    },

    /**
     * Every row kept because it couldn't be opened
     */
    async undecoded(): Promise<schema.SyncUndecoded[]> {
      return db.select().from(syncUndecoded)
    },

    /**
     * Delete every synced row, cursor, queued change and row kept unopened
     */
    async clear() {
      await db.transaction(async (tx) => {
        for (const table of new Set(syncTableList.map((t) => t.table))) {
          await tx.delete(table)
        }
        await tx.delete(syncCursors)
        await tx.delete(syncOutbox)
        await tx.delete(syncUndecoded)
        await tx.delete(schema.keyRotations)
        await tx.delete(schema.keySources)
        await tx.delete(schema.walletRotations)
        await tx.delete(schema.offlineWallets)
      })
    },

    /**
     * Record which of these wallets the server reports a session is rotating, from the rows as it served them
     *
     * Read from the wire rather than from a decoded row, so a wallet whose row can't be opened yet still reports it
     *
     * @returns The wallets that were recorded as rotating and no longer are, whose streams can be retried at once
     */
    async saveRotationFlags(wire: Row[]): Promise<string[]> {
      if (wire.length === 0) {
        return []
      }
      const rotating = wire
        .filter((row) => row.rotating === true)
        .map((row) => row.id as string)
      // only a row that says so clears the flag. a row carrying no value for it says nothing, and taking that as "not rotating" would offer actions on a wallet the server refuses
      const settled = wire
        .filter((row) => row.rotating === false)
        .map((row) => row.id as string)
      return db.transaction(async (tx) => {
        const cleared =
          settled.length > 0
            ? await tx
                .delete(schema.walletRotations)
                .where(inArray(schema.walletRotations.walletId, settled))
                .returning({ walletId: schema.walletRotations.walletId })
            : []
        if (rotating.length > 0) {
          await tx
            .insert(schema.walletRotations)
            .values(rotating.map((walletId) => ({ walletId })))
            .onConflictDoNothing()
        }
        return cleared.map((row) => row.walletId)
      })
    },

    /**
     * The wallets the server reports a session is rotating
     */
    async rotationFlags(): Promise<string[]> {
      const rows = await db
        .select({ walletId: schema.walletRotations.walletId })
        .from(schema.walletRotations)
      return rows.map((row) => row.walletId)
    },

    /**
     * Rotations this device started and hasn't completed
     */
    async rotations(): Promise<schema.KeyRotation[]> {
      return db.select().from(schema.keyRotations)
    },

    /**
     * Rewind the cursor of each of `streams`, so it downloads every row again next time it opens, deleted ones included
     *
     * @param streams Stream keys, as `${table}:${domainId}`
     */
    async rewindCursors(streams: string[]) {
      const origin = new Date(0)
      await db
        .insert(syncCursors)
        .values(streams.map((stream) => ({ stream, syncedAt: origin })))
        .onConflictDoUpdate({
          target: syncCursors.stream,
          set: { syncedAt: origin },
        })
    },

    /**
     * Queue every sealed row of `walletId` for upload again, the wallet's own and deleted rows included, one millisecond later than it is stored so the server takes it over its own version
     *
     * @param alongside More writes, made in the same transaction
     */
    async requeueWallet(
      walletId: string,
      alongside?: (tx: LocalTx) => Promise<unknown>,
    ) {
      const tables = syncTableList.filter((t) => t.wallet && t.plaintext)
      await db.transaction(async (tx) => {
        for (const table of tables) {
          const ids = table
            .joinDomain(
              tx.select({ id: table.id }).from(table.table).$dynamic(),
            )
            .where(eq(table.wallet!, walletId))
          const opTime = getTableColumns(table.table).opTime!
          // read by the triggers: the update keeps the opTime given here rather than stamping its own, and queues nothing, so the outbox is filled below
          await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
          await tx
            .update(table.table)
            .set({ opTime: sql`${opTime} + interval '1 millisecond'` })
            .where(inArray(table.id, ids))
          await tx.execute(sql`SELECT set_config('nt1.remote', 'off', true)`)
          await tx
            .insert(syncOutbox)
            .select(
              tx
                .select({
                  tableName: sql<string>`${table.sqlName}::text`.as(
                    'table_name',
                  ),
                  rowId: table.id,
                  opTime,
                })
                .from(table.table)
                .where(inArray(table.id, ids)),
            )
            .onConflictDoUpdate({
              target: [syncOutbox.tableName, syncOutbox.rowId],
              set: { opTime: sql`excluded.op_time` },
            })
        }
        await alongside?.(tx)
      })
    },

    /**
     * Every row stored in `walletId`, by table, deleted ones left out
     */
    async walletContents(
      walletId: string,
    ): Promise<Map<ClientSyncTable, Row[]>> {
      const contents = new Map<ClientSyncTable, Row[]>()
      for (const table of syncTableList.filter((t) => t.scope === 'wallet')) {
        const columns = getTableColumns(table.table)
        const rows = await table
          .joinDomain(db.select(columns).from(table.table).$dynamic())
          .where(and(eq(table.wallet!, walletId), not(columns.deleted!)))
        contents.set(table, rows as Row[])
      }
      return contents
    },

    /**
     * Whether a row of `table` arrived for `domainId` that couldn't be opened, so what is stored of that stream is less than the server served
     */
    async hasUnopened(
      table: ClientSyncTable,
      domainId: string,
    ): Promise<boolean> {
      const rows = await db
        .select({ rowId: syncUndecoded.rowId })
        .from(syncUndecoded)
        .where(
          and(
            eq(syncUndecoded.table, table.name),
            eq(syncUndecoded.domain, domainId),
          ),
        )
        .limit(1)
      return rows.length > 0
    },

    /**
     * Whether rows of `walletId` arrived that couldn't be opened, which are kept apart from its tables until the keys change
     *
     * Such a wallet is incomplete however much of it the streams downloaded, which is what forking it has to warn about
     */
    async hasUnopenedRows(walletId: string): Promise<boolean> {
      const rows = await db
        .select({ rowId: syncUndecoded.rowId })
        .from(syncUndecoded)
        .where(
          or(
            eq(syncUndecoded.domain, walletId),
            and(
              eq(syncUndecoded.table, syncTables.wallets.name),
              eq(syncUndecoded.rowId, walletId),
            ),
          ),
        )
        .limit(1)
      return rows.length > 0
    },

    /**
     * Drop the grant `userId` holds on `walletId` as if the server had delivered it dropped, for a wallet the server no longer has
     */
    async dropHeldGrant(userId: string, walletId: string) {
      const { walletGrants } = schema
      await db.transaction(async (tx) => {
        await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
        await tx
          .update(walletGrants)
          .set({
            deleted: true,
            opTime: sql`${walletGrants.opTime} + interval '1 millisecond'`,
          })
          .where(
            and(
              eq(walletGrants.userId, userId),
              eq(walletGrants.walletId, walletId),
            ),
          )
      })
    },

    /**
     * Mark deleted the wallets `userId` owns whose grant to themselves is dropped, which another of their sessions deleted, as if the server had delivered the wallet deleted
     *
     * The owner deleting a wallet drops their own grant on it, and the `wallets` stream joins through that grant, so it stops carrying the wallet row to them. A wallet deleted while this device was offline therefore reaches it through the grant alone
     */
    async deleteWalletsLeftElsewhere(userId: string) {
      const { wallets, walletGrants } = schema
      await db.transaction(async (tx) => {
        const left = tx
          .select({ walletId: walletGrants.walletId })
          .from(walletGrants)
          .where(
            and(
              eq(walletGrants.userId, userId),
              eq(walletGrants.grantedBy, userId),
              eq(walletGrants.deleted, true),
            ),
          )
        await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
        await tx
          .update(wallets)
          .set({
            deleted: true,
            opTime: sql`${wallets.opTime} + interval '1 millisecond'`,
          })
          .where(and(not(wallets.deleted), inArray(wallets.id, left)))
      })
    },

    /**
     * Get ids of wallets for which `userId` has a grant but that we don't have locally
     */
    async missingWallets(userId: string): Promise<string[]> {
      const rows = await db
        .select({ walletId: schema.walletGrants.walletId })
        .from(schema.walletGrants)
        .leftJoin(
          schema.wallets,
          eq(schema.wallets.id, schema.walletGrants.walletId),
        )
        .where(
          and(
            eq(schema.walletGrants.userId, userId),
            not(schema.walletGrants.deleted),
            isNull(schema.wallets.id),
          ),
        )
      return rows.map((r) => r.walletId)
    },

    /**
     * Delete everything in a wallet from this device, including the cursors of its streams so we can sync again from scratch if needed, and its rows kept unopened. The caller must delete the wallet and grants themselves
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
        await tx.delete(syncCursors).where(
          inArray(
            syncCursors.stream,
            tables.map((t) => `${t.name}:${walletId}`),
          ),
        )
        await tx
          .delete(syncUndecoded)
          .where(
            or(
              eq(syncUndecoded.domain, walletId),
              and(
                eq(syncUndecoded.table, syncTables.wallets.name),
                eq(syncUndecoded.rowId, walletId),
              ),
            ),
          )
        await tx
          .delete(schema.walletRotations)
          .where(eq(schema.walletRotations.walletId, walletId))
        // the wallet is no longer here to keep available offline
        await tx
          .delete(schema.offlineWallets)
          .where(eq(schema.offlineWallets.walletId, walletId))
      })
    },
  }
}

export type LocalStore = ReturnType<typeof createLocalStore>

/**
 * Insert the rows of `walletId` among `rows` with `insert`, and refuse the others
 *
 * A row's wallet is its own column or its parent's, which only the database resolves, so the chunk is inserted in a savepoint and undone if a row it stored resolves to another wallet. A row whose parent isn't stored yet resolves to nothing, and is kept
 *
 * @returns The rows inserted
 */
async function insertWithinWallet(
  tx: LocalTx,
  table: ClientSyncTable,
  rows: Row[],
  walletId: string,
  insert: (executor: LocalTx, values: Row[]) => Promise<unknown>,
): Promise<Row[]> {
  const ids = rows.map((row) => row.id as string)
  const outside = async (executor: LocalTx) => {
    const found = (await table
      .joinDomain(
        executor
          .select({ id: table.id, walletId: table.wallet! })
          .from(table.table)
          .$dynamic(),
      )
      .where(inArray(table.id, ids))) as { id: string; walletId: string }[]
    return new Set(
      found.filter((row) => row.walletId !== walletId).map((row) => row.id),
    )
  }

  // a row already stored in another wallet stays there
  const refused = await outside(tx)
  let accepted = rows.filter((row) => !refused.has(row.id as string))
  try {
    await tx.transaction(async (savepoint) => {
      await insert(savepoint, accepted)
      const moved = await outside(savepoint)
      if (moved.size > 0) {
        throw new ForeignRowsError(moved)
      }
    })
  } catch (err) {
    if (!(err instanceof ForeignRowsError)) {
      throw err
    }
    for (const id of err.ids) {
      refused.add(id)
    }
    accepted = accepted.filter((row) => !err.ids.has(row.id as string))
    // not checked again: a row resolves its wallet through a parent in another table, so leaving out rows of this chunk can't move the others
    await insert(tx, accepted)
  }
  if (refused.size > 0) {
    console.error(
      `Refusing ${table.name} rows ${[...refused].join(', ')} delivered for wallet ${walletId}, which belong to another`,
    )
  }
  return accepted
}
