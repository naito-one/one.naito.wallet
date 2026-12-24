import { sql } from 'drizzle-orm'
import * as p from 'drizzle-orm/pg-core'
import type { TemplateMapping } from '../lib/import/templates'

// plaintext form of every synced table. the server seals most columns into a payload, see backend/db/schema.ts
// `users` is never stored on the client, so user ids here are plain uuids
// no constraint beyond primary keys, because a row can arrive before its parent or without it

/**
 * Postgres schema holding every table of the app, so a program sharing its database, such as through the SDK, keeps its own tables apart
 */
export const walletSchema = p.pgSchema('wallet')

const defaultUuid = sql`uuidv4()`

// 18 decimals cover the smallest unit of Ether, without float rounding. a currency's `decimals` only change how amounts are shown
const money = (name = '') => p.numeric(name, { precision: 38, scale: 18 })

// raw binary key/signature material, as PGlite returns bytea
const bytea = p.customType<{ data: Uint8Array }>({
  dataType() {
    return 'bytea'
  },
})

// for last-write-wins. the triggers stamp `opTime`, the default only makes it optional on insert
const syncColumns = {
  opTime: p.timestamp('op_time', { withTimezone: true }).notNull().defaultNow(),
  deleted: p.boolean().notNull().default(false),
}

// what a grant says and who signed it (docs/security-whitepaper.md, Section 8.1)
const grantColumns = {
  // the grantee
  userId: p.uuid('user_id').notNull(),
  walletId: p.uuid('wallet_id').notNull(),
  // whoever signed `signature`
  grantedBy: p.uuid('granted_by').notNull(),
  cipher: bytea('cipher').notNull(),
  encDomainKey: bytea('enc_domain_key').notNull(),
  // "read" or "write"
  accessLevel: p.text('access_level').notNull(),
  // updated on every reissue
  grantedAt: p.timestamp('granted_at', { withTimezone: true }).notNull(),
  // `KGenE_KDF_SymEnc`, see app/lib/crypto/grant.ts
  cipherSuite: p.text('cipher_suite').notNull(),
  signature: bytea('signature').notNull(),
}

/**
 * Stored like on the server, so we can verify the grant and unwrap its domain key. The unwrapped domain key is never stored
 */
export const walletGrants = walletSchema.table('wallet_grants', {
  id: p.uuid().primaryKey().default(defaultUuid),
  ...grantColumns,
  ...syncColumns,
})

/**
 * Grant each wallet's domain key came from, to refuse replayed grants (docs/security-whitepaper.md, Section 8.1). Never synced. Only cleared by logging out
 *
 * A copy, because a replayed row with a newer `opTime` can overwrite the grant in `wallet_grants`
 */
export const keySources = walletSchema.table('key_sources', {
  ...grantColumns,
  walletId: p.uuid('wallet_id').primaryKey(),
  // the id of the grant in `wallet_grants`
  grantId: p.uuid('grant_id').notNull(),
  /**
   * True if the grant was dropped. The key is forgotten, the record kept
   */
  dropped: p.boolean().notNull().default(false),
})

/**
 * Verified peer of the owner (docs/security-whitepaper.md, Section 7.3). Sealed under a key derived from the owner's master key
 */
export const knownUsers = walletSchema.table('known_users', {
  id: p.uuid().primaryKey().default(defaultUuid),
  ownerId: p.uuid('owner_id').notNull(),
  // the verified peer
  userId: p.uuid('user_id').notNull(),
  // the peer's verified `PK_S`, compared with the server's on every re-verification (docs/security-whitepaper.md, Section 7.4)
  signingPublicKey: bytea('signing_public_key').notNull(),
  // the peer's verified account `PBKDF_KDF_KGenE_KGenS`, so we detect a server changing suites
  accountSuite: p.text('account_suite').notNull(),
  // the owner's label for the peer, suggested by the greeting link
  nickname: p.text().notNull(),
  // shown wherever the entry is used, so an old verification is visible (docs/security-whitepaper.md, Section 7.4)
  verifiedAt: p.timestamp('verified_at', { withTimezone: true }).notNull(),
  /**
   * Incremented for each new key verified for the peer. The highest version is the current entry
   */
  version: p.integer().notNull().default(1),
  ...syncColumns,
})

