import { sql } from 'drizzle-orm'
import * as p from 'drizzle-orm/pg-core'
import type { StoreName } from '../lib/shared'

const defaultUuid = sql`uuidv4()`

/**
 * Binary column sent through the API. Handled as base64, because Encore only sends and receives JSON
 */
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

/**
 * Binary column the server only uses itself. Never sent through the API
 */
const rawBytea = p.customType<{ data: Buffer }>({
  dataType() {
    return 'bytea'
  },
})

/**
 * Columns of every synced table, used by the last-write-wins conflict resolution of the sync engine
 */
const syncColumns = {
  opTime: p.timestamp('op_time', { withTimezone: true }).notNull(),
  deleted: p.boolean().notNull().default(false),
  /**
   * When the server last stored the row, in the server's clock
   *
   * Set by the `stamp_synced_at` and `replace_if_newer` triggers. The value a client sends is ignored
   */
  syncedAt: p
    .timestamp('synced_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
}

/**
 * Encrypted columns of a synced table
 *
 * `payload` holds every client column that isn't an id, a foreign key or sync metadata (docs/security-whitepaper.md, Section 6.3). A link table with no such column seals an empty value, so its foreign keys are still authenticated
 */
const sealedColumns = {
  payload: bytea('payload').notNull(),
  /**
   * The `SymEnc` suite of `payload`, such as "xchacha20poly1305" (docs/security-whitepaper.md, Section 4)
   */
  cipherSuite: p.text('cipher_suite').notNull(),
}

/**
 * Registered user accounts. The password, `masterKey` and `authKey` never reach the server (docs/security-whitepaper.md, Section 5.2)
 */
export const users = p.pgTable('users', {
  id: p.uuid().primaryKey().default(defaultUuid),
  /**
   * Random name assigned by the server. Not a secret (docs/security-whitepaper.md, Section 5.6)
   */
  username: p.text().notNull().unique(),

  /**
   * Salt of the password hash the client derives every key from (docs/security-whitepaper.md, Section 5.1)
   */
  salt: bytea('salt').notNull(),

  /**
   * sHASH(authKey) as a PHC string. A database dump can't be replayed to log in (docs/security-whitepaper.md, Section 5.2)
   */
  authKeyHash: p.text('auth_key_hash').notNull(),

  /**
   * PK_E of the user. Public, so any peer can encrypt for this user (docs/security-whitepaper.md, Section 7.1)
   */
  encryptionPublicKey: bytea('encryption_public_key').notNull(),

  /**
   * PK_S of the user. Public, so any peer can verify this user's signatures (docs/security-whitepaper.md, Section 7.1)
   */
  signingPublicKey: bytea('signing_public_key').notNull(),

  /**
   * Sign(PK_E, SK_S). A peer who verified `signingPublicKey` can then trust `encryptionPublicKey` too (docs/security-whitepaper.md, Section 5.2)
   */
  encryptionPublicKeySignature: bytea(
    'encryption_public_key_signature',
  ).notNull(),

  /**
   * Account suite as `PBKDF_KDF_KGenE_KGenS`, such as "scrypt_hkdf-sha512_ml-kem1024-p521-qsf_ml-dsa87-p521-concat" (docs/security-whitepaper.md, Section 4)
   *
   * Returned with `salt` at login, because the client needs it to derive `authKey`
   */
  cipherSuite: p.text('cipher_suite').notNull(),

  /**
   * End of the time paid for. Null until the user first pays, or they took an open beta seat (docs/security-whitepaper.md, Section 9)
   */
  paidUntil: p.timestamp('paid_until', { withTimezone: true }),

  /**
   * How much this account may store on the server, in MB, as set by support. If null, dynamically uses `STORAGE_LIMIT_MB`
   */
  storageLimitMb: p.integer('storage_limit_mb'),

  /**
   * Until when support lets the account read after its paid time and grace period ended, so its owner can export their data. Uploads stay refused
   */
  readableUntil: p.timestamp('readable_until', { withTimezone: true }),

  /**
   * When the account signed up. Null once it paid, since we only keep it to delete the accounts that never paid
   */
  createdAt: p.timestamp('created_at', { withTimezone: true }).defaultNow(),
})

/**
 * Codes support gave out in a ticket, each entered in the app by a logged-in user to prove which account is theirs. Never synced
 *
 * Support takes a proof once, which deletes it. The cleanup deletes the proofs nobody took
 */
export const supportProofs = p.pgTable('support_proofs', {
  /**
   * As `normalizeProofCode` returns it
   */
  code: p.text().primaryKey(),
  userId: p
    .uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdAt: p
    .timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Bytes the rows of each sync domain take on the server, kept by the `count_storage` trigger. Never synced
 *
 * Keyed by a wallet id or a user id, so it has no foreign key. The cleanup deletes the counter of a domain that no longer exists
 */
export const domainStorage = p.pgTable('domain_storage', {
  domainId: p.uuid('domain_id').primaryKey(),
  bytes: p.bigint({ mode: 'number' }).notNull().default(0),
})

/**
 * Payments started by a user and not credited yet, or recurring payments still running (docs/security-whitepaper.md, Section 9). Never synced
 *
 * A deposit links an account to a payment, so it holds only what crediting needs
 */
export const deposits = p.pgTable(
  'deposits',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    userId: p
      .uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /**
     * Digits the payer writes on the payment, and the `referenceId` of its Payrexx payment page and charges
     */
    transactionId: p.text('transaction_id').notNull().unique(),
    /**
     * Months between two charges of a recurring payment. Null for a single payment, whose deposit we delete once credited
     */
    recurringInterval: p.integer('recurring_interval'),
    /**
     * The UTC day the deposit was created, or last credited if it is recurring. The cleanup deletes the deposit when its next payment is 90 days late
     *
     * We don't store a full datetime because we don't need to
     */
    updatedOn: p
      .date('updated_on', { mode: 'string' })
      .notNull()
      .default(sql`(now() at time zone 'utc')::date`),
    /**
     * The Payrexx token, a transaction holding the saved payment method. Renewals of a recurring deposit charge it. Stored at its first payment
     *
     * When the user cancels the deposit, we delete it at Payrexx at once
     */
    tokenId: p.bigint('token_id', { mode: 'number' }),
    /**
     * True once a payment was credited. Only a recurring deposit can be, since a single one is deleted when credited
     */
    credited: p.boolean().notNull().default(false),
    /**
     * The UTC day the renewal scheduler next looks at the deposit. Set whenever `tokenId` is
     */
    nextChargeOn: p.date('next_charge_on', { mode: 'string' }),
    /**
     * The Payrexx transaction of the last renewal charge we started. Cleared when a payment is credited
     */
    chargeTransactionId: p.bigint('charge_transaction_id', { mode: 'number' }),
    /**
     * The deposit's payment page, a Payrexx Gateway. The first payment is made on it. Cleared when a payment is credited
     */
    gatewayId: p.bigint('gateway_id', { mode: 'number' }),
    /**
     * The BTCPay invoice the deposit is paid through. The invoice itself holds nothing that names the deposit
     */
    invoiceId: p.text('invoice_id').unique(),
  },
  (table) => [p.index().on(table.nextChargeOn), p.index().on(table.tokenId)],
)

/**
 * Payrexx transactions we already credited or refunded, so a retried webhook delivery or a renewal changes nothing. Never linked to a user
 */
export const payrexxTransactions = p.pgTable('payrexx_transactions', {
  id: p.bigint({ mode: 'number' }).primaryKey(),
  handledAt: p
    .timestamp('handled_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * BTCPay invoices we already handled, so a later event or the renewal timer credits nothing twice. Never linked to a user
 */
export const btcpayInvoices = p.pgTable('btcpay_invoices', {
  id: p.text().primaryKey(),
  /**
   * The confirmed payments the invoice held when we handled it, in centimes. A larger amount later means someone paid again after we credited
   */
  settled: p.integer().notNull(),
  /**
   * When BTCPay stops watching the invoice. BTCPay sends no event about the invoice after that, and the cleanup forgets it `BTCPAY_RETENTION` later
   */
  monitoringEnd: p
    .timestamp('monitoring_end', { withTimezone: true })
    .notNull(),
})

/**
 * Tokens of deleted accounts that the renewal timer still has to delete at Payrexx. Never linked to a user
 */
export const payrexxTokenDeletions = p.pgTable('payrexx_token_deletions', {
  tokenId: p.bigint('token_id', { mode: 'number' }).primaryKey(),
})

/**
 * Subscriptions bought through Google Play or the App Store, while they still count towards their account's paid time (docs/security-whitepaper.md, Section 9). Never synced
 *
 * The cleanup moves an ended subscription into `users.paidUntil` and deletes it, so we don't keep the link between the account and the store's records. Deleting an account leaves its subscriptions here without an account, until they end or another account claims them
 */
export const storeSubscriptions = p.pgTable(
  'store_subscriptions',
  {
    /**
     * Google's `purchaseToken`, or Apple's `originalTransactionId`
     */
    id: p.text().primaryKey(),
    store: p.text().$type<StoreName>().notNull(),
    /**
     * Null once the account was deleted. The subscription then goes to the next account claiming it
     */
    userId: p
      .uuid('user_id')
      .references(() => users.id, { onDelete: 'set null' }),
    /**
     * End of the time paid for, as the store last told us
     */
    expiresAt: p.timestamp('expires_at', { withTimezone: true }).notNull(),
    /**
     * False once the user cancelled the subscription. Updated whenever we read the subscription from its store
     */
    // the default is for a release that doesn't write the column yet
    renews: p.boolean().notNull().default(true),
  },
  (table) => [p.index().on(table.userId), p.index().on(table.expiresAt)],
)

/**
 * Google Play subscriptions of deleted accounts, whose renewals we still have to cancel. Never linked to a user
 */
export const storeCancellations = p.pgTable('store_cancellations', {
  /**
   * Google's `purchaseToken`
   */
  purchaseToken: p.text('purchase_token').primaryKey(),
})

/**
 * Logged-in clients. We only store a hash of the bearer token, so a database dump can't be used to log in
 */
export const sessions = p.pgTable(
  'sessions',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    userId: p
      .uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /**
     * HASH(token) (docs/security-whitepaper.md, Section 5.3)
     */
    tokenHash: rawBytea('token_hash').notNull().unique(),
    createdAt: p
      .timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    /**
     * Pushed back on every use, so only an idle session expires
     */
    expiresAt: p.timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [p.index().on(table.userId)],
)

/**
 * API keys, which give a program access to some of a user's wallets (docs/security-whitepaper.md, Section 8.4). Never synced
 *
 * A key authenticates like a session that never expires
 */
export const apiKeys = p.pgTable(
  'api_keys',
  {
    /**
     * Drawn by the client, since the wrapped domain keys bind it as associated data
     */
    id: p.uuid().primaryKey(),
    userId: p
      .uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /**
     * HASH(K_API)
     */
    keyHash: rawBytea('key_hash').notNull().unique(),
    /**
     * SymEnc(K_U, JSON{name, hint, createdAt}), so the server learns neither the key's name nor when it was made
     */
    ...sealedColumns,
    /**
     * When the key last authenticated, to the minute
     */
    lastUsedAt: p.timestamp('last_used_at', { withTimezone: true }),
  },
  (table) => [p.index().on(table.userId)],
)

/**
 * The wallets an API key reaches, each with its copy of the wallet's domain key (docs/security-whitepaper.md, Section 8.4). Never synced
 */
export const apiKeyWallets = p.pgTable(
  'api_key_wallets',
  {
    apiKeyId: p
      .uuid('api_key_id')
      .notNull()
      .references(() => apiKeys.id, { onDelete: 'cascade' }),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallets.id, { onDelete: 'cascade' }),
    /**
     * SymEnc(K_wrap, DOM_KEY_W, JSON{walletId, keyId}). Null once the wallet's domain key changed or the user lost the wallet, so the app can tell which wallets the key lost
     */
    encDomainKey: bytea('enc_domain_key'),
    /**
     * "read" or "write". A key writes only while the user's own grant allows writing too
     */
    // no constraint, the application checks the value
    accessLevel: p.text('access_level').notNull(),
  },
  (table) => [
    p.primaryKey({ columns: [table.apiKeyId, table.walletId] }),
    p.index().on(table.walletId),
  ],
)

/**
 * How many accounts got free months in the open beta. A single row, so a redeploy doesn't reset the count. Never synced
 */
export const openBeta = p.pgTable('open_beta', {
  id: p.integer().primaryKey(),
  seatsTaken: p.integer('seats_taken').notNull(),
})

/**
 * Requests per hour and HTTP status, for the Grafana dashboards. Never linked to an account. The cleanup deletes a row after `STATS_RETENTION`
 */
export const statsRequests = p.pgTable(
  'stats_requests',
  {
    hour: p.timestamp({ withTimezone: true }).notNull(),
    status: p.smallint().notNull(),
    count: p.integer().notNull(),
  },
  (table) => [p.primaryKey({ columns: [table.hour, table.status] })],
)

/**
 * Failures per day, for the Grafana dashboards. Never linked to an account. Per day rather than per hour, so a quiet hour's single failure can't point at the one account active in it
 */
export const statsFailures = p.pgTable(
  'stats_failures',
  {
    day: p.date({ mode: 'string' }).notNull(),
    /**
     * The endpoint that answered with an error, such as `wallets.find`, or what failed outside a request, such as `Failed to charge a renewal`
     */
    source: p.text().notNull(),
    /**
     * HTTP status of the answer, or of the provider's answer. 0 when there is none, since a null would never match in the upsert
     */
    status: p.smallint().notNull(),
    count: p.integer().notNull(),
  },
  (table) => [
    p.primaryKey({ columns: [table.day, table.source, table.status] }),
  ],
)

/**
 * Sessions and accounts that made a request, per hour. Never linked to an account
 */
export const statsActive = p.pgTable('stats_active', {
  hour: p.timestamp({ withTimezone: true }).primaryKey(),
  sessions: p.integer().notNull(),
  accounts: p.integer().notNull(),
})

/**
 * Times the app was started per hour, with or without an account, in a browser or as a native app. Never linked to an account. The cleanup deletes a row after `STATS_RETENTION`
 */
export const statsStarts = p.pgTable(
  'stats_starts',
  {
    hour: p.timestamp({ withTimezone: true }).notNull(),
    source: p.text({ enum: ['browser', 'native'] }).notNull(),
    count: p.integer().notNull(),
  },
  (table) => [p.primaryKey({ columns: [table.hour, table.source] })],
)

export type StartSource = (typeof statsStarts.$inferSelect)['source']

/**
 * Invite links, which let someone sign up while registration is closed. Signing up deletes the invite. Never synced
 */
export const signupInvites = p.pgTable('signup_invites', {
  id: p.uuid().primaryKey().default(defaultUuid),
  /**
   * HASH(token). The token is only in the link
   */
  tokenHash: rawBytea('token_hash').notNull().unique(),
  /**
   * The only username the invite signs up. Null for any username. No account may take it while the invite lives
   */
  username: p.text().unique(),
  expiresAt: p.timestamp('expires_at', { withTimezone: true }).notNull(),
})

/**
 * Signed grants of a user's access to a wallet (docs/security-whitepaper.md, Section 8.1)
 *
 * The security boundary is holding a key that decrypts `encDomainKey`, not this row (docs/security-whitepaper.md, Section 8.2)
 */
export const walletGrants = p.pgTable(
  'wallet_grants',
  {
    id: p.uuid().primaryKey().default(defaultUuid),

    /**
     * The grantee
     */
    userId: p
      .uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallets.id, { onDelete: 'cascade' }),

    /**
     * The user who signed `signature`
     */
    // no ON DELETE rule. Deleting an account deletes every wallet it issued a grant on first, see `deleteAccount`
    grantedBy: p
      .uuid('granted_by')
      .notNull()
      .references(() => users.id),

    /**
     * KEM ciphertext from Encap(PK_E_user). The grantee decapsulates it to get the secret that unwraps `encDomainKey`
     */
    cipher: bytea('cipher').notNull(),

    /**
     * SymEnc(K_wrap, DOM_KEY_W), the domain key of the wallet wrapped for the grantee
     */
    encDomainKey: bytea('enc_domain_key').notNull(),

    /**
     * "read" or "write". Enforced by the sync engine, not by cryptography (docs/security-whitepaper.md, Section 8.2)
     */
    // no constraint, the application checks the value
    accessLevel: p.text('access_level').notNull(),

    /**
     * When the grant was issued. Updated on every reissue, so a replayed older grant can be detected (docs/security-whitepaper.md, Section 8.1)
     */
    grantedAt: p.timestamp('granted_at', { withTimezone: true }).notNull(),

    /**
     * Grant suite as `KGenE_KDF_SymEnc`, such as "ml-kem1024-p521-qsf_hkdf-sha512_xchacha20poly1305" (docs/security-whitepaper.md, Section 4)
     */
    cipherSuite: p.text('cipher_suite').notNull(),

    /**
     * Signature of every other field by `grantedBy` (docs/security-whitepaper.md, Section 8.1)
     */
    signature: bytea('signature').notNull(),

    ...syncColumns,
  },
  (table) => [
    p.unique().on(table.userId, table.walletId),
    p.index().on(table.walletId),
    p.index().on(table.grantedBy),
  ],
)

/**
 * Rotation locks of wallets whose domain key is being replaced (docs/security-whitepaper.md, Section 8.3). Never synced
 *
 * While a row exists, the sync engine refuses the wallet to every session except `sessionId`
 */
export const walletRotations = p.pgTable('wallet_rotations', {
  walletId: p
    .uuid('wallet_id')
    .primaryKey()
    .references(() => wallets.id, { onDelete: 'cascade' }),
  // no foreign key, because the lock must outlive its session. the device doing the rotation takes the lock over from its next session
  sessionId: p.uuid('session_id').notNull(),
  /**
   * Drawn again each time a session takes the lock, so clients can tell one lock from the next. The access checks never read it
   */
  leaseId: p.uuid('lease_id').notNull().default(defaultUuid),
  startedAt: p
    .timestamp('started_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

/**
 * Peers a user verified (docs/security-whitepaper.md, Section 7.3)
 *
 * Only `id` and `ownerId` are plaintext, so the server can route the row. `payload` is sealed under a key derived from the owner's `masterKey`
 */
export const knownUsers = p.pgTable(
  'known_users',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    ownerId: p
      .uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.ownerId)],
)

/**
 * How a user read one bank's export, applied again to the next file with the same header
 *
 * Like `known_users`, only `id` and `ownerId` are plaintext, and `payload` is sealed under the owner's user key
 */
export const importTemplates = p.pgTable(
  'import_templates',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    ownerId: p
      .uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.ownerId)],
)

/**
 * Tips a user closed, one row per tip, so no device shows them again
 *
 * Like `known_users`, only `id` and `ownerId` are plaintext, and `payload` is sealed under the owner's user key
 */
export const seenTips = p.pgTable(
  'seen_tips',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    ownerId: p
      .uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.ownerId)],
)

