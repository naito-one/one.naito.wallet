import { sql } from 'drizzle-orm'
import * as p from 'drizzle-orm/pg-core'

// plaintext form of every synced table. the server holds wallet data and known users with every column that isn't an identifier, a foreign key or sync metadata sealed into one payload, see backend/db/schema.ts
// `users` is never stored on the client, so user ids here are plain uuids with no foreign key

const defaultUuid = sql`uuidv4()`

// 4 decimal places covers every real currency's minor unit with margin, and avoids float rounding entirely
const money = () => p.numeric({ precision: 19, scale: 4 })

// raw binary key/signature material, as PGlite returns bytea
const bytea = p.customType<{ data: Uint8Array }>({
  dataType() {
    return 'bytea'
  },
})

// required by the sync engine's last-write-wins conflict resolution
const syncColumns = {
  opTime: p.timestamp('op_time', { withTimezone: true }).notNull(),
  deleted: p.boolean().notNull().default(false),
}

/**
 * Stored exactly as the server holds it (backend/db/schema.ts), so the grant can be verified and its domain key unwrapped when needed. The domain key itself is never stored unwrapped
 */
export const walletAccess = p.pgTable(
  'wallet_access',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    // the grantee
    userId: p.uuid('user_id').notNull(),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallet.id, { onDelete: 'cascade' }),
    // whoever signed `signature`
    grantedBy: p.uuid('granted_by').notNull(),
    encapsulatedKey: bytea('encapsulated_key').notNull(),
    wrappedDomainKey: bytea('wrapped_domain_key').notNull(),
    // "read" or "write"
    accessLevel: p.text('access_level').notNull(),
    grantedAt: p.timestamp('granted_at', { withTimezone: true }).notNull(),
    method: p.text().notNull(),
    signature: bytea('signature').notNull(),
    ...syncColumns,
  },
  (table) => [p.unique().on(table.userId, table.walletId)],
)

/**
 * One verified peer in the owner's known-users list (docs/security-whitepaper.md, Section 7.3). The server seals everything but `id` and `ownerId`, under a key derived from the owner's master key rather than a domain key
 */
export const knownUser = p.pgTable('known_user', {
  id: p.uuid().primaryKey().default(defaultUuid),
  ownerId: p.uuid('owner_id').notNull(),
  // the verified peer
  userId: p.uuid('user_id').notNull(),
  // fingerprint of the peer's signing key
  fingerprint: bytea('fingerprint').notNull(),
  // the owner's label for the peer, suggested by the greeting link
  nickname: p.text().notNull(),
  // surfaced wherever the entry is used, so a verification against an old key is visible (Section 7.4)
  verifiedAt: p.timestamp('verified_at', { withTimezone: true }).notNull(),
  ...syncColumns,
})

export const wallet = p.pgTable('wallet', {
  id: p.uuid().primaryKey().default(defaultUuid),
  name: p.text().notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

/**
 * No `balance` column: the balance at any date is computed live from `record`, never stored
 *
 * Setting a starting balance and correcting drift are both an adjustment `record` under the wallet's protected "adjustments" category
 */
export const account = p.pgTable('account', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid('wallet_id')
    .notNull()
    .references(() => wallet.id, { onDelete: 'cascade' }),
  name: p.text().notNull(),
  color: p.text().notNull(),
  // restricted to CHF/EUR/GBP/USD at the application layer, not by a constraint
  currency: p.text().notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// hierarchical via the self-referencing `categoryId`
export const category = p.pgTable(
  'category',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallet.id, { onDelete: 'cascade' }),
    categoryId: p.uuid('category_id'),
    name: p.text().notNull(),
    color: p.text().notNull(),
    icon: p.text().notNull(),
    /**
     * Stable identifier for the default, non-deletable categories every wallet gets, such as "transfers" and "adjustments". Null for user categories
     */
    key: p.text(),
    ...syncColumns,
  },
  (table) => [
    p
      .foreignKey({
        columns: [table.categoryId],
        foreignColumns: [table.id],
      })
      .onDelete('cascade'),
    p.unique().on(table.walletId, table.key),
  ],
)

export const label = p.pgTable('label', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid('wallet_id')
    .notNull()
    .references(() => wallet.id, { onDelete: 'cascade' }),
  name: p.text().notNull(),
  color: p.text().notNull(),
  ...syncColumns,
})

