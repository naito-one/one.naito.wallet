import { sql } from 'drizzle-orm'
import * as p from 'drizzle-orm/pg-core'

// plaintext form of every synced table. the server holds wallet data and known users with every column that isn't an identifier, a foreign key or sync metadata sealed into one payload, see backend/db/schema.ts
// `users` is never stored on the client, so user ids here are plain uuids
// no constraint beyond primary keys: streams deliver tables in any order and any subset, so a row must be storable before its parent or without it

const defaultUuid = sql`uuidv4()`

// 4 decimal places covers every real currency's minor unit with margin, and avoids float rounding entirely
const money = () => p.numeric({ precision: 19, scale: 4 })

// raw binary key/signature material, as PGlite returns bytea
const bytea = p.customType<{ data: Uint8Array }>({
  dataType() {
    return 'bytea'
  },
})

// required by the sync engine's last-write-wins conflict resolution. a local write is stamped by the `stamp_op_time` and `replace_if_newer` triggers, so the default only exists to make it optional on insert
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
  // when the grant was issued, later on every reissue
  grantedAt: p.timestamp('granted_at', { withTimezone: true }).notNull(),
  // `KGenE_KDF_SymEnc`, see app/lib/crypto/grant.ts
  cipherSuite: p.text('cipher_suite').notNull(),
  signature: bytea('signature').notNull(),
}

/**
 * Stored exactly as the server holds it (backend/db/schema.ts), so the grant can be verified and its domain key unwrapped when needed. The domain key itself is never stored unwrapped
 */
export const walletGrants = p.pgTable('wallet_grants', {
  id: p.uuid().primaryKey().default(defaultUuid),
  ...grantColumns,
  ...syncColumns,
})

/**
 * The grant each wallet's domain key came from, copied when it was accepted, so a grant the server replays or delivers for someone else's wallet can be refused (docs/security-whitepaper.md, Section 8.1). Never synced, and never cleared but by logging out: a cleared record would let the server's next replay through
 *
 * A copy rather than a reference, since last-write-wins lets a replayed row with a newer `opTime` overwrite the accepted one in `wallet_grants`
 */
export const keySources = p.pgTable('key_sources', {
  ...grantColumns,
  walletId: p.uuid('wallet_id').primaryKey(),
  // the id of the grant in `wallet_grants`
  grantId: p.uuid('grant_id').notNull(),
  /**
   * Whether the grant was dropped since, which forgets the key but keeps the record
   */
  dropped: p.boolean().notNull().default(false),
})

/**
 * One verified peer in the owner's known-users list (docs/security-whitepaper.md, Section 7.3). The server seals everything but `id` and `ownerId`, under a key derived from the owner's master key rather than a domain key
 */
export const knownUsers = p.pgTable('known_users', {
  id: p.uuid().primaryKey().default(defaultUuid),
  ownerId: p.uuid('owner_id').notNull(),
  // the verified peer
  userId: p.uuid('user_id').notNull(),
  // the peer's `PK_S` as verified, compared byte for byte with what the server publishes on every re-verification (Section 7.4)
  signingPublicKey: bytea('signing_public_key').notNull(),
  // the peer's account `PBKDF_KDF_KGenE_KGenS` as verified, so a server naming other suites for the same keys is caught too
  accountSuite: p.text('account_suite').notNull(),
  // the owner's label for the peer, suggested by the greeting link
  nickname: p.text().notNull(),
  // surfaced wherever the entry is used, so a verification against an old key is visible (Section 7.4)
  verifiedAt: p.timestamp('verified_at', { withTimezone: true }).notNull(),
  /**
   * 1 for the first entry for a peer, and one more than the entry it replaced for each new key verified. Where two entries for a peer are stored, the higher version is the current one
   */
  version: p.integer().notNull().default(1),
  ...syncColumns,
})

