import type { PGlite } from '@electric-sql/pglite'
import { getTableColumns, getTableName, not } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { drizzle } from 'drizzle-orm/pglite'
import { db, type LocalPg } from '~/db/database'
import { DB_NAME, idbName } from '~/db/name'
import * as schema from '~/db/schema'
import { createLocalStore } from '~/sync/store'
import type { TextFile } from '~/utils'
import { selectWholeWallet, walletExportFile } from './export'
import { forgetHomeSnapshot } from './homeSnapshot'
import { oneNaitoWalletFormat } from './import/one.naito.wallet'
import { importWallet } from './wallet'

/**
 * Ids of the wallets to restore from the backup after a reset, as a JSON array. Set from the reset until the user restores them or skips
 */
const RESTORE_KEY = 'nt1:db:restore'

export interface Backup {
  /**
   * Every wallet except demo wallets, with its export file
   */
  wallets: { id: string; name: string; file: TextFile }[]
  /**
   * Wallets no account holds, which only the backup can bring back
   */
  unsynced: string[]
}

/**
 * Read the wallets of a database that failed to migrate, demo wallets aside
 *
 * The database is on the schema of the last release, so we only read the columns it holds
 */
async function readWallets(connection: LocalPg) {
  const old = drizzle({ client: connection as unknown as PGlite, schema })
  const { rows } = await connection.query<{
    table_name: string
    column_name: string
  }>(
    `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'wallet'`,
  )
  const columns = new Set(
    rows.map((row) => `${row.table_name}.${row.column_name}`),
  )
  const stored = (column: PgColumn) =>
    columns.has(`${getTableName(column.table)}.${column.name}`)
  // a new database whose first migration failed has no tables
  if (!stored(schema.wallets.id)) {
    return { old, stored, wallets: [] }
  }

  const storedColumns = Object.fromEntries(
    Object.entries(getTableColumns(schema.wallets)).filter(([, column]) =>
      stored(column),
    ),
  )
  const wallets = (await old
    .select(storedColumns)
    .from(schema.wallets)
    .where(not(schema.wallets.deleted))) as unknown as schema.Wallet[]
  const demos = stored(schema.demoWallets.walletId)
    ? await old
        .select({ id: schema.demoWallets.walletId })
        .from(schema.demoWallets)
    : []
  const demoIds = new Set(demos.map((demo) => demo.id))
  return {
    old,
    stored,
    wallets: wallets.filter((wallet) => !demoIds.has(wallet.id)),
  }
}

/**
 * Returns true if a database that failed to migrate holds a wallet to back up. Demo wallets don't count
 */
export async function needsBackup(connection: LocalPg): Promise<boolean> {
  const { wallets } = await readWallets(connection)
  return wallets.length > 0
}

/**
 * Export every wallet of a database that failed to migrate, demo wallets aside
 */
export async function backUp(connection: LocalPg): Promise<Backup> {
  const { old, stored, wallets } = await readWallets(connection)
  const granted = stored(schema.walletGrants.walletId)
    ? await old
        .select({ id: schema.walletGrants.walletId })
        .from(schema.walletGrants)
    : []
  const grantedIds = new Set(granted.map((grant) => grant.id))

  const store = createLocalStore(old)
  const backedUp: Backup['wallets'] = []
  const unsynced: string[] = []
  for (const wallet of wallets) {
    const contents = await store.walletContents(wallet.id, old, stored)
    backedUp.push({
      id: wallet.id,
      name: wallet.name,
      file: walletExportFile(wallet, selectWholeWallet(contents)),
    })
    if (!grantedIds.has(wallet.id)) {
      unsynced.push(wallet.id)
    }
  }
  return { wallets: backedUp, unsynced }
}

/**
 * Delete the local database and reload the page, which creates a new one. The next load offers to restore `unsynced` from the backup
 *
 * @param connection The connection the backup read
 * @throws Error if another tab keeps the database open
 */
export async function resetDatabase(connection: LocalPg, unsynced: string[]) {
  // closing terminates the worker, so this tab no longer holds the database
  // `closeDatabase` would also show the app again, and the restore would run in this page rather than the next
  await connection.close()
  await new Promise<void>((resolve, reject) => {
    const deleting = indexedDB.deleteDatabase(idbName(DB_NAME))
    deleting.onsuccess = () => resolve()
    deleting.onerror = () => reject(deleting.error)
    deleting.onblocked = () =>
      reject(new Error('Another tab keeps the local database open'))
  })
  // the home page would show the deleted wallets until the new database answers
  forgetHomeSnapshot()
  localStorage.setItem(RESTORE_KEY, JSON.stringify(unsynced))
  location.reload()
}

/**
 * Ids of the wallets to restore, read when the page loaded. Null if the database wasn't reset
 */
// read once: the page that resets the database shows the app again as it unloads, and must not take the restore meant for the next page
// Node has no localStorage, at build time and in tests
const toRestore: string[] | null = JSON.parse(
  globalThis.localStorage?.getItem(RESTORE_KEY) ?? 'null',
)

/**
 * Get the ids of the wallets to restore after a reset. Null if the database wasn't reset
 */
export function walletsToRestore(): string[] | null {
  return toRestore
}

/**
 * Stop offering to restore wallets
 */
export function forgetRestore() {
  localStorage.removeItem(RESTORE_KEY)
}

/**
 * Create a wallet from each backup file of a wallet in `walletIds`. Other files are skipped, since their wallet downloads again from the account
 *
 * @returns How many wallets we restored
 */
export async function restoreWallets(
  files: File[],
  walletIds: string[],
): Promise<number> {
  let restored = 0
  for (const file of files) {
    const text = await file.text()
    const json = JSON.parse(text)
    const detection = oneNaitoWalletFormat.detect({ text, json, sqlite: null })
    if (!detection || !walletIds.includes(json.data?.wallet?.id)) {
      continue
    }
    await db.transaction((tx) =>
      importWallet(tx, detection, {
        name: detection.wallet.name ?? file.name,
        currency: detection.wallet.currency!,
        decimals: detection.wallet.decimals ?? 2,
      }),
    )
    restored += 1
  }
  return restored
}
