import { and, eq, gte, inArray, ne, not } from "drizzle-orm";
import { db } from "../db/database";
import { buildConflictUpdateColumns } from "../lib/shared";
import { InitialSyncFilter, Row, SyncStore, SyncTableConfig } from "./types";

/**
 * The real, Postgres-backed `SyncStore`. Only `sync.controller.ts` imports
 * this; tests use an in-memory fake (`sync/engine.test.ts`) so the test suite
 * never touches a live `db` connection.
 */
export function createDrizzleSyncStore(config: SyncTableConfig): SyncStore {
  const { table, columns } = config;
  const inDomain = (domainId: string) => eq(columns.domain, domainId);

  return {
    async selectInitial(domainId, filter: InitialSyncFilter) {
      const rows = filter.since
        ? await db
            .select()
            .from(table)
            .where(and(inDomain(domainId), gte(columns.opTime, filter.since)))
        : await db
            .select()
            .from(table)
            .where(and(inDomain(domainId), not(columns.deleted)));
      return rows as Row[];
    },

    async selectByIdsInDomain(domainId, ids) {
      if (ids.length === 0) {
        return [];
      }
      const rows = await db
        .select()
        .from(table)
        .where(and(inDomain(domainId), inArray(columns.id, ids)));
      return rows as Row[];
    },

    async selectIdsOutsideDomain(domainId, ids) {
      if (ids.length === 0) {
        return [];
      }
      const rows = await db
        .select({ id: columns.id })
        .from(table)
        .where(and(inArray(columns.id, ids), ne(columns.domain, domainId)));
      return (rows as { id: unknown }[]).map((r) => r.id as string);
    },

    async upsert(rows) {
      if (rows.length === 0) {
        return;
      }
      // last-write-wins is enforced by the `replace_if_newer` trigger (see
      // db/migrations/0001_triggers.sql), not by this query
      await db
        .insert(table)
        .values(rows)
        .onConflictDoUpdate({
          target: columns.id,
          set: buildConflictUpdateColumns(table),
        });
    },
  };
}
