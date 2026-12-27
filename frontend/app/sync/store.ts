import {
  and,
  eq,
  getTableColumns,
  inArray,
  isNotNull,
  isNull,
  not,
  notInArray,
  or,
  sql,
} from 'drizzle-orm'
import type { PgliteDatabase } from 'drizzle-orm/pglite'
import type { PgColumn } from 'drizzle-orm/pg-core'
import * as schema from '../db/schema'
import { buildConflictUpdateColumns } from '../lib/shared'
import { tombstone } from './codec'
import {
  syncTableList,
  syncTables,
  tablesOf,
  type ClientSyncTable,
  type Row,
} from './registry'

/**
 * Rows of the current user that depend on their keys, deleted ones included
 */
export interface UserRows {
  grants: schema.WalletGrant[]
  knownUsers: schema.KnownUser[]
  importTemplates: schema.ImportTemplate[]
  seenTips: schema.SeenTip[]
}

export type LocalDb = PgliteDatabase<typeof schema>

/**
 * A transaction opened on `LocalDb`
 */
export type LocalTx = Parameters<Parameters<LocalDb['transaction']>[0]>[0]

/**
 * Rows per INSERT statement when applying received rows
 */
// far under Postgres's limit of 65535 bind parameters, even for the widest table
const APPLY_CHUNK_SIZE = 500

/**
 * Thrown inside a savepoint to undo a chunk with rows of another wallet
 */
class ForeignRowsError extends Error {
  constructor(readonly ids: Set<string>) {
    super('Rows of another wallet')
  }
}

/**
 * Everything the sync engine reads and writes in the local database
 */
// joins a table onto its own outbox entries
const queued = (table: ClientSyncTable) =>
  and(
    eq(schema.syncOutbox.tableName, table.sqlName),
    eq(schema.syncOutbox.rowId, table.id),
  )

/**
 * Delete every synced row, cursor, queued change, unopened row and demo wallet through `tx`
 */
export async function clearSynced(tx: LocalTx) {
  for (const table of new Set(syncTableList.map((t) => t.table))) {
    await tx.delete(table)
  }
  await tx.delete(schema.syncCursors)
  await tx.delete(schema.syncOutbox)
  await tx.delete(schema.syncUndecoded)
  await tx.delete(schema.keyRotations)
  await tx.delete(schema.keySources)
  await tx.delete(schema.walletRotations)
  await tx.delete(schema.demoWallets)
}

