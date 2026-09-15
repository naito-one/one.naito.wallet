import { eq, getTableColumns, getTableName } from 'drizzle-orm'
import type { PgColumn, PgSelect, PgTable } from 'drizzle-orm/pg-core'
import {
  account,
  category,
  debt,
  knownUser,
  label,
  planned,
  plannedEntry,
  plannedLabel,
  record,
  recordLabel,
  wallet,
  walletAccess,
} from '../db/schema'

// untyped because it is shared across tables of different shapes, real typing lives in app/db/schema.ts
export type Row = Record<string, unknown>

export enum SyncLevel {
  /**
   * Wallets and known users
   */
  FIRST,
  /**
   * Wallet access held
   */
  SECOND,
  /**
   * Wallet access issued, accounts, categories, labels
   */
  THIRD,
  /**
   * Debts, planned
   */
  FOURTH,
  /**
   * Planned entries, planned lebels
   */
  FITH,
  /**
   * Records
   */
  SIXTH,
  /**
   * Record labels
   */
  SEVENTH,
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
   * Keys the server holds in plaintext beside `id` and the sync columns, every other one is sealed into `payload`. Null for a table the server stores exactly as the client does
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
  query.innerJoin(account, eq(account.id, accountId))

/**
 * One entry per server registration in backend/sync/tables/, with the same domain and joins, so a local row is uploaded on exactly the stream the server would deliver it on
 *
 * Levels are the dependency order of docs/architecture.md
 */
export const syncTables = {
  known_user: define({
    name: 'known_user',
    table: knownUser,
    level: SyncLevel.FIRST,
    scope: 'user',
    domain: knownUser.ownerId,
    wallet: null,
    plaintext: ['ownerId'],
  }),
  wallet: define({
    name: 'wallet',
    table: wallet,
    level: SyncLevel.FIRST,
    scope: 'user',
    domain: walletAccess.userId,
    wallet: wallet.id,
    joinDomain: (query) =>
      query.innerJoin(walletAccess, eq(walletAccess.walletId, wallet.id)),
    plaintext: [],
  }),
  wallet_access_held: define({
    name: 'wallet_access_held',
    table: walletAccess,
    level: SyncLevel.SECOND,
    scope: 'user',
    domain: walletAccess.userId,
    wallet: walletAccess.walletId,
    plaintext: null,
  }),
  wallet_access_issued: define({
    name: 'wallet_access_issued',
    table: walletAccess,
    level: SyncLevel.THIRD,
    scope: 'user',
    domain: walletAccess.grantedBy,
    wallet: walletAccess.walletId,
    plaintext: null,
  }),
  account: define({
    name: 'account',
    table: account,
    level: SyncLevel.THIRD,
    scope: 'wallet',
    domain: account.walletId,
    wallet: account.walletId,
    plaintext: ['walletId'],
  }),
  category: define({
    name: 'category',
    table: category,
    level: SyncLevel.THIRD,
    scope: 'wallet',
    domain: category.walletId,
    wallet: category.walletId,
    plaintext: ['walletId', 'categoryId'],
  }),
  label: define({
    name: 'label',
    table: label,
    level: SyncLevel.THIRD,
    scope: 'wallet',
    domain: label.walletId,
    wallet: label.walletId,
    plaintext: ['walletId'],
  }),
  debt: define({
    name: 'debt',
    table: debt,
    level: SyncLevel.FOURTH,
    scope: 'wallet',
    domain: debt.walletId,
    wallet: debt.walletId,
    plaintext: ['walletId'],
  }),
  planned: define({
    name: 'planned',
    table: planned,
    level: SyncLevel.FOURTH,
    scope: 'wallet',
    domain: account.walletId,
    wallet: account.walletId,
    joinDomain: throughAccount(planned.accountId),
    plaintext: ['accountId', 'categoryId'],
  }),
  planned_entry: define({
    name: 'planned_entry',
    table: plannedEntry,
    level: SyncLevel.FITH,
    scope: 'wallet',
    domain: account.walletId,
    wallet: account.walletId,
    joinDomain: (query) =>
      throughAccount(planned.accountId)(
        query.innerJoin(planned, eq(planned.id, plannedEntry.plannedId)),
      ),
    plaintext: ['plannedId'],
  }),
  planned_label: define({
    name: 'planned_label',
    table: plannedLabel,
    level: SyncLevel.FITH,
    scope: 'wallet',
    domain: account.walletId,
    wallet: account.walletId,
    joinDomain: (query) =>
      throughAccount(planned.accountId)(
        query.innerJoin(planned, eq(planned.id, plannedLabel.plannedId)),
      ),
    plaintext: null,
  }),
  record: define({
    name: 'record',
    table: record,
    level: SyncLevel.SIXTH,
    scope: 'wallet',
    domain: account.walletId,
    wallet: account.walletId,
    joinDomain: throughAccount(record.accountId),
    plaintext: ['accountId', 'categoryId', 'debtId', 'transferId', 'plannedId'],
  }),
  record_label: define({
    name: 'record_label',
    table: recordLabel,
    level: SyncLevel.SEVENTH,
    scope: 'wallet',
    domain: account.walletId,
    wallet: account.walletId,
    joinDomain: (query) =>
      throughAccount(record.accountId)(
        query.innerJoin(record, eq(record.id, recordLabel.recordId)),
      ),
    plaintext: null,
  }),
} as const

export type SyncTableName = keyof typeof syncTables

export const syncTableList: ClientSyncTable[] = Object.values(syncTables)

/**
 * Always open while a user is logged in, since together they decide which domain keys are held: the grants, and the known users vouching for whoever issued them
 */
export const KEY_TABLES: SyncTableName[] = ['wallet_access_held', 'known_user']

/**
 * What rotating a wallet or changing the password rewrites: every grant and known-users entry
 */
export const REKEYED_TABLES: SyncTableName[] = [
  ...KEY_TABLES,
  'wallet_access_issued',
]
