import {
  and,
  eq,
  getTableColumns,
  isNull,
  ne,
  not,
  notInArray,
} from 'drizzle-orm'
import { DateTime } from 'luxon'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import {
  contentRows,
  syncTables,
  tablesOf,
  type ClientSyncTable,
  type Row,
} from '~/sync/registry'
import { clearSynced, createLocalStore, type LocalTx } from '~/sync/store'
import {
  DEFAULT_CATEGORY_PATHS,
  defaultCategoryId,
  insertDefaultCategories,
  type CategoryTemplateName,
} from './categories'
import { budgetAmountId } from './budgets'
import { futureToPlanned } from './import/future'
import { shareDecimals } from './import/rows'
import { oneNaitoWalletFormat } from './import/one.naito.wallet'
import { RANDOM_IDS, type IdSource, type ImportDetection } from './import/types'
import { plannedZone } from './planned'
import { toRate } from './rates'
import { occurrenceId, occurrencesThrough } from './recurrence'
import { claimWallet, session } from './session'
import { newIdKey } from './uuid'
import { forgetDomainKey, ownKeySource } from './keyring'

/**
 * Id and `idKey` of a wallet, drawn before its rows are built
 */
type NewWallet = Pick<schema.Wallet, 'id' | 'idKey'>

function newWallet(): NewWallet {
  return { id: crypto.randomUUID(), idKey: newIdKey() }
}

/**
 * Form values of a wallet
 */
export interface WalletInput {
  name: string
  /**
   * Main currency: the currency of the wallet's totals, and default currency of its accounts
   */
  currency: string
  /**
   * See `wallets.rate`. 1 for a new wallet
   */
  rate?: string
  /**
   * See `wallets.decimals`
   */
  decimals: number
}

/**
 * Claim each of `walletIds` with a new domain key and a grant to ourselves, and store it as the key source (docs/security-whitepaper.md, Section 8.1)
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
 * Store a wallet, and claim it if a session is open (docs/security-whitepaper.md, Section 8.1)
 *
 * Without a session, the wallet stays on this device until `claimLocalData` claims it. A demo wallet is never claimed
 */
async function insertWallet(
  tx: LocalTx,
  wallet: NewWallet,
  input: WalletInput,
  demo?: DemoKind,
) {
  if (demo) {
    // before the wallet's rows, so the `queue_upload` trigger queues none of them
    await tx
      .insert(schema.demoWallets)
      .values({ walletId: wallet.id, kind: demo })
  }
  await tx.insert(schema.wallets).values({
    ...wallet,
    name: input.name,
    currency: input.currency,
    rate: input.rate,
    decimals: input.decimals,
    created: new Date(),
  })
  if (session.value && !demo) {
    await claim(tx, [wallet.id])
  }
}

/**
 * Store the rows of a wallet as given, in registry order, so parents come first
 */
export async function writeContents(
  tx: LocalTx,
  contents: Map<ClientSyncTable, Row[]>,
) {
  for (const table of tablesOf('wallet').filter((t) => contents.has(t))) {
    const rows = contents.get(table)!
    if (rows.length > 0) {
      await tx.insert(table.table).values(rows)
    }
  }
}

/**
 * Store a wallet with its initial rows, the categories of a template, or both
 *
 * @param options.contents Rows with their final ids and `walletId`
 * @param options.template Template whose categories to add
 */
export async function writeWallet(
  tx: LocalTx,
  wallet: NewWallet,
  input: WalletInput,
  options: {
    contents?: Map<ClientSyncTable, Row[]>
    template?: CategoryTemplateName
    demo?: DemoKind
  },
) {
  await insertWallet(tx, wallet, input, options.demo)
  if (options.template) {
    await insertDefaultCategories(tx, wallet, options.template)
  }
  if (options.contents) {
    await writeContents(tx, options.contents)
  }
}

/**
 * Create a wallet with the categories of `template`
 *
 * @returns The new wallet's id
 */
export async function createWallet(
  input: WalletInput,
  template: CategoryTemplateName,
) {
  const wallet = newWallet()
  await db.transaction((tx) => writeWallet(tx, wallet, input, { template }))
  return wallet.id
}