export function createLocalStore(db: LocalDb) {
  const { syncCursors, syncOutbox, syncUndecoded } = schema

  // the unopened rows of a wallet: those of its wallet tables, and its own row on the `wallets` stream
  const undecodedOf = (walletId: string) =>
    or(
      eq(syncUndecoded.domain, walletId),
      and(
        eq(syncUndecoded.table, syncTables.wallets.name),
        eq(syncUndecoded.rowId, walletId),
      ),
    )
  // matches each of `rows` while it still has the `op_time` it was read with
  const sameVersion = (table: ClientSyncTable, rows: Row[]) =>
    or(
      ...rows.map((row) =>
        and(
          eq(table.id, row.id as string),
          eq(getTableColumns(table.table).opTime!, row.opTime as Date),
        ),
      ),
    )
  const moveCursors = (
    executor: LocalDb | LocalTx,
    cursors: schema.SyncCursor[],
  ) =>
    executor
      .insert(syncCursors)
      .values(cursors)
      .onConflictDoUpdate({
        target: syncCursors.stream,
        set: {
          syncedAt: sql`greatest(${syncCursors.syncedAt}, excluded.synced_at)`,
          caughtUp: sql`${syncCursors.caughtUp} OR excluded.caught_up`,
        },
      })

  return {
    /**
     * Store rows received from the server, store the unopened ones separately, and move the stream's cursor forward
     *
     * A row is only replaced by a newer version
     *
     * @param walletId Wallet the rows were delivered for. Rows belonging to another wallet are refused and logged (docs/security-whitepaper.md, Section 6.3)
     */
    async applyRemote(
      table: ClientSyncTable,
      rows: Row[],
      cursor?: schema.SyncCursor,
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
        // tells the triggers the rows come from the server. reset when the transaction ends
        await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
        for (let i = 0; i < rows.length; i += APPLY_CHUNK_SIZE) {
          let chunk = rows.slice(i, i + APPLY_CHUNK_SIZE)
          if (walletId && table.domainType === 'wallet') {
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
        // we only keep a version newer than the stored row. last-write-wins would drop any other version once it opens
        // a reconnect sends older versions again, such as rows sealed under the key a rotation replaced
        const stored = new Map(
          undecoded.length === 0
            ? []
            : (
                await tx
                  .select({
                    id: table.id,
                    opTime: getTableColumns(table.table).opTime!,
                  })
                  .from(table.table)
                  .where(
                    inArray(
                      table.id,
                      undecoded.map((entry) => entry.rowId),
                    ),
                  )
              ).map((row) => [row.id as string, row.opTime as Date]),
        )
        const newer = undecoded.filter((entry) => {
          const storedAt = stored.get(entry.rowId)
          return storedAt === undefined || entry.opTime > storedAt
        })
        if (newer.length > 0) {
          await tx
            .insert(syncUndecoded)
            .values(newer)
            .onConflictDoUpdate({
              target: [syncUndecoded.table, syncUndecoded.rowId],
              set: buildConflictUpdateColumns(syncUndecoded),
              setWhere: sql`excluded.op_time > ${syncUndecoded.opTime}`,
            })
        }
        if (cursor) {
          await moveCursors(tx, [cursor])
        }
      })
    },

    /**
     * Move each cursor forward to its `syncedAt`. A cursor never moves back
     */
    async moveCursors(cursors: schema.SyncCursor[]) {
      await moveCursors(db, cursors)
    },

    /**
     * Get the key of every cursor whose table finished its first download
     */
    async caughtUpStreams(): Promise<string[]> {
      const rows = await db
        .select({ stream: syncCursors.stream })
        .from(syncCursors)
        .where(eq(syncCursors.caughtUp, true))
      return rows.map((row) => row.stream)
    },

    /**
     * Get the cursors of `streams`, keyed by stream. A stream without a cursor has no entry
     */
    async getCursors(streams: string[]): Promise<Map<string, Date>> {
      const rows = await db
        .select({ stream: syncCursors.stream, syncedAt: syncCursors.syncedAt })
        .from(syncCursors)
        .where(inArray(syncCursors.stream, streams))
      return new Map(rows.map((row) => [row.stream, row.syncedAt]))
    },

    /**
     * Ids of the demo wallets, which stay on this device
     */
    async demoWallets(): Promise<string[]> {
      const rows = await db
        .select({ id: schema.demoWallets.walletId })
        .from(schema.demoWallets)
      return rows.map((row) => row.id)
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
     * Rows of `table` in `domainId` waiting in the outbox, oldest first
     *
     * @param within Wallets whose rows we keep, for a table with a wallet column. Empty keeps every wallet
     */
    queuedRows(
      table: ClientSyncTable,
      domainId: string,
      limit: number,
      within: string[] = [],
    ): Promise<Row[]> {
      return queuedRows(db, table, domainId, limit, { within })
    },

    /**
     * Rows of `domainId` waiting in the outbox, across `tables`, for one upload batch
     *
     * The tables come in the order given, and the rows of each oldest first. A row of a table several registrations share, like a grant the user issued to themselves, comes only under the first of them
     *
     * @param tables The tables of the domain, in registry order
     * @param unsealable Wallets whose rows we leave out of the tables sealed under a domain key
     * @param held Wallets whose rows we leave out of every table, except deletions. The server lets a wallet be left during a rotation
     * @param after A batch the server holds, whose rows we leave out
     */
    async queuedBatch(
      tables: ClientSyncTable[],
      domainId: string,
      limit: number,
      {
        unsealable,
        held,
        after = [],
      }: {
        unsealable: string[]
        held: string[]
        after?: { table: ClientSyncTable; rows: Row[] }[]
      },
    ): Promise<{ table: ClientSyncTable; rows: Row[] }[]> {
      return db.transaction(async (tx) => {
        const segments: { table: ClientSyncTable; rows: Row[] }[] = []
        // ids already in this batch or in `after`, per SQL table
        const picked = new Map<string, string[]>()
        for (const { table, rows } of after) {
          picked.set(table.sqlName, [
            ...(picked.get(table.sqlName) ?? []),
            ...rows.map((row) => row.id as string),
          ])
        }
        // the engine's outbox counts can be older than this transaction. relying on them could send a child without its parent
        const waiting = await tx
          .selectDistinct({ name: syncOutbox.tableName })
          .from(syncOutbox)
        const names = new Set(waiting.map((entry) => entry.name))
        let left = limit
        for (const table of tables.filter((t) => names.has(t.sqlName))) {
          const seen = picked.get(table.sqlName) ?? []
          const rows =
            left > 0
              ? await queuedRows(tx, table, domainId, left, {
                  wallets: table.plaintext ? unsealable : [],
                  held,
                  ids: seen,
                })
              : []
          if (rows.length > 0) {
            segments.push({ table, rows })
            picked.set(table.sqlName, [
              ...seen,
              ...rows.map((row) => row.id as string),
            ])
            left -= rows.length
          }
        }
        return segments
      })
    },

    /**
     * Remove rows the server acknowledged from the outbox, unless they changed since
     *
     * @returns The ids of the rows removed
     */
    async unqueue(table: ClientSyncTable, rows: Row[]): Promise<string[]> {
      if (rows.length === 0) {
        return []
      }
      const removed = await db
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
        .returning({ rowId: syncOutbox.rowId })
      return removed.map(({ rowId }) => rowId)
    },

    /**
     * Delete rows the server refused for good, unless they changed since. The server sends its version of them, if it has one
     *
     * @returns The rows deleted
     */
    async discard(table: ClientSyncTable, rows: Row[]): Promise<Row[]> {
      if (rows.length === 0) {
        return []
      }
      return db
        .delete(table.table)
        .where(sameVersion(table, rows))
        .returning() as Promise<Row[]>
    },

    /**
     * Stamp rows again with the current time, unless they changed since, and queue them again
     *
     * For rows stamped while the clock was ahead. An update would keep them ahead, because a local update is always dated after the version it replaces
     */
    async restamp(table: ClientSyncTable, rows: Row[]) {
      if (rows.length === 0) {
        return
      }
      await db.transaction(async (tx) => {
        const deleted = await tx
          .delete(table.table)
          .where(sameVersion(table, rows))
          .returning()
        if (deleted.length > 0) {
          // the triggers stamp the insert and queue it
          await tx.insert(table.table).values(deleted)
        }
      })
    },

    /**
     * Get the grant each wallet's domain key came from
     */
    async keySources(): Promise<schema.KeySource[]> {
      return db.select().from(schema.keySources)
    },

    /**
     * Store the grant each wallet's domain key now comes from
     *
     * @param executor Transaction storing the grants, if this device wrote them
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
     * Get every stored grant, known user, import template and seen tip, deleted ones included. All of them belong to the current user
     */
    async userRows(): Promise<UserRows> {
      const [grants, knownUsers, importTemplates, seenTips] = await Promise.all(
        [
          db.select().from(schema.walletGrants),
          db.select().from(schema.knownUsers),
          db.select().from(schema.importTemplates),
          db.select().from(schema.seenTips),
        ],
      )
      return { grants, knownUsers, importTemplates, seenTips }
    },

    /**
     * Get every row that couldn't be opened
     */
    async undecoded(): Promise<schema.SyncUndecoded[]> {
      return db.select().from(syncUndecoded)
    },

    /**
     * Delete every synced row, cursor, queued change and unopened row
     */
    async clear() {
      await db.transaction(clearSynced)
    },

    /**
     * Store the rotation flag of each wallet of `wire`, unless the stored flag is newer
     *
     * We read the wire form, so a wallet that can't be opened yet still reports its flag
     */
    async saveRotationFlags(wire: Row[]) {
      const flags = wire
        // a missing value doesn't clear the flag, or we would offer actions the server refuses
        .filter(
          (row) =>
            typeof row.rotationLease === 'string' || row.rotationLease === null,
        )
        .map((row) => ({
          walletId: row.id as string,
          leaseId: row.rotationLease as string | null,
          syncedAt: new Date(row.syncedAt as string),
        }))
        .filter((flag) => !isNaN(flag.syncedAt.valueOf()))
      if (flags.length === 0) {
        return
      }
      await db
        .insert(schema.walletRotations)
        .values(flags)
        .onConflictDoUpdate({
          target: schema.walletRotations.walletId,
          set: buildConflictUpdateColumns(schema.walletRotations, [
            'leaseId',
            'syncedAt',
          ]),
          setWhere: sql`excluded.synced_at >= ${schema.walletRotations.syncedAt}`,
        })
    },

    /**
     * Get the rotations this device started and hasn't completed
     */
    async rotations(): Promise<schema.KeyRotation[]> {
      return db.select().from(schema.keyRotations)
    },

    /**
     * Queue every sealed row of `walletId` for upload again, deleted ones included
     *
     * Each row's opTime moves 1ms past its newest version we received, opened or not, so the server takes it over its own version
     *
     * @param alongside More writes for the same transaction
     * @param options `deleteUnopened` also uploads a deleted version of every row of the wallet we received but couldn't open, then forgets the unopened versions. A takeover uses it (docs/security-whitepaper.md, Section 8.3)
     */
    async requeueWallet(
      walletId: string,
      alongside?: (tx: LocalTx) => Promise<unknown>,
      { deleteUnopened = false } = {},
    ) {
      const tables = syncTableList.filter((t) => t.wallet && t.plaintext)
      await db.transaction(async (tx) => {
        if (deleteUnopened) {
          // before the queries below, which find a child row's wallet through its parent, possibly one of these
          await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
          for (const entry of await tx
            .select()
            .from(syncUndecoded)
            .where(eq(syncUndecoded.domain, walletId))) {
            const table = syncTables[entry.table as keyof typeof syncTables]
            // a row we hold is requeued with the others
            await tx
              .insert(table.table)
              .values(tombstone(table, entry.wire))
              .onConflictDoNothing({ target: table.id })
          }
          await tx.execute(sql`SELECT set_config('nt1.remote', 'off', true)`)
        }
        for (const table of tables) {
          const ids = table
            .joinDomain(
              tx.select({ id: table.id }).from(table.table).$dynamic(),
            )
            .where(eq(table.wallet!, walletId))
          const opTime = getTableColumns(table.table).opTime!
          const unopened = tx
            .select({ opTime: syncUndecoded.opTime })
            .from(syncUndecoded)
            .where(
              and(
                eq(syncUndecoded.table, table.name),
                eq(syncUndecoded.rowId, table.id),
              ),
            )
          // the triggers keep our opTime and queue nothing. we fill the outbox below
          await tx.execute(sql`SELECT set_config('nt1.remote', 'on', true)`)
          await tx
            .update(table.table)
            .set({
              opTime: sql`greatest(${opTime}, (${unopened})) + interval '1 millisecond'`,
            })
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
        if (deleteUnopened) {
          await tx.delete(syncUndecoded).where(undecodedOf(walletId))
        }
        await alongside?.(tx)
      })
    },

    /**
     * Get the rows of `walletId` by table, in registry order, without deleted ones
     *
     * @param stored Returns true if the database holds the column. The backup reads a database from the last release, so some columns of this release may be missing. A table with none of its columns stored is left empty
     */
    async walletContents(
      walletId: string,
      executor: LocalDb | LocalTx = db,
      stored: (column: PgColumn) => boolean = () => true,
    ): Promise<Map<ClientSyncTable, Row[]>> {
      const contents = new Map<ClientSyncTable, Row[]>()
      for (const table of tablesOf('wallet')) {
        const columns = Object.fromEntries(
          Object.entries(getTableColumns(table.table)).filter(([, column]) =>
            stored(column),
          ),
        )
        if (!columns.deleted) {
          contents.set(table, [])
          continue
        }
        const rows = await table
          .joinDomain(executor.select(columns).from(table.table).$dynamic())
          .where(and(eq(table.wallet!, walletId), not(columns.deleted!)))
        contents.set(table, rows as Row[])
      }
      return contents
    },

    /**
     * Returns true if a row of `table` for `domainId` couldn't be opened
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
     * Returns true if a row of `walletId` couldn't be opened, so the local copy is incomplete
     */
    async hasUnopenedRows(walletId: string): Promise<boolean> {
      const rows = await db
        .select({ rowId: syncUndecoded.rowId })
        .from(syncUndecoded)
        .where(undecodedOf(walletId))
        .limit(1)
      return rows.length > 0
    },

    /**
     * Drop the grant of `userId` on `walletId` locally. Used for a wallet the server no longer has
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
     * Delete the wallets `userId` owns whose own grant is dropped
     *
     * The `wallets` stream joins through the grant, so it never delivers the deleted wallet. We only learn about it through the dropped grant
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
     * Get ids of wallets deleted here whose deletion still waits to upload
     */
    async queuedWalletDeletions(): Promise<string[]> {
      const rows = await db
        .select({ id: schema.wallets.id })
        .from(schema.wallets)
        .innerJoin(schema.syncOutbox, queued(syncTables.wallets))
        .where(eq(schema.wallets.deleted, true))
      return rows.map((r) => r.id)
    },

    /**
     * Delete the rows, cursors and unopened rows of a wallet from this device. The caller deletes the wallet and its grants
     *
     * A row we can't trace back to its wallet, like a record whose account is missing, isn't deleted. Settle the wallet's streams before calling
     */
    async forgetWalletContents(walletId: string) {
      // children first, since they reach their wallet through their parents
      const tables = tablesOf('wallet').reverse()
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
        await tx.delete(syncUndecoded).where(undecodedOf(walletId))
        await tx
          .delete(schema.walletRotations)
          .where(eq(schema.walletRotations.walletId, walletId))
      })
    },
  }
}