/**
 * No `balance` column, for the same reason as `account`: it is `SUM(record.value) WHERE debt_id = X`, computed live
 *
 * `closed` stays stored because it can be set independently of the balance, such as when writing off a remainder
 */
export const debt = p.pgTable('debt', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid('wallet_id')
    .notNull()
    .references(() => wallet.id, { onDelete: 'cascade' }),
  payee: p.text().notNull(),
  description: p.text(),
  closed: p.boolean().notNull().default(false),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

export const planned = p.pgTable('planned', {
  id: p.uuid().primaryKey().default(defaultUuid),
  accountId: p
    .uuid('account_id')
    .notNull()
    .references(() => account.id, { onDelete: 'cascade' }),
  categoryId: p
    .uuid('category_id')
    .notNull()
    .references(() => category.id, { onDelete: 'cascade' }),
  name: p.text().notNull(),
  value: money().notNull(),
  payee: p.text(),
  description: p.text(),
  startDate: p.timestamp('start_date', { withTimezone: true }).notNull(),
  // null means a one-time payment
  recurrenceRule: p.text('recurrence_rule'),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// labels attached to a planned payment, many-to-many
export const plannedLabel = p.pgTable(
  'planned_label',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    plannedId: p
      .uuid('planned_id')
      .notNull()
      .references(() => planned.id, { onDelete: 'cascade' }),
    labelId: p
      .uuid('label_id')
      .notNull()
      .references(() => label.id, { onDelete: 'cascade' }),
    ...syncColumns,
  },
  (table) => [p.unique().on(table.plannedId, table.labelId)],
)

export const plannedEntry = p.pgTable('planned_entry', {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p
    .uuid('planned_id')
    .notNull()
    .references(() => planned.id, { onDelete: 'cascade' }),
  approved: p.boolean().notNull().default(false),
  dismissed: p.boolean().notNull().default(false),
  plannedDate: p.timestamp('planned_date', { withTimezone: true }).notNull(),
  ...syncColumns,
})

// a transfer is two linked records, so `transferId` self-references
export const record = p.pgTable(
  'record',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    accountId: p
      .uuid('account_id')
      .notNull()
      .references(() => account.id, { onDelete: 'cascade' }),
    categoryId: p
      .uuid('category_id')
      .notNull()
      .references(() => category.id, { onDelete: 'cascade' }),
    debtId: p
      .uuid('debt_id')
      .references(() => debt.id, { onDelete: 'set null' }),
    transferId: p.uuid('transfer_id'),
    plannedId: p
      .uuid('planned_id')
      .references(() => planned.id, { onDelete: 'set null' }),
    value: money().notNull(),
    payee: p.text(),
    description: p.text(),
    datetime: p.timestamp({ withTimezone: true }).notNull(),
    created: p.timestamp({ withTimezone: true }).notNull(),
    ...syncColumns,
  },
  (table) => [
    // deleting one side of a transfer deletes its pair
    p
      .foreignKey({
        columns: [table.transferId],
        foreignColumns: [table.id],
      })
      .onDelete('cascade'),
    // backs the live balance query: SUM(value) WHERE account_id = X AND datetime <= asOf AND NOT deleted
    p
      .index('record_account_datetime_idx')
      .on(table.accountId, table.datetime)
      .where(sql`NOT ${table.deleted}`),
  ],
)

// labels attached to a record, many-to-many
export const recordLabel = p.pgTable(
  'record_label',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    recordId: p
      .uuid('record_id')
      .notNull()
      .references(() => record.id, { onDelete: 'cascade' }),
    labelId: p
      .uuid('label_id')
      .notNull()
      .references(() => label.id, { onDelete: 'cascade' }),
    ...syncColumns,
  },
  (table) => [p.unique().on(table.recordId, table.labelId)],
)

export type WalletAccess = typeof walletAccess.$inferSelect
export type KnownUser = typeof knownUser.$inferSelect
export type Wallet = typeof wallet.$inferSelect
export type Account = typeof account.$inferSelect
export type Category = typeof category.$inferSelect
export type Label = typeof label.$inferSelect
export type Debt = typeof debt.$inferSelect
export type Planned = typeof planned.$inferSelect
export type PlannedLabel = typeof plannedLabel.$inferSelect
export type PlannedEntry = typeof plannedEntry.$inferSelect
export type Record = typeof record.$inferSelect
export type RecordLabel = typeof recordLabel.$inferSelect
