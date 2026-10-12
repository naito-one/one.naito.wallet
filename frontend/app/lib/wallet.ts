import { and, eq, getTableColumns, isNull } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { contentRows, type ClientSyncTable, type Row } from '~/sync/registry'
import { createLocalStore, type LocalTx } from '~/sync/store'
import { insertDefaultCategories } from './categories'
import type { ImportDetection } from './import/types'
import { plannedZone } from './planned'
import { occurrenceId, occurrencesThrough } from './recurrence'
import { claimWallet, forgetDomainKey, ownKeySource, session } from './session'

/**
 * What the user chooses when they create or rename a wallet
 */
export interface WalletInput {
  name: string
  /**
   * The currency the wallet reports in, and what an account of it starts on. One of `CURRENCIES`
   */
  currency: string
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
async function insertWallet(tx: LocalTx, id: string, input: WalletInput) {
  await tx.insert(schema.wallets).values({
    id,
    name: input.name,
    currency: input.currency,
    created: new Date(),
  })
  if (session.value) {
    await claim(tx, [id])
  }
}

/**
 * Store the rows of a wallet, parents before the rows that name them
 *
 * The rows are stored as they were handed over, so the caller is the one that points them at the wallet and gives them their ids
 */
export async function writeContents(
  tx: LocalTx,
  contents: Map<ClientSyncTable, Row[]>,
) {
  const tables = [...contents.keys()].sort((a, b) => a.level - b.level)
  for (const table of tables) {
    const rows = contents.get(table)!
    if (rows.length > 0) {
      await tx.insert(table.table).values(rows)
    }
  }
}

/**
 * Store a wallet and whatever it starts with: the default categories, rows a file or another wallet gave it, or both
 *
 * @param options.contents Rows already pointed at `walletId` and already given their ids
 * @param options.seedDefaults Whether to give the wallet the default categories. A fork and an import of our own format bring their own categories, so they ask for none
 * @param categoryNames The name to give a keyed default category, by its key, for the ones the app names itself rather than the user. The caller translates them, since this is not a component
 */
export async function writeWallet(
  tx: LocalTx,
  walletId: string,
  input: WalletInput,
  options: {
    contents?: Map<ClientSyncTable, Row[]>
    seedDefaults: boolean
  },
  categoryNames: Partial<Record<string, string>> = {},
) {
  await insertWallet(tx, walletId, input)
  if (options.seedDefaults) {
    await insertDefaultCategories(tx, walletId, categoryNames)
  }
  if (options.contents) {
    await writeContents(tx, options.contents)
  }
}

/**
 * Create a wallet holding nothing but its default categories
 *
 * @param categoryNames The name to give a keyed default category, by its key, for the ones the app names itself rather than the user. The caller translates them, since this is not a component
 * @returns The new wallet's id
 */
export async function createWallet(
  input: WalletInput,
  categoryNames: Partial<Record<string, string>> = {},
) {
  const walletId = crypto.randomUUID()
  await db.transaction((tx) =>
    writeWallet(tx, walletId, input, { seedDefaults: true }, categoryNames),
  )
  return walletId
}

/**
 * Create a wallet from a file the user chose, holding what that file carried
 *
 * The rows are built here rather than when the file was read, since every row has to name the wallet that only exists now, and an account the file gave no currency falls back to the one the user picked
 *
 * @param categoryNames The name to give a keyed default category, by its key, for a file that brings no categories of its own
 * @returns The new wallet's id
 */
export async function importWallet(
  detection: ImportDetection,
  input: WalletInput,
  categoryNames: Partial<Record<string, string>> = {},
) {
  const walletId = crypto.randomUUID()
  const contents = detection.build(walletId, input.currency)
  await db.transaction((tx) =>
    writeWallet(
      tx,
      walletId,
      input,
      { contents, seedDefaults: detection.seedDefaults },
      categoryNames,
    ),
  )
  return walletId
}

/**
 * Every row of `walletId` this device holds, deleted rows left out, which is what an export writes and a fork copies
 */
export async function walletContents(walletId: string) {
  return createLocalStore(db).walletContents(walletId)
}

/**
 * Keep `walletId` fully downloaded on this device, or stop doing so
 *
 * The sync engine follows this table, so marking a wallet opens every one of its streams and unmarking closes them again. The choice is this device's alone and is never synced
 */
export async function keepWalletOffline(walletId: string, keep: boolean) {
  if (keep) {
    await db
      .insert(schema.offlineWallets)
      .values({ walletId })
      .onConflictDoNothing()
  } else {
    await db
      .delete(schema.offlineWallets)
      .where(eq(schema.offlineWallets.walletId, walletId))
  }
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
 * Whether rows of `walletId` arrived that this device couldn't open, so what is stored of it is incomplete whatever its streams downloaded
 */
export async function walletHasUnopenedRows(walletId: string) {
  return createLocalStore(db).hasUnopenedRows(walletId)
}

/**
 * Copy a wallet this device holds into a new one, under new ids and a new domain key, shared with no one. It holds what this device held, deleted rows left out
 *
 * @returns The new wallet's id
 */
export async function forkWallet(walletId: string, name: string) {
  const [wallet] = await db
    .select({ currency: schema.wallets.currency })
    .from(schema.wallets)
    .where(eq(schema.wallets.id, walletId))
  if (!wallet) {
    throw new Error(`No wallet ${walletId} to fork`)
  }
  const contents = await walletContents(walletId)
  const forkId = crypto.randomUUID()
  await db.transaction((tx) =>
    writeWallet(
      tx,
      forkId,
      { name, currency: wallet.currency },
      {
        contents: remapWallet(contents, walletId, forkId),
        seedDefaults: false,
      },
    ),
  )
  return forkId
}

/**
 * The rows of one wallet as the rows of another: every row under an id of its own, every reference pointed at the copy of the row it named
 *
 * A row whose required reference has no copy is left out, and so is everything that required it in turn, since a fork of a wallet this device only partly holds would otherwise store a row pointing at nothing
 *
 * An occurrence of a planned payment carries an id derived from that payment's, so the copies derive theirs from the copy of the payment. A record or an entry the schedule does not account for keeps the fresh id it was given, which is what a record the user moved off its occurrence is
 *
 * Total: every map of rows produces a map of rows, and nothing is written, so a caller can count what a file would store before storing any of it
 */
export function remapWallet(
  contents: Map<ClientSyncTable, Row[]>,
  sourceWalletId: string,
  targetWalletId: string,
): Map<ClientSyncTable, Row[]> {
  // every old id to its copy's
  const idMatcher = new Map<string, string>([[sourceWalletId, targetWalletId]])
  for (const rows of contents.values()) {
    for (const row of rows) {
      idMatcher.set(row.id as string, crypto.randomUUID())
    }
  }
  deriveOccurrenceIds(contents, idMatcher)

  const copies = new Map<ClientSyncTable, Row[]>()
  // parents first, so a row whose parent was left out is left out too
  const tables = [...contents.keys()].sort((a, b) => a.level - b.level)
  for (const table of tables) {
    const kept: Row[] = []
    for (const row of contents.get(table)!) {
      const copy = copyWithIds(table, row, idMatcher)
      if (copy) {
        kept.push(copy)
      } else {
        idMatcher.delete(row.id as string)
      }
    }
    copies.set(table, kept)
  }
  return copies
}

/**
 * Point the copy of every occurrence at the id its planned payment's copy derives, in place in `idMatcher`
 *
 * A dismissed occurrence says which date it stands for, so its id is derived from that date alone. A validated one does not: the record carries the date the user gave it, which may be any day. So the schedule is walked instead, and a record is recognised as an occurrence when its id is the one some date of that schedule derives. The walk stops once every record of the payment is accounted for
 */
function deriveOccurrenceIds(
  contents: Map<ClientSyncTable, Row[]>,
  idMatcher: Map<string, string>,
) {
  const entries = contentRows(contents, 'planned_entries')
  const records = contentRows(contents, 'records')
  for (const row of contentRows(contents, 'planned')) {
    const oldId = row.id as string
    const newId = idMatcher.get(oldId)!
    const zone = plannedZone(row as unknown as schema.Planned)

    for (const entry of entries) {
      if (entry.plannedId !== oldId) {
        continue
      }
      const date = entry.plannedDate as Date
      if (entry.id === occurrenceId(oldId, date, 'entry')) {
        idMatcher.set(entry.id as string, occurrenceId(newId, date, 'entry'))
      }
    }

    const pending = new Set(
      records
        .filter((record) => record.plannedId === oldId)
        .map((record) => record.id as string),
    )
    const claim = (date: Date) => {
      // the two halves of a validated planned transfer, which derive from the same date under different domains
      for (const domain of ['records', 'records:in'] as const) {
        const derived = occurrenceId(oldId, date, domain)
        if (pending.delete(derived)) {
          idMatcher.set(derived, occurrenceId(newId, date, domain))
        }
      }
      return pending.size === 0
    }
    if (pending.size === 0) {
      continue
    }
    const rule = row.recurrenceRule as string | null
    if (rule) {
      occurrencesThrough(row.startDate as Date, rule, zone, claim)
    } else {
      // a payment that happens once is its own only occurrence, and `occurrencesThrough` answers it without walking anything
      claim(row.startDate as Date)
    }
  }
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