/**
 * Kind of a demo wallet, see `demoWallets`
 */
export type DemoKind = schema.DemoWallet['kind']

/**
 * Create a demo wallet of `kind`, whose made-up history ends today. It stays on this device
 *
 * @returns The new wallet's id
 */
export async function createDemoWallet(
  kind: DemoKind,
  name: string,
): Promise<string> {
  // the generator is only downloaded by those who open a demo
  const { demoWallet } = await import('./demo')
  const detection = oneNaitoWalletFormat.detect({
    text: '',
    json: demoWallet(kind, DateTime.now()),
    sqlite: null,
  })!
  return db.transaction((tx) =>
    importWallet(
      tx,
      detection,
      { name, currency: detection.wallet.currency!, decimals: 2 },
      kind,
    ),
  )
}

/**
 * Update the name, main currency and decimals of a wallet, inside the caller's transaction
 *
 * A new main currency only changes the wallet's own rate, so the device needs none of its accounts. Accounts of the main currency it holds are brought to the wallet's rate, worth exactly one unit of it, and to its decimals
 *
 * @param rate Value of one unit of the new main currency in the old one. Ignored if the main currency stays
 */
export async function updateWallet(
  tx: LocalTx,
  walletId: string,
  input: WalletInput,
  rate: number,
) {
  const [wallet] = await tx
    .select({ currency: schema.wallets.currency, rate: schema.wallets.rate })
    .from(schema.wallets)
    .where(eq(schema.wallets.id, walletId))
  if (!wallet) {
    throw new Error(`No wallet ${walletId} to update`)
  }
  const moved = wallet.currency !== input.currency
  const newRate = moved ? toRate(rate * Number(wallet.rate)) : wallet.rate
  await tx
    .update(schema.wallets)
    .set({
      name: input.name,
      currency: input.currency,
      rate: newRate,
      decimals: input.decimals,
    })
    .where(eq(schema.wallets.id, walletId))
  await tx
    .update(schema.accounts)
    .set({ decimals: input.decimals, ...(moved ? { rate: newRate } : {}) })
    .where(
      and(
        eq(schema.accounts.walletId, walletId),
        eq(schema.accounts.currency, input.currency),
        not(schema.accounts.deleted),
        // skip accounts already holding these values, because a synced write wins over a concurrent edit of that account
        moved ? undefined : ne(schema.accounts.decimals, input.decimals),
      ),
    )
}

/**
 * Create a wallet from an imported file, inside the caller's transaction
 *
 * @returns The new wallet's id
 */
export async function importWallet(
  tx: LocalTx,
  detection: ImportDetection,
  input: WalletInput,
  demo?: DemoKind,
) {
  const wallet = newWallet()
  const contents = detection.build(wallet, input.currency)
  futureToPlanned(contents, new Date(), RANDOM_IDS)
  shareDecimals(contents, input)
  // an account in the main currency holds the wallet's rate. Without such an account, we keep the file's wallet rate, if it has one
  const rate =
    contentRows(contents, 'accounts').find(
      (account) => account.currency === input.currency,
    )?.rate ??
    detection.wallet.rate ??
    undefined
  await writeWallet(
    tx,
    wallet,
    { ...input, rate: rate as string | undefined },
    { contents, demo },
  )
  return wallet.id
}

/**
 * Get every row of `walletId` stored on this device, without deleted rows. Used by exports and forks
 */
export async function walletContents(walletId: string) {
  return createLocalStore(db).walletContents(walletId)
}

/**
 * Get the ids of the wallets created on this device without an account, demo wallets aside
 */
export async function unclaimedWallets(): Promise<string[]> {
  const rows = await db
    .select({ id: schema.wallets.id })
    .from(schema.wallets)
    .leftJoin(
      schema.walletGrants,
      eq(schema.walletGrants.walletId, schema.wallets.id),
    )
    .leftJoin(
      schema.demoWallets,
      eq(schema.demoWallets.walletId, schema.wallets.id),
    )
    .where(
      and(isNull(schema.walletGrants.id), isNull(schema.demoWallets.walletId)),
    )
  return rows.map((wallet) => wallet.id)
}

