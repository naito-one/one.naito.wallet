import { sql } from 'drizzle-orm'
import * as p from 'drizzle-orm/pg-core'

const defaultUuid = sql`uuidv4()`

// 4 decimal places covers every real currency's minor unit with margin, and avoids float rounding entirely
const money = () => p.numeric({ precision: 19, scale: 4 })

// raw binary key/signature/ciphertext material — Buffer in, Buffer out, stored as Postgres bytea
const bytea = p.customType<{ data: Buffer }>({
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
 * A registered user account. Everything below `username` is public key material the client derives from the password and uploads at registration (docs/security-whitepaper.md, Section 5.2) — the password itself, and the master/authentication keys derived from it, never reach the server
 */
export const users = p.pgTable('users', {
  id: p.uuid().primaryKey().default(defaultUuid),
  // random, system-assigned, meaningless outside the system — not a security parameter (Section 5.6)
  username: p.text().notNull().unique(),

  // PRG(32); mixed with the password into KDF(password, salt, 128) on the client to derive MK/AK and, from those, the two keypairs below (Section 5.1)
  salt: bytea('salt').notNull(),

  // sHASH(AK) — the server's own Argon2id hash of the authentication key it receives at login. Never AK itself, so a database dump yields nothing replayable (Section 5.2)
  authKeyHash: bytea('auth_key_hash').notNull(),

  // PK_E, PK_S: published so any peer can encrypt to, or verify signatures from, this user (Section 7.1)
  encryptionPublicKey: bytea('encryption_public_key').notNull(),
  signingPublicKey: bytea('signing_public_key').notNull(),

  // Sign(PK_E, SK_S): binds the encryption key to the signing key, so verifying PK_S out of band is enough to trust PK_E too (Section 5.2)
  encryptionPublicKeySignature: bytea(
    'encryption_public_key_signature',
  ).notNull(),

  // names the KEM/signature suite the four fields above were produced under, for crypto-agility (Section 4)
  keyMethod: p.text('key_method').notNull(),
})

/**
 * A signed, encrypted grant of one user's access to one wallet (docs/security-whitepaper.md, Section 8.1). The security boundary is whether the grantee holds a key that decrypts `wrappedDomainKey`, not this row (Section 8.2)
 *
 * Synchronised to the grantee, whose user id is its domain, so a change to what they can reach reaches them live. The client does not keep it: every grant it needs is re-queried, so it is never read from a stale local copy
 */
export const walletAccess = p.pgTable(
  'wallet_access',
  {
    id: p.uuid().primaryKey().default(defaultUuid),

    // the grantee — Alice, in the whitepaper's notation
    userId: p
      .uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallet.id, { onDelete: 'cascade' }),

    // whoever signed `signature` below — SK_S_bob in the whitepaper's notation. No ON DELETE rule: what happens to grants a user issued to others, once that user is deleted, is still open (docs/decisions.md)
    grantedBy: p
      .uuid('granted_by')
      .notNull()
      .references(() => users.id),

    // Encap(PK_E_user): the KEM ciphertext the grantee decapsulates to recover the secret that unwraps `wrappedDomainKey`
    encapsulatedKey: bytea('encapsulated_key').notNull(),

    // SymEnc(K_wrap, DOM_KEY_W, ad): the wallet's domain key, wrapped for this user
    wrappedDomainKey: bytea('wrapped_domain_key').notNull(),

    // "read" or "write" (Section 8.2), to be enforced by the sync engine and not cryptographically — restricted to those two values at the application layer, not by a constraint, same as account.currency below
    // TODO: the engine has no read/write distinction yet, so every grant is effectively "write"
    accessLevel: p.text('access_level').notNull(),

    grantedAt: p.timestamp('granted_at', { withTimezone: true }).notNull(),

    // names the KEM/wrap suite `encapsulatedKey` and `wrappedDomainKey` were produced under, for crypto-agility (Section 4)
    method: p.text().notNull(),

    // Sign(walletId || userId || PK_S_user || accessLevel || grantedAt, SK_S_grantedBy)
    signature: bytea('signature').notNull(),

    ...syncColumns,
  },
  (table) => [p.unique().on(table.userId, table.walletId)],
)

/**
 * One verified peer in a user's known-users list (docs/security-whitepaper.md, Section 7.3). The row's identity and its owner are plaintext, since the server needs both to scope and route it, but everything the entry actually says — the peer's user id, the fingerprint of their signing key, the nickname, and the verification date — is inside `payload`, sealed under a key derived from the owner's own master key so only they can read it
 *
 * Synchronised with the owner's user id as its domain, rather than a wallet. Like `walletAccess`, the client does not store it: the list is re-read whenever it is acted on, so syncing it only serves to deliver a change live
 */
export const knownUser = p.pgTable('known_user', {
  id: p.uuid().primaryKey().default(defaultUuid),
  ownerId: p
    .uuid('owner_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  // SymEnc(K, serialise(peer user id, fingerprint, nickname, verified-at), ad = id || ownerId)
  payload: bytea('payload').notNull(),

  // names the suite `payload` was sealed under, for crypto-agility (Section 4)
  method: p.text().notNull(),

  ...syncColumns,
})

// TODO: this, and every table below it, is the client schema. On the server, every user-supplied value collapses into one encrypted payload column, while identifiers and sync metadata stay plaintext. See docs/architecture.md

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

export type User = typeof users.$inferSelect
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
