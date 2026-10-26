import { and, eq, inArray, lt, notExists, or, sql } from 'drizzle-orm'
import { db, type Executor } from '../db/database'
import {
  accounts,
  labels,
  planned,
  plannedEntries,
  plannedLabels,
  records,
  recordLabels,
  sessions,
  walletGrants,
  wallets,
} from '../db/schema'

/**
 * How long a deleted parent keeps its children, and an unclaimed wallet waits for its claim, in ms
 *
 * Long enough for the client that deleted the parent, or uploaded the wallet, to have finished its uploads
 */
export const RETENTION = 90 * 24 * 60 * 60 * 1000

/**
 * Key of the Postgres advisory lock a cleanup run holds, so only one backend node runs it at a time
 */
export const CLEANUP_LOCK = 0x6e74_3163 // "nt1c"

/**
 * Hard delete the rows no client can bring back, and the expired sessions
 *
 * A deleted row whose parent isn't deleted stays as a tombstone, so last-write-wins can still refuse a stale edit of it. Every step is idempotent
 *
 * @param cutoff Rows stored before it count as older than `RETENTION`
 * @returns False if another node was already running the cleanup
 */
export async function cleanUp(
  executor: Executor = db,
  cutoff = new Date(Date.now() - RETENTION),
): Promise<boolean> {
  return executor.transaction(async (tx) => {
    const { rows } = await tx.execute<{ locked: boolean }>(
      sql`SELECT pg_try_advisory_xact_lock(${CLEANUP_LOCK}) AS locked`,
    )
    if (!rows[0]?.locked) {
      return false
    }

    // a deleted wallet can't come back. a write to it needs a live grant, and uploading its row again only creates an unclaimed wallet
    // its contents go through ON DELETE CASCADE
    await tx
      .delete(wallets)
      .where(and(eq(wallets.deleted, true), lt(wallets.syncedAt, cutoff)))
    // such as a client that stopped between uploading the wallet and its grant
    await tx
      .delete(wallets)
      .where(
        and(
          lt(wallets.syncedAt, cutoff),
          notExists(
            tx
              .select({ id: walletGrants.id })
              .from(walletGrants)
              .where(eq(walletGrants.walletId, wallets.id)),
          ),
        ),
      )

    // the children of a deleted account, planned payment, record or label. clients hide a row under a deleted parent, so a stale edit of one stays out of sight
    // a deleted category's children stay. deleting a category moves them, and a record left in it shows as an unknown category
    // a deleted account's planned payments stay too. the other half of a transfer made from one still references it, and nulling that reference would break the record's seal
    await tx
      .delete(records)
      .where(inArray(records.accountId, expired(tx, accounts, cutoff)))
    const deletedPlanned = expired(tx, planned, cutoff)
    const deletedLabels = expired(tx, labels, cutoff)
    await tx
      .delete(plannedEntries)
      .where(inArray(plannedEntries.plannedId, deletedPlanned))
    await tx
      .delete(plannedLabels)
      .where(
        or(
          inArray(plannedLabels.plannedId, deletedPlanned),
          inArray(plannedLabels.labelId, deletedLabels),
        ),
      )
    await tx
      .delete(recordLabels)
      .where(
        or(
          inArray(recordLabels.recordId, expired(tx, records, cutoff)),
          inArray(recordLabels.labelId, deletedLabels),
        ),
      )

    await tx.delete(sessions).where(lt(sessions.expiresAt, new Date()))

    // TODO: hard delete unredeemed subscription claims after 90 days, once subscriptions exist (docs/security-whitepaper.md, Section 9)

    // TODO: hard delete users who's subscription ended 365 days ago, when subscriptions exist
    // need to think about what happens if that account was still sharing wallets with subscribed users
    return true
  })
}

/**
 * Select the ids of the rows of `table` deleted before `cutoff`
 */
function expired(
  executor: Executor,
  table: typeof accounts | typeof planned | typeof records | typeof labels,
  cutoff: Date,
) {
  return executor
    .select({ id: table.id })
    .from(table)
    .where(and(eq(table.deleted, true), lt(table.syncedAt, cutoff)))
}
