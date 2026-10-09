import { sql } from 'drizzle-orm'
import * as p from 'drizzle-orm/pg-core'

const defaultUuid = sql`uuidv4()`

// raw binary key/signature/ciphertext material, stored as Postgres bytea but handled as base64 because Encore only sends and receives JSON
const bytea = p.customType<{ data: string; driverData: Buffer }>({
  dataType() {
    return 'bytea'
  },
  toDriver(value) {
    return Buffer.from(value, 'base64')
  },
  fromDriver(value) {
    return value.toString('base64')
  },
})

// raw binary the server produces and consumes itself, never sent through the API
const rawBytea = p.customType<{ data: Buffer }>({
  dataType() {
    return 'bytea'
  },
})

// required by the sync engine's last-write-wins conflict resolution
const syncColumns = {
  opTime: p.timestamp('op_time', { withTimezone: true }).notNull(),
  deleted: p.boolean().notNull().default(false),
  // when the server last stored the row, in its own clock, set by the `stamp_synced_at` and `replace_if_newer` triggers whatever a client sends
  syncedAt: p
    .timestamp('synced_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}

/**
 * Every column of the client schema (frontend/app/db/schema.ts) that isn't an identifier, a foreign key or sync metadata, sealed as one payload
 *
 * Wallet data is sealed under the wallet's domain key, as SymEnc(DOM_KEY_W, serialise(sealed columns), ad = table || id || foreign keys || cipherSuite || op_time || deleted) (docs/security-whitepaper.md, Section 6.3). A table with no such column, such as a link table, seals an empty value, so its foreign keys are still covered
 */
const sealedColumns = {
  payload: bytea('payload').notNull(),
  // `SymEnc`, the one suite `payload` was sealed under, such as "xchacha20poly1305" (Section 4). The key it was sealed with carries no suite of its own
  cipherSuite: p.text('cipher_suite').notNull(),
}

/**
 * A registered user account. Everything below `username` is public key material the client derives from the password and uploads at registration (docs/security-whitepaper.md, Section 5.2) — the password itself, and the master/authentication keys derived from it, never reach the server
 */
export const users = p.pgTable('users', {
  id: p.uuid().primaryKey().default(defaultUuid),
  // random, system-assigned, meaningless outside the system — not a security parameter (Section 5.6)
  username: p.text().notNull().unique(),

  // PRG(32); mixed with the password into PBKDF(password, salt, 128) on the client to derive MK/AK and, from those, the two keypairs below (Section 5.1)
  salt: bytea('salt').notNull(),

  // sHASH(AK) — the server's own Argon2id hash of the authentication key it receives at login, as a PHC string carrying its salt and parameters. Never AK itself, so a database dump yields nothing replayable (Section 5.2)
  authKeyHash: p.text('auth_key_hash').notNull(),

  // PK_E, PK_S: published so any peer can encrypt to, or verify signatures from, this user (Section 7.1)
  encryptionPublicKey: bytea('encryption_public_key').notNull(),
  signingPublicKey: bytea('signing_public_key').notNull(),

  // Sign(PK_E, SK_S): binds the encryption key to the signing key, so verifying PK_S out of band is enough to trust PK_E too (Section 5.2)
  encryptionPublicKeySignature: bytea(
    'encryption_public_key_signature',
  ).notNull(),

  // `PBKDF_KDF_KGenE_KGenS`, such as "scrypt_hkdf-sha512_ml-kem1024-p521-qsf_ml-dsa87-p521-concat": the PBKDF that turns the password into MK and AK, the KDF that derives every key from MK, then the suites of the two keypairs above (Section 4). Returned with `salt` at login, since it is needed before `AK` can be derived — see frontend/app/lib/crypto/account.ts
  cipherSuite: p.text('cipher_suite').notNull(),
})

/**
 * A logged-in client. The server keeps only a hash of its bearer token, so a database dump yields no usable session
 */
export const sessions = p.pgTable(
  'sessions',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    userId: p
      .uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // HASH(token) (docs/security-whitepaper.md, Section 5.3)
    tokenHash: rawBytea('token_hash').notNull().unique(),
    createdAt: p
      .timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    // pushed back on use, so only an idle session expires
    expiresAt: p.timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [p.index().on(table.userId)],
)

/**
 * A signed, encrypted grant of one user's access to one wallet (docs/security-whitepaper.md, Section 8.1). The security boundary is whether the grantee holds a key that decrypts `encDomainKey`, not this row (Section 8.2)
 *
 * Synchronised to the grantee, whose user id is its domain, so a change to what they can reach reaches them live. The client stores it as-is
 */
export const walletGrants = p.pgTable(
  'wallet_grants',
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
      .references(() => wallets.id, { onDelete: 'cascade' }),

    // whoever signed `signature` below — SK_S_bob in the whitepaper's notation. No ON DELETE rule: what happens to grants a user issued to others, once that user is deleted, is still open (docs/decisions.md)
    grantedBy: p
      .uuid('granted_by')
      .notNull()
      .references(() => users.id),

    // (secret, cipher) = Encap(PK_E_user): the KEM ciphertext the grantee decapsulates to recover the secret that unwraps `encDomainKey`
    cipher: bytea('cipher').notNull(),

    // ENC_DOM_KEY = SymEnc(K_wrap, DOM_KEY_W): the wallet's domain key, wrapped for this user
    encDomainKey: bytea('enc_domain_key').notNull(),

    // "read" or "write" (Section 8.2), enforced by the sync engine and not cryptographically — restricted to those two values at the application layer, not by a constraint
    accessLevel: p.text('access_level').notNull(),

    // when this grant was issued, later on every reissue so a replayed older grant can be told apart (Section 8.1)
    grantedAt: p.timestamp('granted_at', { withTimezone: true }).notNull(),

    // `KGenE_KDF_SymEnc`, such as "ml-kem1024-p521-qsf_hkdf-sha512_xchacha20poly1305": the grantee's KEM `cipher` was produced under, the KDF that turns its secret into K_wrap, and the AEAD `encDomainKey` was sealed under (Section 4) — see frontend/app/lib/crypto/grant.ts
    cipherSuite: p.text('cipher_suite').notNull(),

    // Sign(walletId || userId || PK_S_user || grantedBy || accessLevel || grantedAt || cipherSuite || cipher || encDomainKey, SK_S_grantedBy), each field length-prefixed, under the signer `grantedBy`'s own account `cipherSuite` names (Section 8.1)
    signature: bytea('signature').notNull(),

    ...syncColumns,
  },
  (table) => [p.unique().on(table.userId, table.walletId)],
)

/**
 * The rotation flag of a wallet whose domain key is being replaced (docs/security-whitepaper.md, Section 8.3). While a row exists, the sync engine refuses the wallet to every session but `sessionId`. Never synchronised
 */
export const walletRotations = p.pgTable('wallet_rotations', {
  walletId: p
    .uuid('wallet_id')
    .primaryKey()
    .references(() => wallets.id, { onDelete: 'cascade' }),
  // no foreign key: the lock outlives a session that ends before the rotation completes, until the device holding the rotation takes it over from a new session
  sessionId: p.uuid('session_id').notNull(),
  startedAt: p
    .timestamp('started_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * One verified peer in a user's known-users list (docs/security-whitepaper.md, Section 7.3). The row's identity and its owner are plaintext, since the server needs both to scope and route it, but everything the entry actually says — the peer's user id, the signing key and account suite they were verified with, the nickname, and the verification date — is inside `payload`, sealed under a key derived from the owner's own master key so only they can read it
 *
 * Synchronised with the owner's user id as its domain, rather than a wallet. The client stores it decrypted, see frontend/app/db/schema.ts
 */
export const knownUsers = p.pgTable('known_users', {
  id: p.uuid().primaryKey().default(defaultUuid),
  ownerId: p
    .uuid('owner_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  // sealed under the owner's key rather than a domain key: SymEnc(K, serialise(peer user id, signing key, account suite, nickname, verified-at), ad = id || ownerId)
  ...sealedColumns,
  ...syncColumns,
})

export const wallets = p.pgTable('wallets', {
  id: p.uuid().primaryKey().default(defaultUuid),
  /**
   * Whether a session is rotating this wallet's domain key, mirroring `wallet_rotations` so the change reaches every session on the `wallets` stream
   *
   * The server owns it: `lockWallet` and `unlockWallet` are the only writers, the `replace_wallet_if_newer` trigger restores the stored value on any client write, and `protect` does the same for a row being created. It names no session, since a holder may learn only that a rotation runs
   */
  rotating: p.boolean().notNull().default(false),
  ...sealedColumns,
  ...syncColumns,
})

export const accounts = p.pgTable('accounts', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid('wallet_id')
    .notNull()
    .references(() => wallets.id, { onDelete: 'cascade' }),
  ...sealedColumns,
  ...syncColumns,
})

// hierarchical via `categoryId`, which has no foreign key so a parent and its children can be written in one batch in any order (docs/decisions.md)
export const categories = p.pgTable('categories', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid('wallet_id')
    .notNull()
    .references(() => wallets.id, { onDelete: 'cascade' }),
  categoryId: p.uuid('category_id'),
  ...sealedColumns,
  ...syncColumns,
})

export const labels = p.pgTable('labels', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid('wallet_id')
    .notNull()
    .references(() => wallets.id, { onDelete: 'cascade' }),
  ...sealedColumns,
  ...syncColumns,
})

export const debts = p.pgTable('debts', {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid('wallet_id')
    .notNull()
    .references(() => wallets.id, { onDelete: 'cascade' }),
  ...sealedColumns,
  ...syncColumns,
})

// `to_account_id` is the account a planned transfer's money arrives on. losing that account leaves the planned payment moving the money outside the wallet, which is what an unpaired half of a record transfer already reads as, so it is set null rather than cascaded
export const planned = p.pgTable('planned', {
  id: p.uuid().primaryKey().default(defaultUuid),
  accountId: p
    .uuid('account_id')
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  toAccountId: p
    .uuid('to_account_id')
    .references(() => accounts.id, { onDelete: 'set null' }),
  categoryId: p
    .uuid('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  debtId: p.uuid('debt_id').references(() => debts.id, {
    onDelete: 'set null',
  }),
  ...sealedColumns,
  ...syncColumns,
})

// labels attached to a planned payment, many-to-many
export const plannedLabels = p.pgTable(
  'planned_labels',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    plannedId: p
      .uuid('planned_id')
      .notNull()
      .references(() => planned.id, { onDelete: 'cascade' }),
    labelId: p
      .uuid('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.unique().on(table.plannedId, table.labelId)],
)

export const plannedEntries = p.pgTable('planned_entries', {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p
    .uuid('planned_id')
    .notNull()
    .references(() => planned.id, { onDelete: 'cascade' }),
  ...sealedColumns,
  ...syncColumns,
})

// a transfer is two records naming each other in `transferId`, which has no foreign key so both halves can be written in one batch (docs/decisions.md)
export const records = p.pgTable('records', {
  id: p.uuid().primaryKey().default(defaultUuid),
  accountId: p
    .uuid('account_id')
    .notNull()
    .references(() => accounts.id, { onDelete: 'cascade' }),
  categoryId: p
    .uuid('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  debtId: p
    .uuid('debt_id')
    .references(() => debts.id, { onDelete: 'set null' }),
  transferId: p.uuid('transfer_id'),
  plannedId: p
    .uuid('planned_id')
    .references(() => planned.id, { onDelete: 'set null' }),
  ...sealedColumns,
  ...syncColumns,
})

// labels attached to a record, many-to-many
export const recordLabels = p.pgTable(
  'record_labels',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    recordId: p
      .uuid('record_id')
      .notNull()
      .references(() => records.id, { onDelete: 'cascade' }),
    labelId: p
      .uuid('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.unique().on(table.recordId, table.labelId)],
)

export type User = typeof users.$inferSelect
export type Session = typeof sessions.$inferSelect
export type WalletGrant = typeof walletGrants.$inferSelect
export type WalletRotation = typeof walletRotations.$inferSelect
export type KnownUser = typeof knownUsers.$inferSelect
export type Wallet = typeof wallets.$inferSelect
export type Account = typeof accounts.$inferSelect
export type Category = typeof categories.$inferSelect
export type Label = typeof labels.$inferSelect
export type Debt = typeof debts.$inferSelect
export type Planned = typeof planned.$inferSelect
export type PlannedLabel = typeof plannedLabels.$inferSelect
export type PlannedEntry = typeof plannedEntries.$inferSelect
export type Record = typeof records.$inferSelect
export type RecordLabel = typeof recordLabels.$inferSelect