/**
 * How the user read one bank's export, applied again to the next file with the same header (docs/development/architecture.md). Belongs to the user across their wallets, and is never shared
 */
export const importTemplates = walletSchema.table('import_templates', {
  id: p.uuid().primaryKey().default(defaultUuid),
  // null on a device without an account, until `claimLocalData` gives it to the account that logs in
  ownerId: p.uuid('owner_id'),
  // see `sheetSignature`
  signature: p.text().notNull(),
  mapping: p.jsonb().$type<TemplateMapping>().notNull(),
  // of several templates with the same signature, the one used last applies
  usedAt: p.timestamp('used_at', { withTimezone: true }).notNull(),
  ...syncColumns,
})

/**
 * Tips the user closed, so no device shows them again. Belongs to the user across their wallets, and is never shared
 */
export const seenTips = walletSchema.table('seen_tips', {
  id: p.uuid().primaryKey().default(defaultUuid),
  // null on a device without an account, until `claimLocalData` gives it to the account that logs in
  ownerId: p.uuid('owner_id'),
  // a `TipId`, or `all` while the user has turned tips off
  tip: p.text().notNull(),
  ...syncColumns,
})

export const wallets = walletSchema.table('wallets', {
  id: p.uuid().primaryKey().default(defaultUuid),
  name: p.text().notNull(),
  /**
   * Main currency: the currency of the wallet's totals, and default currency of new accounts. Any text, see `parseCurrency`
   */
  currency: p.text().notNull(),
  /**
   * Value of one unit of `currency`, in the unit every `accounts.rate` of the wallet is expressed in
   *
   * Changing the main currency only changes this row, so it needs none of the wallet's accounts on the device
   */
  // the default covers rows sealed before the column existed
  rate: p.numeric().notNull().default('1'),
  /**
   * Decimals shown for amounts in `currency`, totals included. The accounts in `currency` hold the same, see `shareCurrency`
   */
  // the default covers rows sealed before the column existed
  decimals: p.integer().notNull().default(2),
  /**
   * Key the ids of the default categories derive from, see `defaultCategoryId`
   */
  idKey: bytea('id_key').notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

/**
 * The balance isn't stored but computed from `records`
 *
 * Opening balances and corrections are records in the `adjustments` category
 */
export const accounts = walletSchema.table('accounts', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  name: p.text().notNull(),
  color: p.text().notNull(),
  /**
   * Any text, see `parseCurrency`
   */
  currency: p.text().notNull(),
  /**
   * Value of one unit of `currency`, in the same unit as `wallets.rate`. An amount converts to the main currency as `value * rate / wallets.rate`
   *
   * Every account of a currency holds the same rate, see `shareCurrency`
   */
  // the default covers rows sealed before the column existed
  rate: p.numeric().notNull().default('1'),
  /**
   * Decimals shown for amounts of the account. Amounts are stored with every decimal they have
   *
   * Every account of a currency holds the same decimals, see `shareCurrency`
   */
  // the default covers rows sealed before the column existed
  decimals: p.integer().notNull().default(2),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// hierarchical through `categoryId`. a category with an unknown parent is a root
export const categories = walletSchema.table('categories', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  categoryId: p.uuid('category_id'),
  name: p.text().notNull(),
  color: p.text().notNull(),
  icon: p.text().notNull(),
  /**
   * Key of a default category, such as `transfers`. Null for user categories
   */
  // unique per wallet but not enforced, because a constraint could refuse a synced row
  key: p.text(),
  ...syncColumns,
})

export const labels = walletSchema.table('labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  name: p.text().notNull(),
  color: p.text().notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

/**
 * The balance isn't stored but computed from `records`
 *
 * `closed` is stored, because a debt can be closed with a remainder
 */
export const debts = walletSchema.table('debts', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  payee: p.text().notNull(),
  description: p.text(),
  closed: p.boolean().notNull().default(false),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// occurrences are computed from `startDate` and `recurrenceRule`, never stored
// a validated occurrence is a record with the id from `occurrenceId`
export const planned = walletSchema.table('planned', {
  id: p.uuid().primaryKey().default(defaultUuid),
  accountId: p.uuid('account_id').notNull(),
  /**
   * Receiving account of a transfer. Null if the money leaves the wallet
   *
   * `value` goes on `accountId`, and its opposite on `toAccountId`
   */
  toAccountId: p.uuid('to_account_id'),
  categoryId: p.uuid('category_id').notNull(),
  /**
   * Debt of every record of the planned payment. A planned payment on a debt has no shares
   */
  debtId: p.uuid('debt_id'),
  /**
   * My part of each occurrence. The shares in `planned_shares` come on top, see `records.shareOf`
   */
  value: money().notNull(),
  payee: p.text(),
  /**
   * Also the name of the planned payment
   */
  description: p.text(),
  startDate: p.timestamp('start_date', { withTimezone: true }).notNull(),
  // null means a one-time payment
  recurrenceRule: p.text('recurrence_rule'),
  /**
   * IANA time zone of `recurrenceRule`. Null means UTC
   */
  // stored, so every device computes the same occurrences and occurrence ids
  timezone: p.text(),
  /**
   * Whether due occurrences become records without the user validating them
   */
  autoValidate: p.boolean('auto_validate').notNull().default(false),
  /**
   * Key the ids of the occurrences derive from, see `occurrenceId`
   */
  idKey: bytea('id_key').notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// labels attached to a planned payment, many-to-many
// sealed with an empty payload, which binds its references (docs/security-whitepaper.md, Section 6.3)
export const plannedLabels = walletSchema.table('planned_labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p.uuid('planned_id').notNull(),
  labelId: p.uuid('label_id').notNull(),
  ...syncColumns,
})

/**
 * Debt share of each occurrence of a planned payment. Validating an occurrence writes it as a record with `shareOf`
 *
 * One share per debt and planned payment
 */
export const plannedShares = walletSchema.table('planned_shares', {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p.uuid('planned_id').notNull(),
  debtId: p.uuid('debt_id').notNull(),
  /**
   * Negative when the person owes me, positive when I owe them
   */
  value: money().notNull(),
  ...syncColumns,
})

/**
 * Dismissed occurrence of a planned payment
 *
 * Restoring the occurrence soft deletes the row
 */
export const plannedEntries = walletSchema.table('planned_entries', {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p.uuid('planned_id').notNull(),
  plannedDate: p.timestamp('planned_date', { withTimezone: true }).notNull(),
  ...syncColumns,
})

// a transfer is a record in the `transfers` category, see `isTransfer`
// a transfer between two accounts is two records referencing each other in `transferId`
export const records = walletSchema.table(
  'records',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    accountId: p.uuid('account_id').notNull(),
    categoryId: p.uuid('category_id').notNull(),
    debtId: p.uuid('debt_id'),
    transferId: p.uuid('transfer_id'),
    /**
     * Record this one is a debt share of. A share is on a debt and has the same account and date as its record
     *
     * A share with the same sign as its record came out of it, so the record holds only my part. A share with the opposite sign is money the person paid or received for me, on top of the record
     */
    shareOf: p.uuid('share_of'),
    plannedId: p.uuid('planned_id'),
    /**
     * Record on the other side of a transfer to another wallet. Each side is a transfer outside its own wallet. The two records are a pair while each one points at the other, see `recordPeer`
     *
     * Sealed on the server, so the server can't link the two wallets with it
     */
    peerId: p.uuid('peer_id'),
    /**
     * Wallet of `peerId`. Lets a device that doesn't hold the other side show that the money went to another wallet
     */
    peerWalletId: p.uuid('peer_wallet_id'),
    value: money().notNull(),
    payee: p.text(),
    description: p.text(),
    datetime: p.timestamp({ withTimezone: true }).notNull(),
    created: p.timestamp({ withTimezone: true }).notNull(),
    ...syncColumns,
  },
  (table) => [
    // backs the live balance query: SUM(value) WHERE account_id = X AND datetime <= asOf AND NOT deleted
    p
      .index('records_account_datetime_idx')
      .on(table.accountId, table.datetime)
      .where(sql`NOT ${table.deleted}`),
  ],
)

// labels attached to a record, many-to-many
// sealed with an empty payload, which binds its references (docs/security-whitepaper.md, Section 6.3)
export const recordLabels = walletSchema.table('record_labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  recordId: p.uuid('record_id').notNull(),
  labelId: p.uuid('label_id').notNull(),
  ...syncColumns,
})

/**
 * Expected total of the records it matches over each period, see app/lib/budgets.ts
 *
 * Each occurrence of `recurrenceRule` from `startDate` starts a period, and the next occurrence ends it
 */
export const budgets = walletSchema.table('budgets', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  /**
   * Matches records in this category and the ones under it. Null matches every category
   */
  categoryId: p.uuid('category_id'),
  /**
   * Null shows the category's name, or the labels'
   */
  name: p.text(),
  /**
   * Whether the budget counts income instead of expenses. A budget only matches records of its sign
   */
  income: p.boolean().notNull().default(false),
  /**
   * Amount prefilled on a record created from the budget, positive like `budget_amounts.value`. Null for none
   */
  recordValue: money('record_value'),
  startDate: p.timestamp('start_date', { withTimezone: true }).notNull(),
  /**
   * Null means a single period, from `startDate` to `endDate`
   */
  recurrenceRule: p.text('recurrence_rule'),
  /**
   * Whether what a period leaves or overspends carries into the next ones, until the next amount starts. Ignored without `recurrenceRule`
   */
  rollover: p.boolean().notNull().default(false),
  /**
   * IANA time zone of `recurrenceRule`. Null means UTC
   */
  timezone: p.text(),
  /**
   * End of the last period, excluded. Null if the budget never ends
   */
  endDate: p.timestamp('end_date', { withTimezone: true }),
  /**
   * Key the ids of the amounts derive from, see `budgetAmountId`
   */
  idKey: bytea('id_key').notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// labels a budget matches, any one of them. many-to-many
// sealed with an empty payload, which binds its references (docs/security-whitepaper.md, Section 6.3)
export const budgetLabels = walletSchema.table('budget_labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  budgetId: p.uuid('budget_id').notNull(),
  labelId: p.uuid('label_id').notNull(),
  ...syncColumns,
})

/**
 * Expected total of a budget's periods from `from` on, until the next amount
 *
 * The id derives from the budget's `idKey` and `from`, so two devices setting the amount of the same period write the same row
 */
export const budgetAmounts = walletSchema.table('budget_amounts', {
  id: p.uuid().primaryKey().default(defaultUuid),
  budgetId: p.uuid('budget_id').notNull(),
  from: p.timestamp({ withTimezone: true }).notNull(),
  /**
   * Positive. The budget's `income` gives the sign
   */
  value: money().notNull(),
  ...syncColumns,
})

/**
 * Local rows waiting to be uploaded. Filled by the `queue_upload` trigger. Never synced
 */
export const syncOutbox = walletSchema.table(
  'sync_outbox',
  {
    tableName: p.text('table_name').notNull(),
    rowId: p.uuid('row_id').notNull(),
    // the row's opTime when queued, so an acknowledgement only clears the version it covered
    opTime: p.timestamp('op_time', { withTimezone: true }).notNull(),
  },
  (table) => [p.primaryKey({ columns: [table.tableName, table.rowId] })],
)

/**
 * Wallets of made-up data the user opened to explore the app, at most one of each kind. They stay on this device: the `queue_upload` trigger queues none of their rows, nothing claims them and the sync engine opens no stream for them. Never synced
 */
export const demoWallets = walletSchema.table('demo_wallets', {
  walletId: p.uuid('wallet_id').primaryKey(),
  kind: p.text().$type<'personal' | 'business'>().notNull().unique(),
})

/**
 * Download progress of each table of each stream, sent in the handshake's `cursors` when the stream reconnects. Never synced
 */
export const syncCursors = walletSchema.table('sync_cursors', {
  // `${registration}:${domainId}`
  stream: p.text().primaryKey(),
  // the latest server `syncedAt` received, in the server's clock
  syncedAt: p.timestamp('synced_at', { withTimezone: true }).notNull(),
  // the first download of the table finished, so its rows are whole up to `syncedAt`
  caughtUp: p.boolean('caught_up').notNull(),
})

/**
 * Received rows that couldn't be opened yet, in the server's form. Retried when the keys change. Never synced
 */
export const syncUndecoded = walletSchema.table(
  'sync_undecoded',
  {
    // the registration name, as in `syncTables`
    table: p.text().notNull(),
    rowId: p.uuid('row_id').notNull(),
    // domain of the stream that delivered it, needed to open it
    domain: p.uuid().notNull(),
    // the version kept, so only a newer one replaces it
    opTime: p.timestamp('op_time', { withTimezone: true }).notNull(),
    wire: p.jsonb().$type<{ [key: string]: unknown }>().notNull(),
  },
  (table) => [p.primaryKey({ columns: [table.table, table.rowId] })],
)

/**
 * Domain key rotation this device started and hasn't completed (docs/security-whitepaper.md, Section 8.3). Never synced
 */
export const keyRotations = walletSchema.table('key_rotations', {
  walletId: p.uuid('wallet_id').primaryKey(),
  // DOM_KEY_W', in plaintext like the wallet's rows it seals
  domainKey: bytea('domain_key').notNull(),
  // see `RotationStage` in app/sync/rotation.ts
  stage: p.text().notNull(),
  /**
   * Grants the owner keeps, besides their own. The new key is rewrapped for exactly these
   */
  keep: p.jsonb().$type<KeptGrant[]>().notNull(),
  /**
   * True if the rotation takes over a rotation another device started and never completed. This device's copy of the wallet replaces whatever the server holds
   */
  fromLocalCopy: p.boolean('from_local_copy').notNull().default(false),
  /**
   * Lease of the rotation lock this rotation took on the server. Null until it took it. If the lock is free again later, another session took the rotation over and completed it
   */
  leaseId: p.uuid('lease_id'),
  // `PK_S` of the account running the rotation. a session with other keys doesn't run it
  signingPublicKey: bytea('signing_public_key').notNull(),
  startedAt: p
    .timestamp('started_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Rotation flag the server reports for a wallet, from the `rotation_lease` column of `wallets`. Never synced
 *
 * Not in `wallets`, because its triggers would interfere. The server can forge it, so it only decides what the interface offers and when we try the wallet's stream again (docs/security-whitepaper.md, Section 8.3)
 */
export const walletRotations = walletSchema.table('wallet_rotations', {
  walletId: p.uuid('wallet_id').primaryKey(),
  /**
   * Lease of the rotation lock. A new one means another session took the lock. Null once the server reports no rotation
   */
  leaseId: p.uuid('lease_id'),
  /**
   * When the server stored the wallet row reporting `leaseId`. We ignore a report older than it, because a lookup can answer after the stream pushed a newer one
   */
  syncedAt: p.timestamp('synced_at', { withTimezone: true }).notNull(),
})

export type WalletGrant = typeof walletGrants.$inferSelect
export type KeySource = typeof keySources.$inferSelect
/**
 * Grant the owner keeps through a rotation
 */
export type KeptGrant = Pick<WalletGrant, 'id' | 'userId' | 'accessLevel'>
export type KnownUser = typeof knownUsers.$inferSelect
export type ImportTemplate = typeof importTemplates.$inferSelect
export type SeenTip = typeof seenTips.$inferSelect
export type KeyRotation = typeof keyRotations.$inferSelect
export type SyncCursor = typeof syncCursors.$inferSelect
export type SyncUndecoded = typeof syncUndecoded.$inferSelect
export type Wallet = typeof wallets.$inferSelect
export type WalletRotation = typeof walletRotations.$inferSelect
export type DemoWallet = typeof demoWallets.$inferSelect
export type Account = typeof accounts.$inferSelect
export type Category = typeof categories.$inferSelect
export type Label = typeof labels.$inferSelect
export type Debt = typeof debts.$inferSelect
export type Planned = typeof planned.$inferSelect
export type PlannedLabel = typeof plannedLabels.$inferSelect
export type PlannedShare = typeof plannedShares.$inferSelect
export type PlannedEntry = typeof plannedEntries.$inferSelect
export type Record = typeof records.$inferSelect
export type RecordLabel = typeof recordLabels.$inferSelect
export type Budget = typeof budgets.$inferSelect
export type BudgetLabel = typeof budgetLabels.$inferSelect
export type BudgetAmount = typeof budgetAmounts.$inferSelect