/**
 * Give `userId` every wallet, import template and seen tip stored on this device without an account, when a session opens, so they sync
 */
export async function claimLocalData(userId: string) {
  const unclaimed = await unclaimedWallets()
  await db.transaction(async (tx) => {
    await claim(tx, unclaimed)
    await tx
      .update(schema.importTemplates)
      .set({ ownerId: userId })
      .where(isNull(schema.importTemplates.ownerId))
    await tx
      .update(schema.seenTips)
      .set({ ownerId: userId })
      .where(isNull(schema.seenTips.ownerId))
  })
}

/**
 * Delete a wallet created for an import the user then cancelled, unless it holds something by now, such as a record another device added
 *
 * @param grant The current user's own grant on the wallet. Undefined for a wallet created without an account
 * @returns True if we deleted the wallet
 */
export async function deleteWalletIfEmpty(
  walletId: string,
  grant?: schema.WalletGrant,
): Promise<boolean> {
  const [wallet] = await db
    .select()
    .from(schema.wallets)
    .where(eq(schema.wallets.id, walletId))
  if (!wallet) {
    return false
  }
  // records and planned payments need an account
  const owned = [schema.accounts, schema.labels, schema.debts] as const
  const found = await Promise.all(
    owned.map((table) =>
      db
        .select({ id: table.id })
        .from(table)
        .where(eq(table.walletId, walletId))
        .limit(1),
    ),
  )
  const defaults = DEFAULT_CATEGORY_PATHS.map((path) =>
    defaultCategoryId(wallet.idKey, path),
  )
  const added = await db
    .select({ id: schema.categories.id })
    .from(schema.categories)
    .where(
      and(
        eq(schema.categories.walletId, walletId),
        notInArray(schema.categories.id, defaults),
      ),
    )
    .limit(1)
  if ([...found, added].some((rows) => rows.length > 0)) {
    return false
  }
  await deleteWallet(walletId, grant)
  return true
}

/**
 * Leave a wallet, and remove its rows from this device except orphan data
 *
 * When the owner leaves, we delete the wallet and every grant on it for everyone (docs/security-whitepaper.md, Section 8.2). Anyone else only drops their own grant
 *
 * A row whose parent hasn't arrived can't be traced to the wallet, so it stays on this device. The stream of the wallet sends parents first, so that only happens when its initial sync was cut short
 *
 * @param grant The current user's own grant on the wallet. Undefined for a wallet created without an account
 */
export async function deleteWallet(
  walletId: string,
  grant?: schema.WalletGrant,
) {
  // a deleted grant goes to the second branch, when the user discards a revoked wallet
  if (grant && grant.grantedBy === grant.userId && !grant.deleted) {
    const { userId } = grant
    // soft delete, so it syncs to every holder. we keep the key until the wallet row is uploaded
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
    // hard delete locally, so the wallet syncs again if we get access again
    // an unclaimed wallet only exists on this device
    await db.transaction(async (tx) => {
      if (grant && !grant.deleted) {
        await tx
          .update(schema.walletGrants)
          .set({ deleted: true })
          .where(eq(schema.walletGrants.id, grant.id))
      }
      await tx.delete(schema.wallets).where(eq(schema.wallets.id, walletId))
      await tx
        .delete(schema.demoWallets)
        .where(eq(schema.demoWallets.walletId, walletId))
    })
    forgetDomainKey(walletId)
  }
  await createLocalStore(db).forgetWalletContents(walletId)
}

/**
 * Returns true if this device received rows of `walletId` it couldn't open, so the stored wallet is incomplete
 */
export async function walletHasUnopenedRows(walletId: string) {
  return createLocalStore(db).hasUnopenedRows(walletId)
}

/**
 * Copy a wallet into a new one with new ids and a new domain key, shared with no one. Deleted rows are left out
 *
 * @returns The new wallet's id
 */
