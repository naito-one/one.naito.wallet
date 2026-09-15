# Architecture

How the system is put together: the data model, the synchronisation engine that moves it between devices, and the infrastructure it runs on. The cryptographic design that wraps all of it is in `security-whitepaper.md`; the reasoning behind individual choices is in `decisions.md`.

## Shape of the system

Naito Wallet is local-first. The authoritative copy of a user's data lives on their own device in PGlite — real Postgres compiled to WebAssembly — and every read and write in the application goes to that local database. Nothing blocks on the network.

The server exists to move rows between devices. It holds a Postgres database of the same rows in encrypted form, and pushes changes to whichever clients are connected and authorised. It is not a source of truth and it is not on the critical path of any user action; a client that never connects works indefinitely.

```
┌─ device ──────────────┐                   ┌─ server ─────────────┐
│  UI (Nuxt)            │                   │                      │
│    ↕                  │                   │  Encore (TypeScript) │
│  local PGlite (plain) │  ← WebSocket →    │    ↕                 │
│    ↕                  │    ciphertext     │  Postgres (cipher)   │
│  encrypt / decrypt    │                   │    LISTEN / NOTIFY   │
└───────────────────────┘                   └──────────────────────┘
```

## Data model

Defined twice, as the same tables in two forms. `frontend/app/db/schema.ts` is the client's plaintext schema, and is what this section describes. `backend/db/schema.ts` is the server's, holding the same rows with their values sealed — see [What encryption changes](#what-encryption-changes-and-what-it-doesnt) below. The model is the one proven in the `wallet-spa` prototype, ported with proper timestamps and exact numerics.

**`wallet`** is the top of the hierarchy and the unit of both sharing and encryption. Everything else belongs, directly or indirectly, to exactly one wallet.

**`account`** — a real account the user holds, physical (cash) or virtual (bank, PayPal). Carries a name, colour and currency.

**`category`** — hierarchical, through `category_id` naming a parent category. Like a transfer's link, below, that column is deliberately not a foreign key; a category whose parent the client does not hold is treated as top-level. A category may carry a `key`: a stable identifier for the default categories every wallet gets, such as `transfers` and `adjustments`. Anything that needs to recognise a specific category — excluding transfers from statistics, protecting a category from deletion — keys off `key` and never off `name`, since names are user-editable and translatable.

**`label`** — flat tags, attached to records and planned payments through the `record_label` and `planned_label` join tables.

**`debt`** — money owed to or by someone. Carries `closed`, which is stored because it can be set independently of the balance, for instance when writing off a remainder.

**`record`** — a transaction. Belongs to an account and a category, and may reference a debt, a planned payment, or another record. The self-reference is how transfers work: a transfer is two records naming each other through `transfer_id`. That column is deliberately not a foreign key, so that both halves can be written together; the client deletes both halves together, and treats a link whose target it does not hold as no link.

**`planned`** — a recurring or one-time future payment, with a start date and an optional recurrence rule. **`planned_entry`** records a user's decision about one occurrence of it.

**`users`**, **`wallet_access`** and **`known_user`** hold the identity and sharing material from `security-whitepaper.md`. `users` carries each user's salt, published keys and self-signature from registration (Section 5.2); it is never synchronised and exists only in the server schema. `wallet_access` is the signed, encrypted grant of one user's access to one wallet (Section 8.1): the KEM ciphertext and wrapped domain key, the access level, and the signature over the grant. It is identical in both schemas, since the client stores the domain key wrapped, exactly as received. `known_user` is one entry in a user's known-users list (Section 7.3): the peer's user id, the signing key and account suite they were verified with, a nickname and the verification date. The client holds those in plaintext; the server holds only the row's id and its owner, with the rest sealed into `payload` under a key derived from the owner's master key.

`wallet_access` and `known_user` are synchronised with a user as their domain rather than a wallet — `known_user` with its owner, `wallet_access` once with each party to the grant — and stored in the local database like every other synchronised table. While connected, the live stream keeps them current. Everything that acts on them — unwrapping a domain key to seal an upload, sharing, unsharing — needs the server anyway, so it happens while connected and after the initial sync, when the local copy is known to be up to date.

### Balances are computed, never stored

No table has a `balance` column. An account's balance is `SUM(record.value) WHERE account_id = X AND datetime <= asOf AND NOT deleted`, evaluated live on the client; a debt's balance is the same sum over its records. A partial index on `(account_id, datetime)` in the client schema backs the query. The server has no such index, since both `value` and `datetime` are sealed there.

This is deliberate and is the fix for the prototype's least reliable behaviour. `wallet-spa` cached balances and monthly aggregates in CouchDB and kept them updated incrementally, which drifted out of agreement with the underlying records often enough to be a standing bug. Incremental cache maintenance is harder still under last-write-wins synchronisation, where a row can arrive late and change a total that was already computed. Running a real Postgres on the client makes the aggregate cheap enough that there is no reason to cache it.

Setting an opening balance is therefore not a special field but an ordinary record under the protected `adjustments` category, and so is correcting a divergence from a real-world statement. One mechanism replaces three.

### Foreign key behaviour

Every foreign key in the server schema has an explicit `ON DELETE` rule, chosen per relationship rather than by default. Ordinary deletion in the application is soft — the `deleted` flag — so these fire only on genuine physical deletion, principally when erasing a user entirely.

Structural ownership cascades: deleting a wallet removes its accounts, categories, labels, debts and planned payments; deleting an account removes its records. References that are annotations rather than ownership — a record's link to a debt or to the planned payment that produced it — are nulled instead, so the record survives.

The client schema declares no constraint beyond primary keys — no foreign keys and no unique constraints — so that a stream can store what it delivers before the rows it references, or without them (see [Client](#client) below). Nothing cascades locally: physically deleting a wallet from a device, such as forgetting one whose grant was dropped, has to delete its tables' rows itself.

### What encryption changes, and what it doesn't

This applies to `wallet` and everything under it. `users` and `wallet_access` hold key material directly and have nothing to seal, and `known_user`, as described above, is sealed under its owner's own key rather than a wallet's.

The schema for `wallet` and its children, above, is the client's. On the server, the _structure_ survives intact and only the _values_ are sealed: identifiers, foreign keys, `op_time` and `deleted` stay in plaintext columns, and every other column of the client's row — names, amounts, dates, colours, descriptions, a category's `key` — is serialised into a single encrypted `payload`, beside a plaintext `cipherSuite` naming the suite it was sealed under. `planned_label` and `record_label` hold nothing but identifiers, so they have no payload at all.

Anything that depends on a sealed value is the client's alone: the uniqueness of a category's `key` within its wallet, which the application keeps since no constraint can, and the balance index above.

The server therefore remains an ordinary relational database. Foreign key constraints, cascading deletes and the `ON DELETE` rules described above all work server-side exactly as written, rather than becoming integrity the client has to maintain by itself across devices that may be offline and disagreeing. The cost is that the server sees the relational graph; the reasoning behind accepting that is in `security-whitepaper.md`.

## Sync engine

Implemented in `backend/sync/`, with the client's half in `frontend/app/sync/`. Generic on both sides: one engine drives every table, with per-table configuration rather than a hand-written controller each.

### Registration

A table joins the engine by calling `defineSyncTable` from a file under `sync/tables/`, giving a `name`, the Drizzle table and the four columns the engine needs: `id`, `opTime`, `deleted`, and `domain` — the column that scopes both permission checks and change notifications. The name is what the client gives in its handshake, and must be unique across registrations. Every table is registered under its SQL name, except `wallet_access`, which is registered twice with different domains (see below).

Registration resolves each column to its JavaScript property name once, so the engine never guesses property names at runtime, and derives the Postgres `NOTIFY` channel from the table's real SQL name, so every registration of one table listens on the same channel.

### Reaching the domain

`domain` does not have to be a column on the table being registered. A table whose wallet is further away names the column wherever it actually lives and supplies `joinDomain`, which adds the joins that reach it onto a select already scoped to the table. `account`, `category`, `label` and `debt` name their own `wallet_id` and need no join; `record` and `planned` join through `account`; `planned_entry`, `planned_label` and `record_label` join through `planned` or `record` and then `account`.

Two tables are scoped to a user rather than a wallet, which the same mechanism expresses. `wallet` takes `wallet_access.user_id` as its domain and joins through `wallet_access`, so connecting with your own user id syncs the wallets you have been granted. A grant is dropped by setting its `deleted` like any other row, after which it no longer opens the streams of the wallet's own tables, and the `wallet` stream stops delivering the wallet through the registration's `visible` condition, which leaves out a dropped grant beside the join. Since access is checked at the handshake, every stream checks `canAccess` again before a live push, and ends with `permission_denied` once it fails. `known_user` takes its own owner column directly.

`wallet_access` is registered once for each party to a grant, and the issuer of a grant is the one who manages it:

- **`wallet_access_held`** takes the grantee, `user_id`, as its domain: the grants you hold, your own wallets and the ones shared with you alike. The only grant you can create there is one to yourself on a wallet that has never had a grant, which is how creating a wallet works, and the only change you can make to an existing one is dropping it.
- **`wallet_access_issued`** takes the grantor, `granted_by`, as its domain: the grants you issued, the one you gave yourself when claiming a wallet included. Sharing a wallet, unsharing it and rotating its key are all writes there. Every write needs you to hold the wallet it names with write access, so a wallet has to be claimed before it can be shared, and the grantor is always recorded as you.

The queries select the registered table's own columns explicitly rather than everything, so a join never nests the result under a table name and the engine always reads rows flat.

### Protecting foreign keys on write

Overwriting the domain column is not enough once a table reaches its wallet through a relation: a client could leave the domain alone and move the row by pointing a foreign key at a record in a wallet it does not hold. Every registered table therefore supplies `protect`, which is given the incoming row and, for an update, the last valid version of it.

`protect` checks each foreign key against the connection's domain through the helpers in `sync/tables/access.ts`. A value pointing outside the domain is silently replaced with the one the row had before; when there is no previous row to fall back on, the write is rejected outright. Supplying the function is mandatory even where there is nothing to overwrite, so that every table has made the decision explicitly.

The two references into a table's own rows — `record.transfer_id` and `category.category_id` — are left unchecked. The row they name may arrive in the same batch and not be stored yet when the check would run, and a link into another wallet reveals nothing, since the row it names is never delivered to anyone who could not already read it.

### Access levels

A grant's `access_level` is the one access decision the server makes (whitepaper Section 8.2). Every registration supplies `canWrite` beside `canAccess`, and the engine checks it on every incoming batch, since a level can change while a stream is open. A wallet-scoped table needs a `write` grant on the connection's wallet. `wallet` and `wallet_access_issued` are scoped to the user, so their `protect` checks the wallet each row names instead: renaming a wallet and issuing a grant on it both need write access. A read-only user still connects and reads as usual, and a write they send ends the stream with `permission_denied`.

### Protocol

One bidirectional WebSocket (`api.streamInOut`) per registration, at `/api/sync`. On connect the client names the registration and domain; the server checks access through the registration's `canAccess` and ends the stream at once if it fails (see Errors below).

The handshake also carries the latest `synced_at` the client has received on that stream. Every server row has one: when the server last stored it, by the server's own clock, set by trigger whatever the client sends. The server replies with every row in that domain stored since a minute before that timestamp, or with every non-deleted row on a first-ever connection, in one message marked `initial` — sent even when empty, so the client can tell its initial sync is complete. The minute covers a row stamped before a disconnection but committed after it, which neither the initial sync nor the live listener would otherwise see. From then on both directions stream incrementally for as long as the connection is held.

A batch the client sends may carry an identifier, which the server returns as `ack` once the batch is stored, or its rows dropped for belonging to another domain. The client's engine gives every batch one, since the acknowledgement is what takes its rows off the outbox (see [Client](#client) below).

Rows travel as JSON, since Encore sends and receives nothing else, so binary columns — `payload` and the key material in `wallet_access` — are base64 strings on the wire. The server schema's `bytea` type converts at the database boundary, so everything above it handles base64. Timestamps arrive as ISO strings for the same reason, and the engine parses every timestamp column of an incoming row back into a date before anything else reads it.

Conflicts resolve by last-write-wins on `op_time`. Creates never conflict, since identifiers are client-generated UUIDs. Deletes are ordinary updates setting `deleted`, so a later edit can resurrect a row — which is what makes deletion converge without tombstone bookkeeping.

Two things guard the domain boundary on writes: rows naming an identifier that already exists outside the connection's domain are rejected — for a wallet held through several grants, outside every one of them — and every incoming row goes through the table's `protect` before it is stored, so a client cannot write into a wallet it did not connect for.

An echo map suppresses pushing a client's own writes back to it, while still delivering a genuinely later change to the same row from elsewhere.

### Errors

Any error ends the stream. The server sends one last message carrying `error`, with a `code` from Encore's error vocabulary and a message, then closes it. Encore does neither by itself when a stream handler throws, which would leave the client waiting forever on an `initial` or an `ack`. `permission_denied` means the domain was refused, the user may only read it, or a row could not be protected, `invalid_argument` that a row could not be read, and `internal` anything else, without details.

A live push that fails ends the stream the same way rather than being skipped, since the change it carried would never be sent again. A client that reconnects with its cursor receives it in the incremental sync.

### Rows a stream cannot push

A stream is notified of changes to its own table only, and its incremental sync compares its own table's `op_time`. A row that enters a domain through a change to the table its join runs through, without changing itself, is therefore delivered by neither.

Only `wallet` is exposed to this. It joins through `wallet_access`, so a new grant brings a wallet into the grantee's domain while the wallet row stays as it was. Every other join runs along foreign keys that `protect` keeps inside one wallet, so those rows cannot change domain without changing themselves.

The grant itself reaches the grantee on their `wallet_access_held` stream, live or in the incremental sync on their next connection. The client then fetches the wallets it names from `GET /api/wallets?ids=…`, served by the `wallets` service. That query goes through the `wallet` table's sync registration, so it is scoped exactly like the stream and returns rows in the same shape, applied with the same upsert. The wallet's own tables need nothing of the kind: the client opens their streams for the new wallet with no cursor, and the initial sync delivers everything.

### Client

The application reads and writes its local database with ordinary queries and nothing else. The engine in `frontend/app/sync/` moves the changes in both directions.

`registry.ts` mirrors every server registration: its name, the same domain column and joins against the client schema, whether its stream is opened with the user's id or a wallet's, which columns the server keeps in plaintext, and a dependency level. `codec.ts` converts rows between the two schemas: identifiers, foreign keys and sync metadata travel as they are, and every other value is serialised and sealed into `payload` under the current `cipherSuite` (`frontend/app/lib/crypto/`, `docs/security-whitepaper.md` Section 6.3), dates as ISO strings and binary as base64. Sealing looks up the key to seal or open a row under in `frontend/app/lib/session.ts` — the wallet's domain key for a wallet-scoped table, the current user's known-user key for `known_user`. A wallet's domain key is held from the moment this device creates it, and otherwise comes from the user's grant on it. The engine unwraps every held grant stored locally when it starts, and every one `wallet_access_held` delivers before it counts that stream's initial sync as complete or fetches the wallets they name; a dropped grant forgets its key. A grant the user issued to themselves is verified against the signing key derived from their own password, and any other against the key the user's known-users entry for its granter recorded. One from someone not verified yet stays unreadable, and is unwrapped again once `known_user` delivers their entry. A row that cannot be opened is skipped and logged, and its stream's cursor still moves past it, so a stream whose rows are sealed under a domain key opens only once that key is held. The `wallet` stream, which spans every held wallet, waits for the initial sync of both the held grants and the known users instead. A wallet-scoped upload whose key is missing stays queued in the outbox.

**Local writes.** Triggers on every synced table, from `frontend/app/db/migrations/0003_sync_outbox.sql`, stamp `op_time` on each local insert and update and queue the row in `sync_outbox`, so the application never sets `op_time` or tracks what it changed. A local update takes the later of the local clock and the stored `op_time` plus a millisecond, so an edit supersedes the version it was made on even when that version came from a device whose clock runs ahead. Stamps are truncated to milliseconds, which is what a JavaScript `Date` holds, so an acknowledged version can be matched exactly.

Received rows are applied with a plain upsert, in a transaction that sets `nt1.remote`. Under it the triggers apply last-write-wins instead of stamping, and a received row that replaces a queued one takes it off the outbox, since the local version has lost.

**Which streams are open.** A page declares the tables it shows in its route meta, `definePageMeta({ sync: ['account', 'record'] })`, and wallet tables are opened for the route's `walletId` parameter. On every navigation the engine diffs what the new route needs against what is open: streams both routes need stay open, the others close, and missing ones open. `wallet_access_held` and `known_user` are open whenever a user is logged in. Beyond those, the engine opens whatever streams the outbox needs, whichever page made the write, and closes them once nothing is left to upload. `settle` holds a given set of streams open until each has completed its initial sync and uploaded its queue, for an operation that needs the local copy complete, such as changing the password. A dropped stream reconnects with exponential backoff up to 30 seconds; one whose handshake was refused waits until the held grants change.

**Downloads** are stored as they arrive, in any order, since the client schema has no constraint for them to break. Each stream keeps its own cursor in `sync_cursor`, the latest `synced_at` it received, so it resumes where it stopped however long it stayed closed. A row that cannot be read is skipped and reported. A message that fails to store closes the stream without moving its cursor, so it arrives again on reconnection.

The application treats a row whose parent is not stored as it treats a parent category or a transfer link whose target is missing: as absent. Nothing cascades, so deleting a category or a transfer means setting `deleted` on its children or on both halves as well.

**Uploads** follow dependency levels, since the server's foreign keys refuse a child before its parent:

1. `wallet`, `known_user`
2. `wallet_access_held`
3. `wallet_access_issued`, `account`, `category`, `label`
4. `debt`, `planned`
5. `planned_entry`, `planned_label`
6. `record`
7. `record_label`

A wallet's rows at one level are sent only once none of that wallet's rows at a lower level are waiting. They go in batches of up to 200, each awaited until acknowledged and then taken off the outbox, unless the row changed again meanwhile. A wallet's own streams open only once the server holds the grant claiming it, since their handshake is refused until then. Rows of one table go in any order: `category.category_id` and `record.transfer_id` are not foreign keys on the server either.

A batch the server refuses ends the stream. Its rows are then sent one at a time, and a row refused on its own is dropped from the outbox and reported, so one bad row cannot hold back everything queued behind it.

**Newly granted wallets.** Whenever the held grants or the known users change, or their streams reconnect, the engine fetches from `GET /api/wallets` every wallet it holds the key of but does not store (see Rows a stream cannot push above). That wallet's own streams then open with no cursor, and their initial sync delivers everything. Deleting a wallet the user can write to marks it deleted for every holder. Leaving one the user can only read drops their grant, forgets its key, and removes the wallet from the device alone, since the server refuses a read-only user's write to it. Either way, everything in the wallet is removed from the device, children before parents since they reach it through them, along with its streams' cursors. Granted access again, the user is missing the wallet locally and fetches it like any newly granted one, and its streams start over with no cursor.

The tests in `frontend/app/sync/engine.test.ts` run the real engine against an in-memory PGlite with the app's migrations and a fake server.

### Change notification

Every synchronised table carries four triggers on the server, generated by PL/pgSQL loops over a table name array in `backend/db/migrations/0001_triggers.sql` and `0004_synced_at.sql`. A table added to the engine later gets the same loops in a new migration, rather than an edit to one already applied. `replace_if_newer` enforces last-write-wins at the database level, discarding an update whose `op_time` is older than the stored row's and stamping `synced_at` on one it accepts; `stamp_synced_at` stamps it on insert. The other two publish the affected identifiers to a per-table `NOTIFY` channel on change, once per statement. The engine subscribes lazily: a channel is listened to on first use rather than from a hardcoded list.

A `NOTIFY` payload must stay under 8000 bytes, which a statement touching about 200 rows would exceed. The store therefore writes an incoming batch in statements of at most 100 rows, inside one transaction, so the batch is still stored or refused as a whole. Each statement publishes its own notification, and each notification becomes its own live push, so a large batch reaches other clients as several messages. The client's side of the protocol is unaffected: it may send a batch of any size.

The client schema has its own triggers on every table, generated the same way in `frontend/app/db/migrations/0001_triggers.sql` and `0003_sync_outbox.sql`, and described under [Client](#client) above. It has no notification trigger: the engine watches `sync_outbox` with a PGlite live query, the mechanism the interface already uses to follow the database.

### Testability

The engine's dependencies are injected as two interfaces — `SyncStore` for storage and `SyncEvents` for change notification — so `engine.ts` imports neither the database nor the Encore runtime. The real implementations live in `store.ts` and `events.ts` and are assembled only in the controller.

This is what lets the test suite run the real engine against in-memory fakes, with no Postgres and no Encore, covering access rejection, last-write-wins in both directions, live push, echo suppression, and both domain-boundary attacks. It also required a plain `SyncPermissionError` in place of Encore's `APIError`, which cannot even be imported without the native runtime; the controller translates it at the boundary.

## Materialising planned payments

Planned payments need upcoming occurrences to become concrete rows without network coordination, since several offline devices may independently decide an occurrence should exist.

**An unreviewed occurrence is never written.** Expanding a recurrence rule over a date range is a pure computation — every device gets the same answer, and there is nothing to disagree about until someone acts. Upcoming occurrences are therefore a client-side projection: computed for display, never inserted. A `planned_entry` row is created only when the user actually approves or dismisses one.

This removes the problem rather than managing it. Because every row that exists represents a deliberate action, an ordinary `op_time` of now is always correct on it; there is no case of a device passively regenerating a default and overwriting a real decision, because nothing is written passively.

**Identifiers are deterministic anyway,** for a narrower reason: the same occurrence can still be acted on independently on two offline devices before either syncs. Both are genuine actions, so last-write-wins between them is correct regardless — determinism just makes it resolve to one row rather than two duplicates. The client computes `uuidv5(planned.id, "<domain>:" + occurrenceDateISO)`, where `<domain>` is `entry` or `record` so that an entry and the record it produces do not collide. No schema change: identifier columns are already plain UUIDs, and determinism is only a matter of which value the client supplies.

Two _conflicting_ real actions on one occurrence — approved on one device, dismissed on another — is an ordinary concurrent edit, and last-write-wins is the expected resolution rather than a problem to solve here.

## Accounts and sessions

`backend/users` registers accounts and answers the salt lookup, `backend/sessions` logs in and out, and `backend/auth` resolves the session behind every authenticated request. What the client derives and sends is Section 5 of `security-whitepaper.md`.

- `POST /api/users` registers an account from its username, salt, `AK`, public keys and self-signature, and logs it in. The account is usable immediately.
- `GET /api/users/:username/salt` returns the salt and the account's `cipherSuite` to derive `AK` with. An unknown username gets a decoy instead, HMAC-SHA256 of the username under the `DecoySaltKey` secret beside the suite a new account would register under, so the answer does not reveal whether an account exists.
- `GET /api/users/:id/keys` returns a user's published keys (Section 7.1) to anyone. They are the server's word until the client checks them against a greeting link or a known-users entry.
- `PUT /api/users/current/keys` replaces the account's salt, `AK` and published keys after a password change, stores the grants it issued and its known-users list rewritten under them in the same transaction, and ends every other session. It takes the current `AK` beside the token. See `decisions.md`.
- `POST /api/sessions` logs in with the username and `AK`. An unknown username is verified against a dummy hash, so the timing does not reveal it either.
- `DELETE /api/sessions/current` logs out the session making the call.

Registration and login both return `{ token, userId }`. The client sends the token as `Authorization: Bearer <token>` on every authenticated call, the sync WebSocket included, where Encore's generated client carries it in the connection's subprotocol. The server stores only a hash of it in the `session` table, and a session expires after 30 days without use. See `decisions.md`.

On the client, `frontend/app/lib/session.ts` is the one place holding who is logged in and every key they hold: the token, user id and username in local storage beside the salt, suite and `PK_S` needed to unlock, and the account keys and unwrapped domain keys in memory only. It exposes the session as a computed ref, and every operation needing those keys — signing up, logging in and out, unlocking, claiming and sharing a wallet, creating and accepting greeting links, unwrapping the grants the user holds, changing the password — as a plain function. It never touches the local database: an operation producing rows returns them for the caller to store, and the sync plugin attaches what it needs to count pending changes and clear the database.

The keys don't survive a reload, so the session only counts as open once `unlock` derives them again from the password, which works offline. Logging out ends the session on the server, then forgets the token, every key and the local database on the device even if the server can't be reached. A session logged into without trusting the device is logged out the same way when its tab closes (see `decisions.md`).

A greeting link carries its fields in the URL fragment and opens `/greeting`, where the client checks it against `GET /api/users/:id/keys` and stores a `known_user` row. Sharing re-checks the peer's published keys against that row, then stores the signed grant in `wallet_access` like any other local write.

## Infrastructure

**Backend** — Encore (TypeScript), built as a Docker image. Migrations run on boot when `CLOUD_PROVIDER=jelastic` is set.

**Frontend** — Nuxt, statically generated and embedded into the backend image as an SPA, served by `backend/spa`.

**Hosting** — Jelastic (Infomaniak), with `dev` and `prod` environments driven from branches of the same name by `.github/workflows/build-push-deploy.yml`. Setting up a new environment is not automated; see `deployment.md`.

**Database** — Postgres, one instance per environment, created and configured by hand per `deployment.md`.

## Where the frontend stands

`frontend/app/db/` holds the plaintext schema and its migrations, bundled into `export.json` and applied to PGlite at startup, and `frontend/app/sync/` the client half of the sync engine. The home page lists, creates, renames, deletes and shares wallets through it. The login and signup pages open a session through `frontend/app/lib/session.ts` (see Accounts and sessions), and the engine runs while one is open. Known users and greeting links have their own page, the greeting link its landing page, and changing the password the account page, all minimal. Domain key rotation and the port of `wallet-spa`'s interface are outstanding — see `roadmap.md`.

`wallet-spa`'s PouchDB layer does not carry over; PGlite is a different storage engine entirely and the data access has to be rebuilt. Its Vue components, forms, stores and translations should transfer with moderate rework, being a Vue SPA to Nuxt move rather than a rewrite.

## Future: double-entry bookkeeping

A unified double-entry model would replace transfers, planned payments, savings goals, categories and debts with a single concept, where every entry has multiple debit and credit lines — a salary split between spending money and a holiday fund becomes one entry rather than several linked ones. It is a better model. It is deferred to v2 so that v1 does not migrate the data model twice before anything ships. See `decisions.md`.
