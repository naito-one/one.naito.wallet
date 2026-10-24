import { eq, getTableColumns, getTableName } from 'drizzle-orm'
import type { PgColumn, PgSelect, PgTable } from 'drizzle-orm/pg-core'
import {
  accounts,
  categories,
  debts,
  knownUsers,
  labels,
  planned,
  plannedEntries,
  plannedLabels,
  records,
  recordLabels,
  wallets,
  walletGrants,
} from '../db/schema'

// untyped because it is shared across tables. the real types are in app/db/schema.ts
export type Row = Record<string, unknown>

export enum SyncLevel {
  /**
   * Wallets and known users
   */
  FIRST,
  /**
   * Wallet grants held
   */
  SECOND,
  /**
   * Wallet grants issued, accounts, categories, labels
   */
  THIRD,
  /**
   * Debts
   */
  FOURTH,
  /**
   * Planned, which references debts
   */
  FIFTH,
  /**
   * Planned entries, planned labels
   */
  SIXTH,
  /**
   * Records
   */
  SEVENTH,
  /**
   * Record labels
   */
  EIGHTH,
}

interface ClientSyncTableInput {
  /**
   * Name of the server registration in backend/sync/tables/, sent in the handshake
   */
  name: string
  table: PgTable
  /**
   * Upload order within a wallet. Each level is acknowledged before the next starts, so the server never receives a child before its parent
   */
  level: SyncLevel
  /**
   * Whether the stream's domain is the user's id or a wallet's id
   */
  scope: 'user' | 'wallet'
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
 * The domains and joins match the server's, so a row is uploaded on the stream the server delivers it on
 */
export const syncTables = {
  known_users: define({
    name: 'known_users',
    table: knownUsers,
    level: SyncLevel.FIRST,
    scope: 'user',
    domain: knownUsers.ownerId,
    wallet: null,
    plaintext: ['ownerId'],
  }),
  wallets: define({
    name: 'wallets',
    table: wallets,
    level: SyncLevel.FIRST,
    scope: 'user',
    domain: walletGrants.userId,
    wallet: wallets.id,
    joinDomain: (query) =>
      query.innerJoin(walletGrants, eq(walletGrants.walletId, wallets.id)),
    plaintext: [],
  }),
  wallet_grants_held: define({
    name: 'wallet_grants_held',
    table: walletGrants,
    level: SyncLevel.SECOND,
    scope: 'user',
    domain: walletGrants.userId,
    wallet: walletGrants.walletId,
    plaintext: null,
  }),
  wallet_grants_issued: define({
    name: 'wallet_grants_issued',
    table: walletGrants,
    level: SyncLevel.THIRD,
    scope: 'user',
    domain: walletGrants.grantedBy,
    wallet: walletGrants.walletId,
    plaintext: null,
  }),
  accounts: define({
    name: 'accounts',
    table: accounts,
    level: SyncLevel.THIRD,
    scope: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    plaintext: ['walletId'],
  }),
  categories: define({
    name: 'categories',
    table: categories,
    level: SyncLevel.THIRD,
    scope: 'wallet',
    domain: categories.walletId,
    wallet: categories.walletId,
    plaintext: ['walletId', 'categoryId'],
  }),
  labels: define({
    name: 'labels',
    table: labels,
    level: SyncLevel.THIRD,
    scope: 'wallet',
    domain: labels.walletId,
    wallet: labels.walletId,
    plaintext: ['walletId'],
  }),
  debts: define({
    name: 'debts',
    table: debts,
    level: SyncLevel.FOURTH,
    scope: 'wallet',
    domain: debts.walletId,
    wallet: debts.walletId,
    plaintext: ['walletId'],
  }),
  planned: define({
    name: 'planned',
    table: planned,
    level: SyncLevel.FIFTH,
    scope: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: throughAccount(planned.accountId),
    plaintext: ['accountId', 'toAccountId', 'categoryId', 'debtId'],
  }),
  planned_entries: define({
    name: 'planned_entries',
    table: plannedEntries,
    level: SyncLevel.SIXTH,
    scope: 'wallet',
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
    level: SyncLevel.SIXTH,
    scope: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: (query) =>
      throughAccount(planned.accountId)(
        query.innerJoin(planned, eq(planned.id, plannedLabels.plannedId)),
      ),
    plaintext: ['plannedId', 'labelId'],
  }),
  records: define({
    name: 'records',
    table: records,
    level: SyncLevel.SEVENTH,
    scope: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: throughAccount(records.accountId),
    plaintext: ['accountId', 'categoryId', 'debtId', 'transferId', 'plannedId'],
  }),
  record_labels: define({
    name: 'record_labels',
    table: recordLabels,
    level: SyncLevel.EIGHTH,
    scope: 'wallet',
    domain: accounts.walletId,
    wallet: accounts.walletId,
    joinDomain: (query) =>
      throughAccount(records.accountId)(
        query.innerJoin(records, eq(records.id, recordLabels.recordId)),
      ),
    plaintext: ['recordId', 'labelId'],
  }),
} as const

export type SyncTableName = keyof typeof syncTables

export const syncTableList: ClientSyncTable[] = Object.values(syncTables)

/**
 * Tables of the wallet scope
 */
export const WALLET_TABLES = (
  Object.keys(syncTables) as SyncTableName[]
).filter((name) => syncTables[name].scope === 'wallet')

/**
 * Wallet tables that `joinDomain` uses to find the wallet of a child row
 *
 * A row whose parent hasn't arrived yet can't be traced to its wallet
 */
export const PARENT_TABLES = [
  'accounts',
  'planned',
  'records',
] as const satisfies SyncTableName[]

/**
 * Get the rows of one table from the result of `walletContents`
 */
export function contentRows(
  contents: Map<ClientSyncTable, Row[]>,
  name: SyncTableName,
): Row[] {
  return contents.get(syncTables[name]) ?? []
}

/**
 * Tables deciding which domain keys we hold. Always open while a user is logged in
 */
export const KEY_TABLES = [
  'wallet_grants_held',
  'known_users',
] as const satisfies SyncTableName[]

/**
 * Tables rewritten by a key rotation or a password change
 */
export const REKEYED_TABLES = [
  ...KEY_TABLES,
  'wallet_grants_issued',
] as const satisfies SyncTableName[]