export async function forkWallet(walletId: string, name: string) {
  const [wallet] = await db
    .select({
      currency: schema.wallets.currency,
      rate: schema.wallets.rate,
      decimals: schema.wallets.decimals,
      idKey: schema.wallets.idKey,
    })
    .from(schema.wallets)
    .where(eq(schema.wallets.id, walletId))
  if (!wallet) {
    throw new Error(`No wallet ${walletId} to fork`)
  }
  const contents = await walletContents(walletId)
  const fork = newWallet()
  await db.transaction((tx) =>
    writeWallet(
      tx,
      fork,
      {
        name,
        currency: wallet.currency,
        rate: wallet.rate,
        decimals: wallet.decimals,
      },
      {
        contents: remapWallet(
          contents,
          { id: walletId, idKey: wallet.idKey },
          fork,
        ),
      },
    ),
  )
  return fork.id
}

/**
 * Replace every wallet, import template and seen tip on this device with a copy under new ids, without an account, and delete everything else the account synced. Called once the account is deleted, with the sync engine stopped
 *
 * The copies get new ids because the server may still hold the old ones, such as for a wallet someone else shared. They upload like anything created without an account, once the user signs up again
 */
export async function detachFromAccount() {
  await db.transaction(async (tx) => {
    // a wallet never opened has no row, so there is nothing of it to keep. A demo wallet goes with the account
    const stored = await tx
      .select(getTableColumns(schema.wallets))
      .from(schema.wallets)
      .leftJoin(
        schema.demoWallets,
        eq(schema.demoWallets.walletId, schema.wallets.id),
      )
      .where(
        and(not(schema.wallets.deleted), isNull(schema.demoWallets.walletId)),
      )
    const store = createLocalStore(db)
    const copies = []
    for (const wallet of stored) {
      const copy = { ...wallet, ...newWallet() }
      const contents = await store.walletContents(wallet.id, tx)
      copies.push({ copy, contents: remapWallet(contents, wallet, copy) })
    }
    const templates = await tx
      .select()
      .from(schema.importTemplates)
      .where(not(schema.importTemplates.deleted))
    const tips = await tx
      .select()
      .from(schema.seenTips)
      .where(not(schema.seenTips.deleted))
    await clearSynced(tx)
    for (const { copy, contents } of copies) {
      await tx.insert(schema.wallets).values(copy)
      await writeContents(tx, contents)
    }
    if (templates.length > 0) {
      await tx.insert(schema.importTemplates).values(
        templates.map((template) => ({
          ...template,
          id: crypto.randomUUID(),
          ownerId: null,
        })),
      )
    }
    if (tips.length > 0) {
      await tx.insert(schema.seenTips).values(
        tips.map((tip) => ({
          ...tip,
          id: crypto.randomUUID(),
          ownerId: null,
        })),
      )
    }
  })
}

/**
 * Copy the rows of a wallet for `target`, with updated references. Writes nothing
 *
 * A row whose required reference is missing is left out, and the rows requiring it too
 *
 * In another wallet, every row gets a new id. A planned payment or a budget also gets a new `idKey`, and its occurrences or amounts get ids derived from that key. In the wallet the rows come from, every row keeps its id and key. So merging a wallet's own export finds the rows the wallet still holds
 *
 * @param source Wallet the rows come from. Without its `idKey`, its default categories get random ids like any other row, and the app no longer recognises them
 */