export const wallets = p.pgTable('wallets', {
  id: p.uuid().primaryKey().default(defaultUuid),
  /**
   * `lease_id` of the wallet's `wallet_rotations` row, null when nobody rotates the wallet. Copy of that row, so every session learns of a rotation, and of a takeover, from the `wallets` stream
   *
   * Only `lockWallet` and `unlockWallet` write it. Clients can't change it
   */
  rotationLease: p.uuid('rotation_lease'),
  ...sealedColumns,
  ...syncColumns,
})

export const accounts = p.pgTable(
  'accounts',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallets.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.walletId)],
)

// `categoryId` is the parent. it has no foreign key, so a parent and its children can be written in one batch in any order (docs/living/decisions.md)
export const categories = p.pgTable(
  'categories',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallets.id, { onDelete: 'cascade' }),
    categoryId: p.uuid('category_id'),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.walletId)],
)

export const labels = p.pgTable(
  'labels',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallets.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.walletId)],
)

export const debts = p.pgTable(
  'debts',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallets.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.walletId)],
)

// `toAccountId` is the destination of a planned transfer
// deleting that account sets it to null, so the money leaves the wallet like an unpaired transfer record
export const planned = p.pgTable(
  'planned',
  {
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
  },
  (table) => [
    p.index().on(table.accountId),
    p.index().on(table.toAccountId),
    p.index().on(table.categoryId),
    p.index().on(table.debtId),
  ],
)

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
  (table) => [
    p.unique().on(table.plannedId, table.labelId),
    p.index().on(table.labelId),
  ],
)

