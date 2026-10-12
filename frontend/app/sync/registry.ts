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

// untyped because it is shared across tables of different shapes, real typing lives in app/db/schema.ts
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
   * Planned, which names the debt its records are booked on, so it cannot reach the server before the debts do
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
   * The server registration it syncs with (backend/sync/tables/), given in the handshake
   */
  name: string
  table: PgTable
  /**
   * Uploads go level by level within a wallet, each acknowledged before the next starts, so the server's foreign keys never see a child before its parent
   */
  level: SyncLevel
  /**
   * Whether the stream is opened with the user's own id or with a wallet's
   */
  scope: 'user' | 'wallet'
  /**
   * The server registration's domain column, reached through `joinDomain` when it isn't on `table`
   */
  domain: PgColumn
  /**
   * The wallet a row belongs to, reached through `joinDomain` when it isn't on `table`. Null for a table outside any wallet
   */
  wallet: PgColumn | null
  joinDomain?: (query: PgSelect) => PgSelect
  /**
   * Keys the server holds in plaintext beside `id` and the sync columns, every other one is sealed into `payload`. Null for a table the server stores exactly as the client does, which only the grants are, since their signature covers them instead
   */
  plaintext: string[] | null
}

export interface ClientSyncTable extends ClientSyncTableInput {
  joinDomain: (query: PgSelect) => PgSelect
  sqlName: string
  id: PgColumn
  /**
   * The JS key of `wallet` when it is a column of `table` itself, null when it is reached through a join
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
 * One entry per server registration in backend/sync/tables/, with the same domain and joins, so a local row is uploaded on exactly the stream the server would deliver it on
 *
 * Levels are the dependency order of docs/architecture.md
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
 * Every table inside a wallet, which is what holding the whole of one needs. A wallet kept available offline holds all of their streams open, and forking one settles them first
 */
export const WALLET_TABLES = (
  Object.keys(syncTables) as SyncTableName[]
).filter((name) => syncTables[name].scope === 'wallet')

/**
 * The rows `walletContents` read of one table, which is none for a wallet holding none
 */
export function contentRows(
  contents: Map<ClientSyncTable, Row[]>,
  name: SyncTableName,
): Row[] {
  return contents.get(syncTables[name]) ?? []
}

/**
 * Always open while a user is logged in, since together they decide which domain keys are held: the grants, and the known users vouching for whoever issued them
 */
export const KEY_TABLES = [
  'wallet_grants_held',
  'known_users',
] as const satisfies SyncTableName[]

/**
 * What rotating a wallet or changing the password rewrites: every grant and known-users entry
 */
export const REKEYED_TABLES = [
  ...KEY_TABLES,
  'wallet_grants_issued',
] as const satisfies SyncTableName[]