export function remapWallet(
  contents: Map<ClientSyncTable, Row[]>,
  source: { id: string; idKey: Uint8Array | null },
  target: Pick<schema.Wallet, 'id' | 'idKey'>,
  ids: IdSource = RANDOM_IDS,
): Map<ClientSyncTable, Row[]> {
  // the id each default category has in the target, by its id in the source
  const defaults = new Map(
    source.idKey
      ? DEFAULT_CATEGORY_PATHS.map((path) => [
          defaultCategoryId(source.idKey!, path),
          defaultCategoryId(target.idKey, path),
        ])
      : [],
  )
  const own = source.id === target.id
  // new id by old id
  const idMatcher = new Map<string, string>([[source.id, target.id]])
  for (const rows of contents.values()) {
    for (const row of rows) {
      const id = row.id as string
      idMatcher.set(id, own ? id : (defaults.get(id) ?? ids.id(id)))
    }
  }
  // new idKey by old planned payment or budget id
  const idKeys = new Map(
    [
      ...contentRows(contents, 'planned'),
      ...contentRows(contents, 'budgets'),
    ].map((row) => [
      row.id as string,
      own ? (row.idKey as Uint8Array) : ids.idKey(row.id as string),
    ]),
  )
  deriveOccurrenceIds(contents, idMatcher, idKeys)
  deriveAmountIds(contents, idMatcher, idKeys)

  const copies = new Map<ClientSyncTable, Row[]>()
  // parents first, so a row whose parent was left out is left out too
  for (const table of tablesOf('wallet').filter((t) => contents.has(t))) {
    const kept: Row[] = []
    for (const row of contents.get(table)!) {
      const copy = copyWithIds(table, row, idMatcher)
      if (copy) {
        if (idKeys.has(row.id as string)) {
          copy.idKey = idKeys.get(row.id as string)
        }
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
 * Set in `idMatcher` the new id of every occurrence, derived from the copy of its planned payment
 *
 * @param idKeys `idKey` of each planned payment's copy, by the original's id
 *
 * A validated record may have any date, so we walk the schedule to find the date each record id derives from
 */
function deriveOccurrenceIds(
  contents: Map<ClientSyncTable, Row[]>,
  idMatcher: Map<string, string>,
  idKeys: Map<string, Uint8Array>,
) {
  const entries = contentRows(contents, 'planned_entries')
  const records = contentRows(contents, 'records')
  for (const row of contentRows(contents, 'planned')) {
    const oldId = row.id as string
    const oldKey = row.idKey as Uint8Array
    const newKey = idKeys.get(oldId)!
    const zone = plannedZone(row as unknown as schema.Planned)

    for (const entry of entries) {
      if (entry.plannedId !== oldId) {
        continue
      }
      const date = entry.plannedDate as Date
      if (entry.id === occurrenceId(oldKey, date, 'entry')) {
        idMatcher.set(entry.id as string, occurrenceId(newKey, date, 'entry'))
      }
    }

    const pending = new Set(
      records
        .filter((record) => record.plannedId === oldId)
        .map((record) => record.id as string),
    )
    const claim = (date: Date) => {
      // both records of a validated transfer derive from the same date
      for (const domain of ['records', 'records:in'] as const) {
        const derived = occurrenceId(oldKey, date, domain)
        if (pending.delete(derived)) {
          idMatcher.set(derived, occurrenceId(newKey, date, domain))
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
      // a one-time payment has a single occurrence
      claim(row.startDate as Date)
    }
  }
}

/**
 * Set in `idMatcher` the new id of every budget amount, derived from the copy of its budget
 *
 * @param idKeys `idKey` of each budget's copy, by the original's id
 */
function deriveAmountIds(
  contents: Map<ClientSyncTable, Row[]>,
  idMatcher: Map<string, string>,
  idKeys: Map<string, Uint8Array>,
) {
  const budgets = new Map(
    contentRows(contents, 'budgets').map((row) => [row.id as string, row]),
  )
  for (const amount of contentRows(contents, 'budget_amounts')) {
    const budget = budgets.get(amount.budgetId as string)
    const from = amount.from as Date
    if (
      budget &&
      amount.id === budgetAmountId(budget.idKey as Uint8Array, from)
    ) {
      idMatcher.set(
        amount.id as string,
        budgetAmountId(idKeys.get(budget.id as string)!, from),
      )
    }
  }
}

/**
 * Copy `row` with its new id and references. Undefined if a required reference has no copy
 *
 * A reference that is not set stays null. Every reference a budget sets is required, because a budget without its category would count every record
 */
function copyWithIds(
  table: ClientSyncTable,
  row: Row,
  idMatcher: Map<string, string>,
): Row | undefined {
  // set by the triggers
  const { opTime: _, ...copy } = row
  copy.id = idMatcher.get(row.id as string)
  for (const [key, column] of Object.entries(getTableColumns(table.table))) {
    // every other uuid column references a row of the wallet
    if (key === 'id' || column.getSQLType() !== 'uuid') {
      continue
    }
    if (row[key] == null) {
      copy[key] = null
      continue
    }
    const target = idMatcher.get(row[key] as string)
    if (!target && (column.notNull || table === syncTables.budgets)) {
      return undefined
    }
    copy[key] = target ?? null
  }
  return copy
}
