import { getTableColumns, SQL, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";

/**
 * Builds the `set` object for Drizzle's `.onConflictDoUpdate({ target, set })`:
 * maps each column to `excluded.<column>`, Postgres's upsert idiom for "use
 * the value from the row that would have been inserted".
 *
 * @param columns Columns to include; defaults to every column on `table`.
 */
export const buildConflictUpdateColumns = <
  T extends PgTable,
  Q extends keyof T["_"]["columns"],
>(
  table: T,
  columns?: Q[],
) => {
  const cls = getTableColumns(table);

  const all = columns ? columns : (Object.keys(cls) as Q[]);

  return all.reduce(
    (acc, column) => {
      const colName = cls[column]!.name;
      acc[column] = sql.raw(`excluded.${colName}`);

      return acc;
    },
    {} as Record<Q, SQL>,
  );
};