// debt share of each occurrence of a planned payment, its amount sealed
export const plannedShares = p.pgTable(
  'planned_shares',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    plannedId: p
      .uuid('planned_id')
      .notNull()
      .references(() => planned.id, { onDelete: 'cascade' }),
    debtId: p
      .uuid('debt_id')
      .notNull()
      .references(() => debts.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.plannedId), p.index().on(table.debtId)],
)

export const plannedEntries = p.pgTable(
  'planned_entries',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    plannedId: p
      .uuid('planned_id')
      .notNull()
      .references(() => planned.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.plannedId)],
)

// a transfer is two records pointing at each other through `transferId`
// `transferId` has no foreign key, so both halves can be written in one batch (docs/living/decisions.md)
export const records = p.pgTable(
  'records',
  {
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
  },
  (table) => [
    p.index().on(table.accountId),
    p.index().on(table.categoryId),
    p.index().on(table.debtId),
    p.index().on(table.plannedId),
  ],
)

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
  (table) => [
    p.unique().on(table.recordId, table.labelId),
    p.index().on(table.labelId),
  ],
)

// a budget's category is a reference like a planned payment's: categories are only hard deleted with their wallet
export const budgets = p.pgTable(
  'budgets',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    walletId: p
      .uuid('wallet_id')
      .notNull()
      .references(() => wallets.id, { onDelete: 'cascade' }),
    categoryId: p
      .uuid('category_id')
      .references(() => categories.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.walletId), p.index().on(table.categoryId)],
)

// labels a budget matches, many-to-many
export const budgetLabels = p.pgTable(
  'budget_labels',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    budgetId: p
      .uuid('budget_id')
      .notNull()
      .references(() => budgets.id, { onDelete: 'cascade' }),
    labelId: p
      .uuid('label_id')
      .notNull()
      .references(() => labels.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [
    p.unique().on(table.budgetId, table.labelId),
    p.index().on(table.labelId),
  ],
)

// expected total of a budget from a date on, its date and amount sealed
export const budgetAmounts = p.pgTable(
  'budget_amounts',
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    budgetId: p
      .uuid('budget_id')
      .notNull()
      .references(() => budgets.id, { onDelete: 'cascade' }),
    ...sealedColumns,
    ...syncColumns,
  },
  (table) => [p.index().on(table.budgetId)],
)

export type User = typeof users.$inferSelect
export type Session = typeof sessions.$inferSelect
export type Deposit = typeof deposits.$inferSelect
export type WalletGrant = typeof walletGrants.$inferSelect
export type WalletRotation = typeof walletRotations.$inferSelect
export type KnownUser = typeof knownUsers.$inferSelect
export type ImportTemplate = typeof importTemplates.$inferSelect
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
export type Budget = typeof budgets.$inferSelect
