import { sql } from "drizzle-orm";
import * as p from "drizzle-orm/pg-core";

const defaultUuid = sql`uuidv4()`;

// Money columns use numeric(19, 4): 4 decimal places comfortably covers every
// real currency's minor unit with margin, and avoids float rounding entirely.
const money = () => p.numeric({ precision: 19, scale: 4 });

// Every synced table needs these for the sync engine's last-write-wins
// conflict resolution — see docs/architecture.md.
const syncColumns = {
  opTime: p.timestamp("op_time", { withTimezone: true }).notNull(),
  deleted: p.boolean().notNull().default(false),
};

// TODO: this will be the frontend schema. in the backend, most fields will be encrypted blobs

export const users = p.pgTable("users", {
  id: p.uuid().primaryKey().default(defaultUuid),
  username: p.text().notNull().unique(),
});

export const wallet = p.pgTable("wallet", {
  id: p.uuid().primaryKey().default(defaultUuid),
  name: p.text().notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
});

/**
 * Whether a user has access to a wallet. Deliberately minimal for now — the
 * real access-control columns (shared secret, wrapped domain key, signature)
 * land with docs/access-control.md's design.
 */
export const walletAccess = p.pgTable(
  "wallet_access",
  {
    userId: p
      .uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    walletId: p
      .uuid("wallet_id")
      .notNull()
      .references(() => wallet.id, { onDelete: "cascade" }),
  },
  (table) => [p.primaryKey({ columns: [table.userId, table.walletId] })],
);

/**
 * No `balance` column: balance at any date is always computed live from
 * `record` (see docs/architecture.md), never stored. Setting a starting
 * balance and correcting drift later are both just an adjustment `record`
 * filed under the wallet's protected "Adjustments" category (`category.key`).
 */
export const account = p.pgTable("account", {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid("wallet_id")
    .notNull()
    .references(() => wallet.id, { onDelete: "cascade" }),
  name: p.text().notNull(),
  color: p.text().notNull(),
  // Restricted to CHF/EUR/GBP/USD at the application layer, not a DB constraint.
  currency: p.text().notNull(),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
});

// Hierarchical via the self-referencing `categoryId`.
export const category = p.pgTable(
  "category",
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    walletId: p
      .uuid("wallet_id")
      .notNull()
      .references(() => wallet.id, { onDelete: "cascade" }),
    categoryId: p.uuid("category_id"),
    name: p.text().notNull(),
    color: p.text().notNull(),
    icon: p.text().notNull(),
    /**
     * Stable identifier for default, non-deletable categories every wallet
     * gets (e.g. "transfers", "adjustments") — null for regular user
     * categories.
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
      .onDelete("cascade"),
    p.unique().on(table.walletId, table.key),
  ],
);

export const label = p.pgTable("label", {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid("wallet_id")
    .notNull()
    .references(() => wallet.id, { onDelete: "cascade" }),
  name: p.text().notNull(),
  color: p.text().notNull(),
  ...syncColumns,
});

/**
 * No `balance` column, same reasoning as `account`: it's `SUM(record.value)
 * WHERE record.debt_id = X`, computed live. `closed` stays stored — it can be
 * set independently of balance (e.g. writing off a remainder), so it isn't
 * purely derived the way balance is.
 */
export const debt = p.pgTable("debt", {
  id: p.uuid().primaryKey().default(defaultUuid),
  walletId: p
    .uuid("wallet_id")
    .notNull()
    .references(() => wallet.id, { onDelete: "cascade" }),
  payee: p.text().notNull(),
  description: p.text(),
  closed: p.boolean().notNull().default(false),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
});

export const planned = p.pgTable("planned", {
  id: p.uuid().primaryKey().default(defaultUuid),
  accountId: p
    .uuid("account_id")
    .notNull()
    .references(() => account.id, { onDelete: "cascade" }),
  categoryId: p
    .uuid("category_id")
    .notNull()
    .references(() => category.id, { onDelete: "cascade" }),
  name: p.text().notNull(),
  value: money().notNull(),
  payee: p.text(),
  description: p.text(),
  startDate: p.timestamp("start_date", { withTimezone: true }).notNull(),
  // Null means a one-time payment.
  recurrenceRule: p.text("recurrence_rule"),
  created: p.timestamp({ withTimezone: true }).notNull(),
  ...syncColumns,
});

// Labels attached to a planned entry (many-to-many).
export const plannedLabel = p.pgTable(
  "planned_label",
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    plannedId: p
      .uuid("planned_id")
      .notNull()
      .references(() => planned.id, { onDelete: "cascade" }),
    labelId: p
      .uuid("label_id")
      .notNull()
      .references(() => label.id, { onDelete: "cascade" }),
    ...syncColumns,
  },
  (table) => [p.unique().on(table.plannedId, table.labelId)],
);