export const wallets = p.pgTable('wallets', {
  id: p.uuid().primaryKey().default(defaultUuid),
  name: p.text().notNull(),
  /**
   * The currency every total covering the whole wallet is read in, and the one a new account starts on
   *
   * Restricted to CHF/EUR/GBP/USD at the application layer, not by a constraint. An account may still name another one, which no total converts: a wallet holding several currencies needs a rate before its accounts can be added up at all
   */
  currency: p.text().notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

/**
 * No `balance` column: the balance at any date is computed live from `records`, never stored
 *
 * Setting a starting balance and correcting drift are both an adjustment record under the wallet's protected "adjustments" category
 */
export const accounts = p.pgTable('accounts', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  name: p.text().notNull(),
  color: p.text().notNull(),
  // restricted to CHF/EUR/GBP/USD at the application layer, not by a constraint
  currency: p.text().notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// hierarchical via `categoryId`. if the parent isn't found, we consider there is no parent
export const categories = p.pgTable('categories', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  categoryId: p.uuid('category_id'),
  name: p.text().notNull(),
  color: p.text().notNull(),
  icon: p.text().notNull(),
  /**
   * Stable identifier for the default, non-deletable categories every wallet gets, such as "transfers" and "adjustments". Null for user categories
   *
   * Unique per wallet, which nothing enforces: the server can't read it, and a constraint here could refuse a synced row
   */
  key: p.text(),
  ...syncColumns,
})

export const labels = p.pgTable('labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  name: p.text().notNull(),
  color: p.text().notNull(),
  ...syncColumns,
})

/**
 * No `balance` column, for the same reason as `accounts`: it is `SUM(record.value) WHERE debt_id = X`, computed live
 *
 * `closed` stays stored because it can be set independently of the balance, such as when writing off a remainder
 */
export const debts = p.pgTable('debts', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p.uuid('wallet_id').notNull(),
  payee: p.text().notNull(),
  description: p.text(),
  closed: p.boolean().notNull().default(false),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// a planned payment is a transfer when its category carries the `transfers` key, the way a record is. `toAccountId` names the account the money arrives on, and a planned transfer with none moves it outside the wallet (`isTransfer` in app/lib/categories.ts)
// what is due at any moment is `startDate` expanded through `recurrenceRule`, computed for display and never stored. a record exists for an occurrence only once the user validated it, under the identifier `occurrenceId` derives
export const planned = p.pgTable('planned', {
  id: p.uuid().primaryKey().default(defaultUuid),
  accountId: p.uuid('account_id').notNull(),
  /**
   * The account the money arrives on, for a planned transfer between two of the wallet's accounts
   *
   * Null on everything else, which for a planned transfer means it moves the money outside the wallet. `value` applies to `accountId` with the sign it carries, and the opposite reaches `toAccountId`
   */
  toAccountId: p.uuid('to_account_id'),
  categoryId: p.uuid('category_id').notNull(),
  /**
   * The debt every record of this planned payment is booked on, or null
   */
  debtId: p.uuid('debt_id'),
  name: p.text().notNull(),
  value: money().notNull(),
  payee: p.text(),
  description: p.text(),
  startDate: p.timestamp('start_date', { withTimezone: true }).notNull(),
  // null means a one-time payment
  recurrenceRule: p.text('recurrence_rule'),
  /**
   * The IANA zone the recurrence rule is read in, which is what "the same time every month" means when the offset changes under it
   *
   * It is stored rather than taken from the device, because expanding the rule has to give every device the same instants: that is what makes the identifier an occurrence derives the same everywhere. Null, on a row written before this column or by another implementation, is read as UTC
   */
  timezone: p.text(),
  /**
   * Whether an occurrence becomes a record on its own once its date has passed, rather than waiting for the user to validate it
   *
   * This is the only write the app makes without the user acting in the moment, so it only runs on a device that has finished its first sync (docs/decisions.md)
   */
  autoValidate: p.boolean('auto_validate').notNull().default(false),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
})

// labels attached to a planned payment, many-to-many
// sealed like every wallet table, with an empty payload that only binds its references (docs/security-whitepaper.md, Section 6.3)
export const plannedLabels = p.pgTable('planned_labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p.uuid('planned_id').notNull(),
  labelId: p.uuid('label_id').notNull(),
  ...syncColumns,
})

/**
 * One occurrence of a planned payment the user does not want
 *
 * The row's existence is the dismissal, so there is nothing to store beside which occurrence it is: an approved occurrence is a `records` row under the identifier `occurrenceId` derives, and an occurrence with neither is still waiting (docs/decisions.md). Wanting a dismissed occurrence after all soft deletes the row, and dismissing it again revives it, the way a label taken off a record does
 */
export const plannedEntries = p.pgTable('planned_entries', {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p.uuid('planned_id').notNull(),
  plannedDate: p.timestamp('planned_date', { withTimezone: true }).notNull(),
  ...syncColumns,
})

// what makes a record a transfer is its category carrying the `transfers` key, not `transferId`, which only pairs the two halves of one. a transfer to or from outside the wallet has no second half, and an import may hold only one side (`isTransfer` in app/lib/categories.ts)
// a transfer between two accounts is two records naming each other in `transferId`. a link whose target isn't stored is not a link
export const records = p.pgTable(
  'records',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    accountId: p.uuid('account_id').notNull(),
    categoryId: p.uuid('category_id').notNull(),
    debtId: p.uuid('debt_id'),
    transferId: p.uuid('transfer_id'),
    plannedId: p.uuid('planned_id'),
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
// sealed like every wallet table, with an empty payload that only binds its references (docs/security-whitepaper.md, Section 6.3)
export const recordLabels = p.pgTable('record_labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  recordId: p.uuid('record_id').notNull(),
  labelId: p.uuid('label_id').notNull(),
  ...syncColumns,
})

/**
 * Local rows waiting to be uploaded, filled by the `queue_upload` trigger on every local write to a synced table and emptied as the server acknowledges them. Never synced
 */
export const syncOutbox = p.pgTable(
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
 * How far each stream has downloaded, sent as `lastOnline` when it reconnects. Never synced
 */
export const syncCursors = p.pgTable('sync_cursors', {
  // `${registration}:${domainId}`
  stream: p.text().primaryKey(),
  // the latest server `syncedAt` received, in the server's clock
  syncedAt: p.timestamp('synced_at', { withTimezone: true }).notNull(),
})

/**
 * Rows a stream delivered that couldn't be opened yet, such as one sealed under a key whose grant hasn't arrived, kept in the server's form and opened again whenever the keys change. Never synced
 */
export const syncUndecoded = p.pgTable(
  'sync_undecoded',
  {
    // the registration name, as in `syncTables`
    table: p.text().notNull(),
    rowId: p.uuid('row_id').notNull(),
    // the domain of the stream that delivered it, which opening a row of a wallet table needs
    domain: p.uuid().notNull(),
    // the version kept, so only a newer one replaces it
    opTime: p.timestamp('op_time', { withTimezone: true }).notNull(),
    wire: p.jsonb().$type<{ [key: string]: unknown }>().notNull(),
  },
  (table) => [p.primaryKey({ columns: [table.table, table.rowId] })],
)

/**
 * A domain key rotation this device started and hasn't completed, so it resumes after a restart (docs/security-whitepaper.md, Section 8.3). Never synced
 */
export const keyRotations = p.pgTable('key_rotations', {
  walletId: p.uuid('wallet_id').primaryKey(),
  // DOM_KEY_W', in plaintext like the wallet's rows it seals
  domainKey: bytea('domain_key').notNull(),
  // see `RotationStage` in app/sync/rotation.ts
  stage: p.text().notNull(),
  /**
   * Who the owner confirmed keeps access, besides themselves. The rotation rewraps the new key for exactly these, whatever grants the server serves meanwhile (docs/security-whitepaper.md, Section 8.3)
   */
  keep: p.jsonb().$type<KeptGrant[]>().notNull(),
  // the `PK_S` of the account the rotation runs under. a password change prepares its rotations under the new keys before replacing them, and a session holding other keys leaves them alone
  signingPublicKey: bytea('signing_public_key').notNull(),
  startedAt: p
    .timestamp('started_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * A wallet the server reports a session is rotating, taken from the `rotating` column beside its sealed payload on the `wallets` stream. Never synced
 *
 * Kept apart from the `wallets` row it arrives with, since the row's own triggers would drop an update that doesn't move `op_time` and would unqueue whatever that row has waiting in the outbox. The server owns and can forge it, so it decides what the interface offers and nothing else (docs/security-whitepaper.md, Section 8.3)
 */
export const walletRotations = p.pgTable('wallet_rotations', {
  walletId: p.uuid('wallet_id').primaryKey(),
})

/**
 * A wallet this device keeps fully downloaded, so every row of it is here whether a page asked for it or not. Never synced
 *
 * The choice belongs to the device rather than the account: the user decides it again on each trusted device, an untrusted one never holds it, and logging out clears it along with the rest of the local database
 */
export const offlineWallets = p.pgTable('offline_wallets', {
  walletId: p.uuid('wallet_id').primaryKey(),
})

export type WalletGrant = typeof walletGrants.$inferSelect
export type KeySource = typeof keySources.$inferSelect
/**
 * A grant the owner confirmed keeps access through a rotation, as the owner was shown it
 */
export type KeptGrant = Pick<WalletGrant, 'id' | 'userId' | 'accessLevel'>
export type KnownUser = typeof knownUsers.$inferSelect
export type KeyRotation = typeof keyRotations.$inferSelect
export type SyncUndecoded = typeof syncUndecoded.$inferSelect
export type Wallet = typeof wallets.$inferSelect
export type WalletRotation = typeof walletRotations.$inferSelect
export type OfflineWallet = typeof offlineWallets.$inferSelect
export type Account = typeof accounts.$inferSelect
export type Category = typeof categories.$inferSelect
export type Label = typeof labels.$inferSelect
export type Debt = typeof debts.$inferSelect
export type Planned = typeof planned.$inferSelect
export type PlannedLabel = typeof plannedLabels.$inferSelect
export type PlannedEntry = typeof plannedEntries.$inferSelect
export type Record = typeof records.$inferSelect
export type RecordLabel = typeof recordLabels.$inferSelect
