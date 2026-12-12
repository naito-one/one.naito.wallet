import { eq, getTableColumns, getTableName } from 'drizzle-orm'
import type { PgColumn, PgSelect, PgTable } from 'drizzle-orm/pg-core'
import {
  accounts,
  budgetAmounts,
  budgetLabels,
  budgets,
  categories,
  debts,
  importTemplates,
  seenTips,
  knownUsers,
  labels,
  planned,
  plannedEntries,
  plannedLabels,
  plannedShares,
  records,
  recordLabels,
  wallets,
  walletGrants,
} from '../db/schema'

// untyped because it is shared across tables. the real types are in app/db/schema.ts
export type Row = Record<string, unknown>

/**
 * Whether a domain is a user, keyed by their user id, or a wallet, keyed by its id. One stream carries every table of a domain
 */
export type DomainType = 'user' | 'wallet'

interface ClientSyncTableInput {
  /**
   * Name of the server registration in backend/sync/tables/, sent in the handshake
   */
  name: string
  table: PgTable
  /**
   * Whether the stream's domain is the user's id or a wallet's id
   */
  domainType: DomainType
  /**
   * Domain column of the server registration. Reached through `joinDomain` if it isn't on `table`
   */
  domain: PgColumn
  /**
   * Wallet column of a row. Reached through `joinDomain` if it isn't on `table`. Null for a table outside wallets
   */
  wallet: PgColumn | null
  joinDomain?: (query: PgSelect) => PgSelect
  /**
   * Keys the server stores in plaintext, besides `id` and the sync columns. The other keys are sealed into `payload`
   *
   * Null if the server stores the row as is. Only grants do, because their signature protects them
   */
  plaintext: string[] | null
}

export interface ClientSyncTable extends ClientSyncTableInput {
  joinDomain: (query: PgSelect) => PgSelect
  sqlName: string
  id: PgColumn
  /**
   * JS key of `wallet` if it is a column of `table`. Null if it is reached through a join
   */
  walletKey: string | null
  /**
   * Every column's JS property key
   */
  keys: string[]
  /**
   * Keys a received row must carry to be stored
   */
  requiredKeys: string[]
  dateKeys: Set<string>
  binaryKeys: Set<string>
}

function define(input: ClientSyncTableInput): ClientSyncTable {
  const columns = Object.entries(getTableColumns(input.table))
  return {
    ...input,
    joinDomain: input.joinDomain ?? ((query) => query),
    sqlName: getTableName(input.table),
    id: getTableColumns(input.table).id!,
    walletKey:
      columns.find(([, column]) => column === input.wallet)?.[0] ?? null,
    keys: columns.map(([key]) => key),
    // a missing id or opTime would silently take the local default
    requiredKeys: columns
      .filter(
        ([key, column]) =>
          column.notNull &&
          (!column.hasDefault || key === 'id' || key === 'opTime'),
      )
      .map(([key]) => key),
    dateKeys: new Set(
      columns
        .filter(([, column]) => column.dataType === 'date')
        .map(([key]) => key),
    ),
    binaryKeys: new Set(
      columns
        .filter(([, column]) => column.getSQLType() === 'bytea')
        .map(([key]) => key),
    ),
  }
}

const throughAccount = (accountId: PgColumn) => (query: PgSelect) =>
  query.innerJoin(accounts, eq(accounts.id, accountId))

/**
 * Client registrations, one per server registration in backend/sync/tables/
 *
 * The domains and joins match the server's, so a row is uploaded on the stream the server delivers it on. We upload the tables in this order, so a parent always comes before its children. The server sends a wallet's tables in the same order, and the grants before the wallets
 */
