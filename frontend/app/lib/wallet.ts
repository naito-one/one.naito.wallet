import { and, eq, getTableColumns, isNull } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import type { ClientSyncTable, Row } from '~/sync/registry'
import { createLocalStore, type LocalTx } from '~/sync/store'
import { claimWallet, forgetDomainKey, ownKeySource, session } from './session'

/**
 * Why a wallet can't be used as usual
 */
export enum WalletStatus {
  /**
   * Can be used
   */
  ok,
  /**
   * Currently being rotated by this session
   */
  rotating,
  /**
   * Its rotation was started on this device by a session that ended, such as by expiring, and waits to be continued
   */
  resumable,
  /**
   * Access was revoked. either:
   * - intentionally by the owner
   * - the owner deleted the wallet
   * - the wallet cannot be found on the server
   */
  revoked,
  /**
   * Currently being rotated by another session
   */
  rotatingElsewhere,
  /**
   * We hold a grant on it that opens once we verify its owner, and nothing is uploaded to it until then. Either:
   * - its owner isn't a known user yet
   * - its owner reissued our grant under new keys, such as after changing their password. The key we still hold is one they no longer use
   */
  unverified,
  /**
   * Its grant is held but doesn't verify, so we have no domain key. Either:
   * - the session is locked, or the keys haven't finished unwrapping yet
   * - its owner changed their password before this device ever held its key, and we have to verify their new keys
   * - we changed our password, and its owner has to verify our new keys and share it again
   * - the server tampered with the grant
   */
  unreadable,
}

/**
 * A wallet as the interface shows it, with what the current user may do with it
 */
export interface WalletItem {
  /**
   * A placeholder named by the caller when `unopened`
   */
  wallet: schema.Wallet
  /**
   * No row of the wallet is stored, since we never held its key. Only leaving it is possible
   */
  unopened: boolean
  /**
   * Our own grant on it. None for a wallet created without an account, which the next session claims
   */
  held?: schema.WalletGrant
  owner: boolean
  /**
   * The grants we issued to others on it
   */
  issued: schema.WalletGrant[]
  status: WalletStatus
}

/**
 * Store a grant to ourselves on each of `walletIds` under a fresh domain key, which claims it on the server, and record it as the key's source (docs/security-whitepaper.md, Section 8.1)
 */
async function claim(tx: LocalTx, walletIds: string[]) {
  if (walletIds.length === 0) {
    return
  }
  const grants = await tx
    .insert(schema.walletGrants)
    .values(walletIds.map((walletId) => claimWallet(walletId)))
    .returning()
  await createLocalStore(db).saveKeySources(grants.map(ownKeySource), tx)
}

/**
 * Store a wallet, and a grant to ourselves on it when a session is open, which claims it on the server (docs/security-whitepaper.md, Section 8.1)
 *
 * Without an account we hold no keys to wrap a domain key with, so the wallet is stored without a grant and stays on this device until `claimLocalWallets` claims it. A session with no connection claims it here like any other, and its grant waits in the outbox
 */
async function insertWallet(tx: LocalTx, id: string, name: string) {
  await tx.insert(schema.wallets).values({ id, name, created: new Date() })
  if (session.value) {
    await claim(tx, [id])
  }
}

/**
 * Create an empty wallet
 *
 * @returns The new wallet's id
 */
export async function createWallet(name: string) {
  const walletId = crypto.randomUUID()
  await db.transaction(async (tx) => {
    await insertWallet(tx, walletId, name)
  })
  return walletId
}

/**
 * Claim every wallet stored here that no grant covers, each under a fresh domain key
 *
 * Called when a session opens, since a wallet created without an account has no grant and no domain key, and only a claim makes it sync
 */
export async function claimLocalWallets() {
  const unclaimed = await db
    .select({ id: schema.wallets.id })
    .from(schema.wallets)
    .leftJoin(
      schema.walletGrants,
      eq(schema.walletGrants.walletId, schema.wallets.id),
    )
    .where(isNull(schema.walletGrants.id))
  await db.transaction((tx) =>
    claim(
      tx,
      unclaimed.map((wallet) => wallet.id),
    ),
  )
}

/**
 * Leave a wallet, and remove everything in it from this device except orphan data
 *
 * The owner leaving deletes the wallet and every grant on it for everyone (docs/security-whitepaper.md, Section 8.2). Anyone else only drops their own grant
 *
 * @param grant The current user's own grant on the wallet. None for a wallet created without an account, which nothing but this device knows about, so it is hard deleted
 */
export async function deleteWallet(
  walletId: string,
  grant?: schema.WalletGrant,
) {
  // if the function is called on a grant already deleted, we fall in the second branch and still hard delete the wallet
  // this will happen if we are revoked access, and the user decides to not keep the wallet
  if (grant && grant.grantedBy === grant.userId && !grant.deleted) {
    const { userId } = grant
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
    // an unclaimed wallet is hard deleted too, since nothing outside this device knows it exists
    await db.transaction(async (tx) => {
      if (grant && !grant.deleted) {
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
 * Copy a wallet this device holds into a new one, under new ids and a new domain key, shared with no one. It holds what this device held, deleted rows left out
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
    await insertWallet(tx, forkId, name)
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
