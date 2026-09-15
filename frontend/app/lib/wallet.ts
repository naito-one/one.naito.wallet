import { and, eq, getTableColumns } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { ClientSyncTable, Row } from '~/sync/registry'
import { createLocalStore } from '~/sync/store'
import { claimWallet, forgetDomainKey } from './session'

/**
 * Leave a wallet, and remove everything in it from this device except orphan data
 *
 * The owner leaving deletes the wallet and every grant on it for everyone (docs/security-whitepaper.md, Section 8.2). Anyone else only drops their own grant
 *
 * @param grant The current user's own grant on the wallet
 */
export async function deleteWallet(grant: schema.WalletGrant) {
  const { userId, walletId } = grant
  // if the function is called on a grant already deleted, we fall in the second branch and still hard delete the wallet
  // this will happen if we are revoked access, and the user decides to not keep the wallet
  if (grant.grantedBy === userId && !grant.deleted) {
    // soft delete, which syncs to every holder. the key stays held until the wallet row is uploaded sealed under it
    await db.transaction(async (tx) => {
      await tx
        .update(schema.wallets)
        .set({ deleted: true })
        .where(eq(schema.wallets.id, walletId))
      await tx
        .update(schema.walletGrants)
        .set({ deleted: true })
        .where(
          and(
            eq(schema.walletGrants.walletId, walletId),
            eq(schema.walletGrants.grantedBy, userId),
          ),
        )
    })
  } else {
    // we don't own it, so we have to hard delete locally. if we only soft deleted, upon getting granted access again, it would stay soft deleted and inaccessible. hard deleting forces it to be synced again
    await db.transaction(async (tx) => {
      if (!grant.deleted) {
        await tx
          .update(schema.walletGrants)
          .set({ deleted: true })
          .where(eq(schema.walletGrants.id, grant.id))
      }
      await tx.delete(schema.wallets).where(eq(schema.wallets.id, walletId))
    })
    forgetDomainKey(walletId)
  }
  // TODO: to prevent orphaned data, although it seems silly to download in order to delete, we need to settle all the intermediary tables first
  await createLocalStore(db).forgetWalletContents(walletId)
}

/**
 * Copy a wallet this device holds into a new one the current user owns, under new ids and a new domain key, shared with no one. It holds what this device held, deleted rows left out
 *
 * TODO: planned occurrences will derive their ids from the planned payment's with uuidv5, so a fork will have to derive them again from the copy's
 *
 * @returns The new wallet's id
 */
export async function forkWallet(walletId: string, name: string) {
  const contents = await createLocalStore(db).walletContents(walletId)
  const forkId = crypto.randomUUID()
  // every old id to its copy's
  const idMatcher = new Map<string, string>([[walletId, forkId]])
  for (const rows of contents.values()) {
    for (const row of rows) {
      idMatcher.set(row.id as string, crypto.randomUUID())
    }
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(schema.wallets)
      .values({ id: forkId, name, created: new Date() })
    await tx.insert(schema.walletGrants).values(claimWallet(forkId))
    // parents first, so a row whose parent was left out is left out too
    const tables = [...contents.keys()].sort((a, b) => a.level - b.level)
    for (const table of tables) {
      const copies: Row[] = []
      for (const row of contents.get(table)!) {
        const copy = copyWithIds(table, row, idMatcher)
        if (copy) {
          copies.push(copy)
        } else {
          idMatcher.delete(row.id as string)
        }
      }
      if (copies.length > 0) {
        await tx.insert(table.table).values(copies)
      }
    }
  })
  return forkId
}

/**
 * `row` under its new id, every reference pointed at the copy of its target. Undefined if a required reference has no copy
 */
function copyWithIds(
  table: ClientSyncTable,
  row: Row,
  idMatcher: Map<string, string>,
): Row | undefined {
  // stamped by the triggers as a new local write
  const { opTime: _, ...copy } = row
  copy.id = idMatcher.get(row.id as string)
  for (const [key, column] of Object.entries(getTableColumns(table.table))) {
    // every uuid column but the id names another row of the wallet
    if (key === 'id' || column.getSQLType() !== 'uuid' || row[key] === null) {
      continue
    }
    const target = idMatcher.get(row[key] as string)
    if (!target && column.notNull) {
      return undefined
    }
    copy[key] = target ?? null
  }
  return copy
}