export const plannedEntry = p.pgTable("planned_entry", {
  id: p.uuid().primaryKey().default(defaultUuid),
  plannedId: p
    .uuid("planned_id")
    .notNull()
    .references(() => planned.id, { onDelete: "cascade" }),
  approved: p.boolean().notNull().default(false),
  dismissed: p.boolean().notNull().default(false),
  plannedDate: p.timestamp("planned_date", { withTimezone: true }).notNull(),
  ...syncColumns,
});

// `transferId` self-references: a transfer is two linked records, and deleting one should delete its pair.
export const record = p.pgTable(
  "record",
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    accountId: p
      .uuid("account_id")
      .notNull()
      .references(() => account.id, { onDelete: "cascade" }),
    categoryId: p
      .uuid("category_id")
      .notNull()
      .references(() => category.id, { onDelete: "cascade" }),
    debtId: p
      .uuid("debt_id")
      .references(() => debt.id, { onDelete: "set null" }),
    transferId: p.uuid("transfer_id"),
    plannedId: p
      .uuid("planned_id")
      .references(() => planned.id, { onDelete: "set null" }),
    value: money().notNull(),
    payee: p.text(),
    description: p.text(),
    datetime: p.timestamp({ withTimezone: true }).notNull(),
    created: p.timestamp({ withTimezone: true }).notNull(),
    ...syncColumns,
  },
  (table) => [
    // A transfer is two linked records; deleting one deletes its pair (matches
    // wallet-spa's `deleteRecord`, which cascaded the same way).
    p
      .foreignKey({
        columns: [table.transferId],
        foreignColumns: [table.id],
      })
      .onDelete("cascade"),
    // Backs the live balance query: SUM(value) WHERE account_id = X AND
    // datetime <= asOf AND NOT deleted (see docs/architecture.md).
    p
      .index("record_account_datetime_idx")
      .on(table.accountId, table.datetime)
      .where(sql`NOT ${table.deleted}`),
  ],
);

// Labels attached to a record (many-to-many).
export const recordLabel = p.pgTable(
  "record_label",
  {
    id: p.uuid().primaryKey().default(defaultUuid),
    recordId: p
      .uuid("record_id")
      .notNull()
      .references(() => record.id, { onDelete: "cascade" }),
    labelId: p
      .uuid("label_id")
      .notNull()
      .references(() => label.id, { onDelete: "cascade" }),
    ...syncColumns,
  },
  (table) => [p.unique().on(table.recordId, table.labelId)],
);

export type User = typeof users.$inferSelect;
export type WalletAccess = typeof walletAccess.$inferSelect;
export type Wallet = typeof wallet.$inferSelect;
export type Account = typeof account.$inferSelect;
export type Category = typeof category.$inferSelect;
export type Label = typeof label.$inferSelect;
export type Debt = typeof debt.$inferSelect;
export type Planned = typeof planned.$inferSelect;
export type PlannedLabel = typeof plannedLabel.$inferSelect;
export type PlannedEntry = typeof plannedEntry.$inferSelect;
export type Record = typeof record.$inferSelect;
export type RecordLabel = typeof recordLabel.$inferSelect;
