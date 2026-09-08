# Architecture

## Status

v1 ships on the existing account/category/tag/debt/wallet data model proven in `wallet-spa`. Double-entry bookkeeping (see "Future: double-entry pivot" below) is a deliberate v2 migration, not part of v1.

## Data model (v1)

TODO: rewrite this section against `backend/db/schema.ts`, the actual source of truth — it predates the schema work and is missing `debt`/`label`/`planned` entirely, still implies a generic "tags" concept that doesn't exist (it's `category` + `label`), and doesn't mention that balance is computed live from `record` rather than stored (see the "Balance" note that needs adding once that's settled).

**Accounts** — real accounts the user has: physical (cash, etc.) and virtual (bank, PayPal, etc.).

**Transactions (Records)** — can be tagged and categorized; categories can have sub-categories.

**Wallet** — the sharing/visibility domain:

- Acounts, tags and categories live in a specific wallet.
- A wallet can be shared with another user, who then gets read (and possibly write) access to transactions on the accounts/tags included in it.

This means every read needs to resolve "what data am I allowed to see" (including data from wallets shared _with_ me), and every write needs to resolve "am I allowed to write here" (see `access-control.md` for the cryptographic enforcement of this).

## Sync engine

TODO: rewrite this section — it still describes the pre-implementation `synced-pg` proof of concept and Phase 2 as future work. Both are done: the generalized engine lives in `backend/sync/` (`engine.ts`/`store.ts`/`events.ts`/`registry.ts`), driven by per-table config in `backend/sync/tables/`. This section needs to describe that design instead.

Originally scoped around PowerSync; superseded by a custom sync engine, already proven end-to-end in the `synced-pg` "todos" proof of concept:

- **Client**: PGlite (real Postgres compiled to WASM) running in the browser as the local-first store.
- **Transport**: a bidirectional Encore `streamInOut` (WebSocket) per collection.
- **Server**: Postgres via Drizzle, with `LISTEN/NOTIFY` used to push changes to connected clients in realtime.
- **Conflict resolution**:
  - Create: no conflict, out-of-order accepted (rows are content-addressed by UUID).
  - Update: per-record last-write-wins, using an `op_time` column.
  - Delete: per-record last-write-wins via a `deleted` boolean (can be un-deleted if a later update supersedes the delete).
- **Sync protocol**: on connect, the client sends its `lastOnline` timestamp; the server returns every row with `op_time >= lastOnline` (or, on first-ever connect, every non-deleted row). From then on, both directions stream incrementally. An echo-suppression map on the server prevents a client's own writes from being redundantly pushed back to it.
- **Permissions**: enforced server-side per collection before any row is read or written (`canCollection` in the PoC).

**What's proven vs. what's still needed**: the PoC hardcodes this pattern to a single `todos` table with a single collection concept. For the wallet — and for future apps sharing this core (see `what-to-do.md`'s "suite of E2EE tools") — this needs generalizing into a sync mechanism that works across N tables (accounts, transactions, tags, wallets, ...) driven by schema rather than one hand-written controller per table. This is Phase 2 of the roadmap.

## Idempotent materialization: don't sync a projection

Planned payments (`planned` + `plannedEntry`) need upcoming occurrences to convert into concrete rows without network coordination — multiple offline devices can independently decide "this occurrence should exist" — while avoiding a race where a device that hasn't synced yet clobbers a real decision made elsewhere. The design below avoids the race entirely rather than working around it, and is recorded here ahead of building the client-side materialization logic (Phase 4).

**An unreviewed occurrence is never written.** Expanding `planned.recurrenceRule` against a date range is a pure computation — every device gets the same answer, and there's nothing to disagree about until a user acts on one. So upcoming occurrences are a client-side projection only: computed on demand for display, never inserted into the local synced database. A `plannedEntry` row only gets created at the moment the user actually dismisses or approves one. This removes the write path that would otherwise cause a problem: since every `plannedEntry` row that ever exists represents a real, deliberate action, a plain real `op_time = now` on it is always correct — there's no "device silently recomputed a default and it happened to look newer" case to guard against, because nothing gets written passively in the first place. (An earlier version of this note proposed a sentinel `op_time` for passively-regenerated rows instead; that approach worked but was solving a problem this design doesn't have, so it's been dropped in favor of not creating the write in the first place.)

**Deterministic IDs, kept for a narrower reason.** Even with nothing written passively, the same occurrence can still be acted on independently on two offline devices before either syncs — e.g. dismissed on both, neither aware of the other. Both are genuine actions, so ordinary last-write-wins between them is a correct outcome regardless of id scheme; determinism just makes that resolve to one row instead of two duplicate "dismissed" rows. Computed client-side as a name-based UUID (RFC 4122 UUIDv5): `id = uuidv5(planned.id, "<domain>:" + occurrenceDateISOString)`, where `<domain>` (`"entry"`, `"record"`) keeps a `plannedEntry` and the `record` it produces from colliding on the same id despite deriving from the same occurrence. No schema change — `id` columns are already plain `uuid`; determinism is purely which value the client supplies at insert time.

**Side benefit:** no generation horizon to pick, and no stored rows for occurrences nobody has looked at yet — only ones someone actually decided about.

**Open question, not decided:** if a `record`'s existence (matched by its deterministic id) is itself proof an occurrence was approved, does `plannedEntry` need an `approved` column at all, or only ever need to track dismissals? Left for whoever builds the materialization logic.

**Out of scope of this note:** two *conflicting* real actions on the same occurrence (e.g. approved on one device, dismissed on another, both offline) is a genuine concurrent edit — ordinary last-write-wins is the expected, correct resolution, not a bug to fix here.

## Encryption layer

See `security-whitepaper.md` and `access-control.md`. In short: rows are envelope-encrypted client-side before being queued for sync, and decrypted client-side after pull, so the server (and the sync engine above) only ever handles ciphertext plus the non-sensitive columns needed to route/order/permission it (`id`, `op_time`, `deleted`, `collection_id`/`wallet_id`).

## Infrastructure

- **Backend**: Encore (TypeScript), deployed as a Docker image.
- **Frontend**: Nuxt, statically generated and embedded into the backend's Docker image as an SPA (see `backend/spa`).
- **Hosting**: Jelastic (Infomaniak). A dev environment (`wallet-dev`, `dev.wallet.naito.one`) is already provisioned and wired into CI (`.github/workflows/build-push-deploy.yml`); production still needs its own environment.
- **Database**: Postgres (Neon was considered as a managed option; not yet decided for production).

## Future: double-entry pivot (v2, not v1)

`reflexion-partie-double.md` proposes replacing transfers, planned/scheduled payments, goals/savings, and categories-as-a-separate-concept with a single unified double-entry bookkeeping model, where all of those become "accounts" and every entry can have multiple debit/credit lines (e.g. a salary split between spending money and a vacation fund in one entry). This is a data-model-wide change and is intentionally deferred until after v1 ships on the proven `wallet-spa` model, to avoid a second migration compounding the current one.