export const syncTables = {
  known_users: define({
    name: 'known_users',
    table: knownUsers,
    domainType: 'user',
    domain: knownUsers.ownerId,
    wallet: null,
    plaintext: ['ownerId'],
  }),
  import_templates: define({
    name: 'import_templates',
    table: importTemplates,
    domainType: 'user',
    domain: importTemplates.ownerId,
    wallet: null,
    plaintext: ['ownerId'],
  }),
  seen_tips: define({
    name: 'seen_tips',
    table: seenTips,
    domainType: 'user',
    domain: seenTips.ownerId,
    wallet: null,
    plaintext: ['ownerId'],
  }),
  wallets: define({
    name: 'wallets',
    table: wallets,
    domainType: 'user',
    domain: walletGrants.userId,
    wallet: wallets.id,
    joinDomain: (query) =>
      query.innerJoin(walletGrants, eq(walletGrants.walletId, wallets.id)),
    plaintext: [],
  }),
  wallet_grants_held: define({
    name: 'wallet_grants_held',
    table: walletGrants,
    domainType: 'user',
    domain: walletGrants.userId,
    wallet: walletGrants.walletId,
    plaintext: null,
  }),
  wallet_grants_issued: define({
    name: 'wallet_grants_issued',
    table: walletGrants,
    domainType: 'user',
    domain: walletGrants.grantedBy,
    wallet: walletGrants.walletId,
    plaintext: null,
  }),
  accounts: define({
    name: 'accounts',
    table: accounts,
    domainType: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    plaintext: ['walletId'],
  }),
  categories: define({
    name: 'categories',
    table: categories,
    domainType: 'wallet',
    domain: categories.walletId,
    wallet: categories.walletId,
    plaintext: ['walletId', 'categoryId'],
  }),
  labels: define({
    name: 'labels',
    table: labels,
    domainType: 'wallet',
    domain: labels.walletId,
    wallet: labels.walletId,
    plaintext: ['walletId'],
  }),
  debts: define({
    name: 'debts',
    table: debts,
    domainType: 'wallet',
    domain: debts.walletId,
    wallet: debts.walletId,
    plaintext: ['walletId'],
  }),
  planned: define({
    name: 'planned',
    table: planned,
    domainType: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: throughAccount(planned.accountId),
    plaintext: ['accountId', 'toAccountId', 'categoryId', 'debtId'],
  }),
  planned_entries: define({
    name: 'planned_entries',
    table: plannedEntries,
    domainType: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: (query) =>
      throughAccount(planned.accountId)(
        query.innerJoin(planned, eq(planned.id, plannedEntries.plannedId)),
      ),
    plaintext: ['plannedId'],
  }),
  planned_labels: define({
    name: 'planned_labels',
    table: plannedLabels,
    domainType: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: (query) =>
      throughAccount(planned.accountId)(
        query.innerJoin(planned, eq(planned.id, plannedLabels.plannedId)),
      ),
    plaintext: ['plannedId', 'labelId'],
  }),
  planned_shares: define({
    name: 'planned_shares',
    table: plannedShares,
    domainType: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: (query) =>
      throughAccount(planned.accountId)(
        query.innerJoin(planned, eq(planned.id, plannedShares.plannedId)),
      ),
    plaintext: ['plannedId', 'debtId'],
  }),
  records: define({
    name: 'records',
    table: records,
    domainType: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: throughAccount(records.accountId),
    plaintext: ['accountId', 'categoryId', 'debtId', 'transferId', 'plannedId'],
  }),
  record_labels: define({
    name: 'record_labels',
    table: recordLabels,
    domainType: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: (query) =>
      throughAccount(records.accountId)(
        query.innerJoin(records, eq(records.id, recordLabels.recordId)),
      ),
    plaintext: ['recordId', 'labelId'],
  }),
  budgets: define({
    name: 'budgets',
    table: budgets,
    domainType: 'wallet',
    domain: budgets.walletId,
    wallet: budgets.walletId,
    plaintext: ['walletId', 'categoryId'],
  }),
  budget_labels: define({
    name: 'budget_labels',
    table: budgetLabels,
    domainType: 'wallet',
    domain: budgets.walletId,
    wallet: budgets.walletId,
    joinDomain: (query) =>
      query.innerJoin(budgets, eq(budgets.id, budgetLabels.budgetId)),
    plaintext: ['budgetId', 'labelId'],
  }),
  budget_amounts: define({
    name: 'budget_amounts',
    table: budgetAmounts,
    domainType: 'wallet',
    domain: budgets.walletId,
    wallet: budgets.walletId,
    joinDomain: (query) =>
      query.innerJoin(budgets, eq(budgets.id, budgetAmounts.budgetId)),
    plaintext: ['budgetId'],
  }),
} as const

export type SyncTableName = keyof typeof syncTables

export const syncTableList: ClientSyncTable[] = Object.values(syncTables)

/**
 * The tables a stream of `domainType` carries, in registry order
 */
export function tablesOf(domainType: DomainType): ClientSyncTable[] {
  return syncTableList.filter((table) => table.domainType === domainType)
}

/**
 * Tables of a wallet's domain
 */
export const WALLET_TABLES = (
  Object.keys(syncTables) as SyncTableName[]
).filter((name) => syncTables[name].domainType === 'wallet')

/**
 * Get the rows of one table from the result of `walletContents`
 */
export function contentRows(
  contents: Map<ClientSyncTable, Row[]>,
  name: SyncTableName,
): Row[] {
  return contents.get(syncTables[name]) ?? []
}