export type LocalStore = ReturnType<typeof createLocalStore>

/**
 * Query the wallets the server reports as rotating
 */
export function flaggedWallets(db: LocalDb) {
  return db
    .select({ walletId: schema.walletRotations.walletId })
    .from(schema.walletRotations)
    .where(isNotNull(schema.walletRotations.leaseId))
}

/**
 * Rows of `table` in `domainId` waiting in the outbox, oldest first
 *
 * @param filters `within`: wallets whose rows we keep, all if empty. `wallets`: wallets whose rows we leave out. `held`: wallets whose rows we leave out, except deletions. `ids`: rows we leave out
 */
async function queuedRows(
  executor: LocalDb | LocalTx,
  table: ClientSyncTable,
  domainId: string,
  limit: number,
  {
    within = [],
    wallets = [],
    held = [],
    ids = [],
  }: {
    within?: string[]
    wallets?: string[]
    held?: string[]
    ids?: string[]
  } = {},
): Promise<Row[]> {
  const conditions = [eq(table.domain, domainId)]
  if (table.wallet && within.length > 0) {
    conditions.push(inArray(table.wallet, within))
  }
  if (table.wallet && wallets.length > 0) {
    conditions.push(notInArray(table.wallet, wallets))
  }
  if (table.wallet && held.length > 0) {
    conditions.push(
      or(
        notInArray(table.wallet, held),
        eq(getTableColumns(table.table).deleted!, true),
      )!,
    )
  }
  if (ids.length > 0) {
    conditions.push(notInArray(table.id, ids))
  }
  const rows = await table
    .joinDomain(
      executor
        .select(getTableColumns(table.table))
        .from(table.table)
        .$dynamic()
        .innerJoin(schema.syncOutbox, queued(table)),
    )
    .where(and(...conditions))
    // oldest first. a row refused as dated ahead then only holds back rows dated later, and the server refuses those too
    .orderBy(schema.syncOutbox.opTime)
    .limit(limit)
  return rows as Row[]
}

/**
 * Insert the rows of `rows` belonging to `walletId`, and refuse the others
 *
 * Only the database can resolve a row's wallet through its parent. So we insert in a savepoint, and undo it if a row resolves to another wallet. A row whose parent isn't stored yet is kept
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
    // no second check needed. parents are in another table, so removing rows of this chunk can't change the others
    await insert(tx, accepted)
  }
  if (refused.size > 0) {
    console.error(
      `Refusing ${table.name} rows ${[...refused].join(', ')} delivered for wallet ${walletId}, which belong to another`,
    )
  }
  return accepted
}
