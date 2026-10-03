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

**`wallets`** is the top of the hierarchy and the unit of both sharing and encryption. Everything else belongs, directly or indirectly, to exactly one wallet.

**`accounts`** — a real account the user holds, physical (cash) or virtual (bank, PayPal). Carries a name, colour and currency.

**`categories`** — hierarchical, through `category_id` naming a parent category. Like a transfer's link, below, that column is deliberately not a foreign key; a category whose parent the client does not hold is treated as top-level. A category may carry a `key`: a stable identifier for the default categories every wallet gets, such as `transfers` and `adjustments`. Anything that needs to recognise a specific category — excluding transfers from statistics, protecting a category from deletion — keys off `key` and never off `name`, since names are user-editable and translatable.

**`labels`** — flat tags, attached to records and planned payments through the `record_labels` and `planned_labels` join tables.

**`debts`** — money owed to or by someone. Carries `closed`, which is stored because it can be set independently of the balance, for instance when writing off a remainder.

**`records`** — a transaction. Belongs to an account and a category, and may reference a debt, a planned payment, or another record. The self-reference is how transfers work: a transfer is two records naming each other through `transfer_id`. That column is deliberately not a foreign key, so that both halves can be written together; the client deletes both halves together, and treats a link whose target it does not hold as no link.

**`planned`** — a recurring or one-time future payment, with a start date and an optional recurrence rule. **`planned_entries`** records a user's decision about one occurrence of it.

**`users`**, **`wallet_grants`** and **`known_users`** hold the identity and sharing material from `security-whitepaper.md`. `users` carries each user's salt, published keys and self-signature from registration (Section 5.2); it is never synchronised and exists only in the server schema. `wallet_grants` is the signed, encrypted grant of one user's access to one wallet (Section 8.1): the KEM ciphertext and wrapped domain key, the access level, and the signature over the grant. It is identical in both schemas, since the client stores the domain key wrapped, exactly as received. `known_users` is one entry in a user's known-users list (Section 7.3): the peer's user id, the signing key and account suite they were verified with, a nickname, the verification date and a version. The client holds those in plaintext; the server holds only the row's id and its owner, with the rest sealed into `payload` under a key derived from the owner's master key.

Two tables track a rotation (Section 8.3) and are never synchronised. The server's `wallet_rotations` is the rotation flag: one row per wallet being rotated, naming the session doing it. The client's `key_rotations` holds each rotation this device started, with the new domain key and how far it got, so it resumes after a restart. Beside them, `wallets.rotating` mirrors whether a flag row exists, and the client's own `wallet_rotations` records the wallets the server reported as rotating, so a session learns of a rotation without opening any of the wallet's streams.

`wallet_grants` and `known_users` are synchronised with a user as their domain rather than a wallet — `known_users` with its owner, `wallet_grants` once with each party to the grant — and stored in the local database like every other synchronised table. While connected, the live stream keeps them current. Everything that acts on them — unwrapping a domain key to seal an upload, sharing, unsharing — needs the server anyway, so it happens while connected and after the initial sync, when the local copy is known to be up to date.

### Balances are computed, never stored

No table has a `balance` column. An account's balance is `SUM(record.value) WHERE account_id = X AND datetime <= asOf AND NOT deleted`, evaluated live on the client; a debt's balance is the same sum over its records. A partial index on `(account_id, datetime)` in the client schema backs the query. The server has no such index, since both `value` and `datetime` are sealed there.

This is deliberate and is the fix for the prototype's least reliable behaviour. `wallet-spa` cached balances and monthly aggregates in CouchDB and kept them updated incrementally, which drifted out of agreement with the underlying records often enough to be a standing bug. Incremental cache maintenance is harder still under last-write-wins synchronisation, where a row can arrive late and change a total that was already computed. Running a real Postgres on the client makes the aggregate cheap enough that there is no reason to cache it.

Setting an opening balance is therefore not a special field but an ordinary record under the protected `adjustments` category, and so is correcting a divergence from a real-world statement. One mechanism replaces three.

### Foreign key behaviour

Every foreign key in the server schema has an explicit `ON DELETE` rule, chosen per relationship rather than by default. Ordinary deletion in the application is soft — the `deleted` flag — so these fire only on genuine physical deletion, principally when erasing a user entirely.

Structural ownership cascades: deleting a wallet removes its accounts, categories, labels, debts and planned payments; deleting an account removes its records. References that are annotations rather than ownership — a record's link to a debt or to the planned payment that produced it — are nulled instead, so the record survives.

The client schema declares no constraint beyond primary keys — no foreign keys and no unique constraints — so that a stream can store what it delivers before the rows it references, or without them (see [Client](#client) below). Nothing cascades locally: physically deleting a wallet from a device, such as forgetting one whose grant was dropped, has to delete its tables' rows itself.

### What encryption changes, and what it doesn't

This applies to `wallets` and everything under it. `users` and `wallet_grants` hold key material directly and have nothing to seal, and `known_users`, as described above, is sealed under its owner's own key rather than a wallet's.

The schema for `wallets` and its children, above, is the client's. On the server, the _structure_ survives intact and only the _values_ are sealed: identifiers, foreign keys, `op_time` and `deleted` stay in plaintext columns, and every other column of the client's row — names, amounts, dates, colours, descriptions, a category's `key` — is serialised into a single encrypted `payload`, beside a plaintext `cipherSuite` naming the suite it was sealed under. `planned_labels` and `record_labels` hold nothing but identifiers, so their payload seals an empty value, which only carries the tag binding their foreign keys (whitepaper Section 6.3).

Anything that depends on a sealed value is the client's alone: the uniqueness of a category's `key` within its wallet, which the application keeps since no constraint can, and the balance index above.

The server therefore remains an ordinary relational database. Foreign key constraints, cascading deletes and the `ON DELETE` rules described above all work server-side exactly as written, rather than becoming integrity the client has to maintain by itself across devices that may be offline and disagreeing. The cost is that the server sees the relational graph; the reasoning behind accepting that is in `security-whitepaper.md`.

## Sync engine

Implemented in `backend/sync/`, with the client's half in `frontend/app/sync/`. Generic on both sides: one engine drives every table, with per-table configuration rather than a hand-written controller each.

### Registration

A table joins the engine by calling `defineSyncTable` from a file under `sync/tables/`, giving a `name`, the Drizzle table and the four columns the engine needs: `id`, `opTime`, `deleted`, and `domain` — the column that scopes both permission checks and change notifications. The name is what the client gives in its handshake, and must be unique across registrations. Every table is registered under its SQL name, except `wallet_grants`, which is registered twice with different domains (see below).

Registration resolves each column to its JavaScript property name once, so the engine never guesses property names at runtime, and derives the Postgres `NOTIFY` channel from the table's real SQL name, so every registration of one table listens on the same channel.

### Reaching the domain

`domain` does not have to be a column on the table being registered. A table whose wallet is further away names the column wherever it actually lives and supplies `joinDomain`, which adds the joins that reach it onto a select already scoped to the table. `accounts`, `categories`, `labels` and `debts` name their own `wallet_id` and need no join; `records` and `planned` join through `accounts`; `planned_entries`, `planned_labels` and `record_labels` join through `planned` or `records` and then `accounts`.

Two tables are scoped to a user rather than a wallet, which the same mechanism expresses. `wallets` takes `wallet_grants.user_id` as its domain and joins through `wallet_grants`, so connecting with your own user id syncs the wallets you have been granted. A grant is dropped by setting its `deleted` like any other row, after which it no longer opens the streams of the wallet's own tables, and the `wallets` stream stops delivering the wallet through the registration's `visible` condition, which leaves out a dropped grant beside the join. That condition also leaves out a deleted wallet, unless the grant it joins through is one the user issued to themselves, so the owner deleting a wallet reaches every other holder as a dropped grant and nothing else (whitepaper Section 8.2). Since access is checked at the handshake, every stream checks `canAccess` again before a live push, and ends with `permission_denied` once it fails. `known_users` takes its own owner column directly.

`wallet_grants` is registered once for each party to a grant, and the issuer of a grant is the one who manages it:

- **`wallet_grants_held`** takes the grantee, `user_id`, as its domain: the grants you hold, your own wallets and the ones shared with you alike. The only grant you can create there is one to yourself on a wallet that has never had a grant, which is how creating a wallet works. The only change you can make to a grant someone else issued is dropping it. A grant you issued yourself is rewritten there like on `wallet_grants_issued`, since the client uploads it there, a rotation rewrapping your own grant included.
- **`wallet_grants_issued`** takes the grantor, `granted_by`, as its domain: the grants you issued, the one you gave yourself when claiming a wallet included. Sharing a wallet, unsharing it and rotating its key are all writes there. Every write needs you to hold the wallet it names with write access, so a wallet has to be claimed before it can be shared, and the grantor is always recorded as you. Dropping a grant you issued is the exception: an owner leaving a wallet drops their own grant before the ones they issued to others, and has no write access left by then.

The queries select the registered table's own columns explicitly rather than everything, so a join never nests the result under a table name and the engine always reads rows flat.

### Protecting foreign keys on write

Overwriting the domain column is not enough once a table reaches its wallet through a relation: a client could leave the domain alone and move the row by pointing a foreign key at a record in a wallet it does not hold. Every registered table therefore supplies `protect`, which is given the incoming row and, for an update, the last valid version of it.

`protect` checks each foreign key against the connection's domain through the helpers in `sync/tables/access.ts`. A value pointing outside the domain is silently replaced with the one the row had before; when there is no previous row to fall back on, the write is rejected outright. Supplying the function is mandatory even where there is nothing to overwrite, so that every table has made the decision explicitly.

The two references into a table's own rows — `records.transfer_id` and `categories.category_id` — are left unchecked. The row they name may arrive in the same batch and not be stored yet when the check would run, and a link into another wallet reveals nothing, since the row it names is never delivered to anyone who could not already read it.

### Access levels

A grant's `access_level` is the one access decision the server makes (whitepaper Section 8.2). Every registration supplies `canWrite` beside `canAccess`, and the engine checks it on every incoming batch, since a level can change while a stream is open. A wallet-scoped table needs a `write` grant on the connection's wallet. `wallets` and `wallet_grants_issued` are scoped to the user, so their `protect` checks the wallet each row names instead: renaming a wallet needs write access, and issuing or rewriting a grant needs the caller to own the wallet, with no other session holding its rotation flag. A rewrite keeps the grant's wallet and grantee. On `wallet_grants_held`, a grantee can drop a grant someone else issued them and nothing more: any other write to it, restoring a dropped one included, leaves the stored row as it is. A wallet row nobody holds yet can be created by anyone, since its claim follows it, but not overwritten. A read-only user still connects and reads as usual, and a write they send ends the stream with `permission_denied`. An owner's own grant is always stored as `write`, on either grant registration.

`acceptWrites` runs a batch's `canWrite`, every row's `protect` and the upsert in one transaction, and every access check reads through it. The caller's grant is read `FOR SHARE`, so it can't be dropped or downgraded before the batch is stored. `POST /api/wallets/:id/rotation` locks the wallet's grants `FOR UPDATE` before setting the flag, so it waits for writes already past their check, and writes arriving meanwhile wait for the flag and are refused.

Both checks take the caller's session as well as their user id, for the rotation flag. While a wallet has one, `canAccessWallet` and `canWriteWallet` refuse it to every session but the one it names, so its streams end with `unavailable` for everyone else. The owner deleting the wallet and anyone dropping a grant pass regardless, since leaving a wallet is not blocked by a rotation (whitepaper Section 8.3).

### Protocol

One bidirectional WebSocket (`api.streamInOut`) per registration, at `/api/sync`. On connect the client names the registration and domain; the server checks access through the registration's `canAccess` and ends the stream at once if it fails (see Errors below).

The handshake also carries the latest `synced_at` the client has received on that stream. Every server row has one: when the server last stored it, by the server's own clock, set by trigger whatever the client sends. The server replies with every row in that domain stored since a minute before that timestamp, or with every non-deleted row on a first-ever connection, in one message marked `initial` — sent even when empty, so the client can tell its initial sync is complete. The minute covers a row stamped before a disconnection but committed after it, which neither the initial sync nor the live listener would otherwise see. From then on both directions stream incrementally for as long as the connection is held.

A batch the client sends may carry an identifier, which the server returns as `ack` once the batch is stored, or its rows dropped for belonging to another domain. The client's engine gives every batch one, since the acknowledgement is what takes its rows off the outbox (see [Client](#client) below).

Rows travel as JSON, since Encore sends and receives nothing else, so binary columns — `payload` and the key material in `wallet_grants` — are base64 strings on the wire. The server schema's `bytea` type converts at the database boundary, so everything above it handles base64. Timestamps arrive as ISO strings for the same reason, and the engine parses every timestamp column of an incoming row back into a date before anything else reads it.

Conflicts resolve by last-write-wins on `op_time`. Creates never conflict, since identifiers are client-generated UUIDs. Deletes are ordinary updates setting `deleted`, so a later edit can resurrect a row — which is what makes deletion converge without tombstone bookkeeping.

Two things guard the domain boundary on writes: rows naming an identifier that already exists outside the connection's domain are rejected — for a wallet held through several grants, outside every one of them — and every incoming row goes through the table's `protect` before it is stored, so a client cannot write into a wallet it did not connect for.

A client's own writes are pushed back to it like any other change. The client ignores an echo by itself, since last-write-wins keeps its stored row and the acknowledgement already cleared its outbox entry.

A batch is refused with `invalid_argument` when a row's id isn't a UUID, its `op_time` is missing or doesn't parse, or its `deleted` isn't a boolean, and when a row breaks a unique or foreign-key constraint. A row whose `op_time` is more than five minutes ahead of the server's clock is refused with `out_of_range` (whitepaper Section 6.2). A grant whose `granted_at` is that far ahead is refused the same way, except when the write only drops it (whitepaper Section 8.1). Write access is checked first, so a read-only user gets `permission_denied` whatever the batch holds.

The auth data is read once, at the handshake, so the stream checks that its session still exists and hasn't expired before each live push, and inside the transaction storing each incoming batch, reading it `FOR SHARE` so ending the session waits for that batch. It ends with `unauthenticated` otherwise (whitepaper Section 3). The check is injected into the engine as `SyncDeps.sessionActive`, so the engine still imports no database.

### Errors

Any error ends the stream. The server sends one last message carrying `error`, with a `code` from Encore's error vocabulary and a message, then closes it. Encore does neither by itself when a stream handler throws, which would leave the client waiting forever on an `initial` or an `ack`. `permission_denied` means the domain was refused, the user may only read it, or a row could not be protected. `invalid_argument` means a row could not be read or broke a constraint, or the handshake named no registered table. `out_of_range` means a row was dated too far ahead of the server's clock. `unauthenticated` means the stream's session ended. `unavailable` means another session is rotating the wallet, and `not_found` that the wallet no longer exists, such as one hard deleted while a device was offline. `internal` is anything else, without details.

A live push that fails ends the stream the same way rather than being skipped, since the change it carried would never be sent again. A client that reconnects with its cursor receives it in the incremental sync.

### Rows a stream cannot push

A stream is notified of changes to its own table only, and its incremental sync compares its own table's `op_time`. A row that enters a domain through a change to the table its join runs through, without changing itself, is therefore delivered by neither. A row that leaves a domain that way is left out of every push while it is out, so the changes made to it meanwhile are delivered by neither when it comes back.

Only `wallets` is exposed to this. It joins through `wallet_grants`, so a new grant brings a wallet into the grantee's domain while the wallet row stays as it was. Every other join runs along foreign keys that `protect` keeps inside one wallet, so those rows cannot change domain without changing themselves.

Both cases reach the client as a grant on their `wallet_grants_held` stream, live or in the incremental sync on their next connection. The client then fetches the wallets it names from `GET /api/wallets?ids=…`, served by the `wallets` service. That query goes through the `wallets` table's sync registration, so it is scoped exactly like the stream and returns rows in the same shape, applied with the same upsert. The wallet's own tables need nothing of the kind: the client opens their streams for the new wallet with no cursor, and the initial sync delivers everything.

### Client

The application reads and writes its local database with ordinary queries and nothing else. The engine in `frontend/app/sync/` moves the changes in both directions.

PGlite itself runs in a web worker, and every tab connects to it through `PGliteWorker` (`frontend/app/db/worker.ts`). The tabs elect one leader, which holds IndexedDB, runs the migrations and answers every tab's queries, so there is one database per browser rather than one per tab. A tab holding a trusted session closes its streams and its connection to the worker on `pagehide`, which lets the page enter the back/forward cache and passes the leader's lock to a tab still in use, and opens both again on `pageshow`. `database.ts` hands out `db` as a binding it replaces on each reconnection, the engine and the key rotation read it through an accessor, and `liveIncrementalQuery` subscribes again when it changes. Logging in or signing up asks the browser to keep that storage, since an eviction would take the changes waiting to upload with it. See `decisions.md`.

`registry.ts` mirrors every server registration: its name, the same domain column and joins against the client schema, whether its stream is opened with the user's id or a wallet's, which columns the server keeps in plaintext, and a dependency level. `codec.ts` converts rows between the two schemas: identifiers, foreign keys and sync metadata travel as they are, and every other value is serialised and sealed into `payload` under the current `cipherSuite` (`frontend/app/lib/crypto/`, `docs/security-whitepaper.md` Section 6.3), dates as ISO strings and binary as base64. The associated data names the table too. Opening a row takes only the plaintext columns from the wire and every other value from the payload. Sealing looks up the key to seal or open a row under in `frontend/app/lib/session.ts` — the wallet's domain key for a wallet-scoped table, the current user's known-user key for `known_users`. A wallet's domain key is held from the moment this device creates it, and otherwise comes from the user's grant on it. The engine unwraps every held grant stored locally when it starts, after which `status.complete.domainKeys` is set so the interface can tell a wallet without a key from one whose key isn't unwrapped yet, and every one `wallet_grants_held` delivers before it counts that stream's initial sync as complete or fetches the wallets they name. The local-only `key_sources` table keeps a copy of the grant each wallet's key came from. A grant replaces it only if it comes from the same issuer and is newer, and a grant to ourselves replaces one from a peer but never the other way around (whitepaper Section 8.1). A refused grant leaves the key as it is, and at the next start the key is unwrapped from the copy, which last-write-wins can't overwrite. The recorded grant arriving dropped, or no longer opening, forgets its key but keeps the record. Only logging out clears the table. A grant this device writes to itself, claiming or rotating a wallet, records its source in the same transaction. A grant the user issued to themselves is verified against the signing key derived from their own password, and any other against the key the user's known-users entry for its granter recorded. One from someone not verified yet stays unreadable, and is unwrapped again once `known_users` delivers their entry. `unwrapHeldGrants` marks a wallet with the user id of an issuer the user has to verify, which `unverifiedIssuer` returns. With a key held for the wallet, it marks the issuer's newer grant failing its signature check while the key still comes from their older one, as after the owner changed their password. With no key held, it marks a grant whose issuer isn't a known user, and a grant that fails its signature check but whose wrapped domain key still opens under the user's encryption key, which means the issuer reissued it under keys the user hasn't verified. A grant that no longer opens either isn't marked, since the user's own keys are what changed and verifying the issuer doesn't fix it. The engine uploads nothing sealed under a domain key to a marked wallet. The home page shows it as `unverified`, and lists a wallet it holds no key for and stores no row of under a placeholder name, with only leaving it possible, once `status.complete.grantIssuers` says both key streams caught up. A wallet's row held back this way doesn't keep its wallet-scoped streams closed. Streams open without waiting for a key. A row that can't be opened is kept in the local-only `sync_undecoded` table, in the server's form with the domain it arrived on, and its stream's cursor moves past it. Whenever the keys change, the engine opens the kept rows again and stores those that open, under last-write-wins. A kept row is replaced only by a newer version. A wallet-scoped upload whose key is missing stays queued in the outbox.

A row a wallet's stream delivers is refused, logged and not stored, when it belongs to another wallet: its stored version, its own wallet column, or the stored parent it reaches its wallet through names another one. `applyRemote` inserts each chunk in a savepoint and resolves the wallet through the registry's `joinDomain`, so one check covers every table. A row whose parent isn't stored yet resolves to nothing and is kept.

Nothing sealed under a domain key, `wallets` and every wallet table, is uploaded while `wallet_grants_held` and `known_users` aren't live on the current connection, since a rotation completed while the device was away changes the key its queued rows have to be sealed under, and its grant only opens once its issuer's current entry is stored. A batch refused as `out_of_range` stays queued and is sent again after the stream's backoff. A stream ended as `unauthenticated` sets `status.sessionEnded`, and nothing reconnects until the engine starts again, which the same user logging in again does.

`status.working` says whether the engine has something to do itself: a pass running or scheduled, a stream opening or handling a message, or background work such as unwrapping grants again. False means it has done everything it means to do with what it knows, so nothing more happens until new input arrives. A stream waiting for what the server answers and one waiting out its reconnection backoff are not counted, since neither is work the device owes. `engine.idle()` settles on it, which is what the tests wait for instead of pausing.

`status.busy` says whether this device is out of step with the server, so what the interface shows may be out of date. It covers `working`, plus any stream that is not live, whether it has yet to deliver its first initial sync or was just opened again, plus a stream waiting out its backoff, plus the device being offline. It is true while `status.starting`, and otherwise false while no session is syncing and after the server ended the session, since nothing is then expected from the server at all. It drives a syncing indicator, and it is not what `idle()` settles on: a stream whose initial sync the server never sends leaves it true forever.

`status.caughtUp` lists the streams that completed an initial sync at least once since the engine started, as `${table}:${domainId}`. A stream that drops and opens again stays in it, since the rows it delivered are still stored. Starting empties it, because a session that starts downloads everything again, and so does `clear`, because the rows are gone with the database. `engine.catchingUp(tables, walletIds)` reads it and answers whether those tables may still deliver rows the device doesn't have, which a list uses to show a loading entry rather than reading as empty. It answers false when nothing is expected: no session is syncing, the device is offline, or the server ended the session. A stream the server refused counts as caught up, since it is opened again only once the grants change, and `status.refused` lists those. It answers true while `status.starting`, so a list doesn't read as empty in the window before the engine runs. The `useFirstSync` composable combines it with the live queries filling the list, which answer with `undefined` until their first result. The loading entry sits alongside the rows already shown, so data on screen is never replaced by it. `status.starting` covers the step before the engine runs at all, which the plugin sets while it claims the wallets made without an account and starts the engine.

A stream or a batch refused as `unavailable` adds its wallets to `status.locked`, for the interface only. The stream reconnects with the usual backoff, and the batch stays queued as it is, until the rotation ends, whether it completes or is abandoned. A wallet leaves `status.locked` once one of its streams goes live or an upload to it is accepted, and also once one of its streams is refused as `permission_denied` or `not_found`, since such a stream never goes live and the wallet is waiting on no rotation: the access is gone, or the wallet is. The same status arrives a second way, which needs no wallet-scoped stream at all: `lockWallet` and `unlockWallet` set `wallets.rotating` in the transaction that writes the flag row, deriving it from that row rather than tracking it, and write nothing when the column already says it, so a lock a second session loses and an unlock by a session holding none push nothing. The `wallets` stream carries the column like any other, and the client copies it from the wire into its own `wallet_rotations` before decoding, so a wallet whose row it cannot open still reports it. A flag that clears retries the wallet's streams at once rather than after their backoff. The column is outside the seal's associated data and outside the signature, so the server can forge it either way; it decides what the interface offers and nothing else, which is no more than the server already achieves by refusing a stream. `wallets.protect` and the `replace_wallet_if_newer` trigger both replace whatever a client sends for it, the trigger covering every update and `protect` the row being created. A stream refused as `not_found` drops the user's grant on the wallet on the device, as if the server had delivered it dropped, so the wallet reads as revoked. A grant the user issued to themselves that arrives dropped means another of their sessions deleted the wallet, since its owner deleting it is them leaving it. The `wallets` stream joins through that grant and stops carrying the wallet's row once it is dropped, so the engine marks the wallet deleted on the device itself, when it starts and whenever a grant arrives.

**Local writes.** Triggers on every synced table, from `frontend/app/db/migrations/0001_triggers.sql`, stamp `op_time` on each local insert and update and queue the row in `sync_outbox`, so the application never sets `op_time` or tracks what it changed. A local update takes the later of the local clock and the stored `op_time` plus a millisecond, so an edit supersedes the version it was made on even when that version came from a device whose clock runs ahead. Stamps are truncated to milliseconds, which is what a JavaScript `Date` holds, so an acknowledged version can be matched exactly.

Received rows are applied with a plain upsert, in a transaction that sets `nt1.remote`. Under it the triggers apply last-write-wins instead of stamping, and a received row that replaces a queued one takes it off the outbox, since the local version has lost.

**Which streams are open.** A page declares the tables it shows in its route meta, `definePageMeta({ sync: ['accounts', 'records'] })`, and wallet tables are opened for the route's `walletId` parameter. On every navigation the engine diffs what the new route needs against what is open: streams both routes need stay open, the others close, and missing ones open. `wallet_grants_held` and `known_users` are open whenever a user is logged in. Beyond those, the engine opens whatever streams the outbox needs, whichever page made the write, and closes them once nothing is left to upload. `settle` holds a given set of streams open until each has completed its initial sync and uploaded its queue, for an operation that needs the local copy complete, such as changing the password. A dropped stream reconnects with exponential backoff up to 30 seconds; one whose handshake was refused waits until the held grants change.

**Wallets kept available offline.** A page only opens the streams it needs, so what a device stores of a wallet is what it happened to download. On a trusted device the user can mark a wallet as kept available offline, which holds every one of its streams open for as long as the session runs, so what is stored of it is whole whenever the network or the access to it goes away. The local-only `offline_wallets` table holds the marks: the engine follows it with a live query and keeps a demand of its own for every wallet in it, beside the router's, covering every wallet table plus the user-scoped `wallets` stream that carries the wallet's own row. Nothing is marked by default, and the choice belongs to the device rather than the account — the user makes it again on each trusted device, an untrusted session is never offered it, and logging out clears the table with the rest of the local database. Leaving or deleting a wallet drops its mark.

**Forking** holds the wallet's streams open until each has caught up before it copies anything, which returns at once for a wallet kept available offline. The user is told the fork may have holes in it, and forks anyway if they want to, when the rest can't be downloaded — access already revoked, no key held, an issuer still to verify, another session rotating the wallet, a rotation this device left behind, the device offline, or a stream that never caught up — and also when rows of the wallet arrived that this device couldn't open, which no download completes.

**A revoked wallet still stored here** is reported in `status.revoked`, from a live query over the grants someone else issued that arrived dropped while their wallet's row is still stored. An untrusted session counts it as work that leaving the page would lose, beside the changes waiting in the outbox, since closing its tab clears the local database: what is stored of it may have holes, but discarding data the user may want to keep is worse than warning about data with holes in it.

**Downloads** are stored as they arrive, in any order, since the client schema has no constraint for them to break. Each stream keeps its own cursor in `sync_cursors`, the latest `synced_at` it received, so it resumes where it stopped however long it stayed closed. A row that can't be opened is kept until the keys change, as above. A message that fails to store closes the stream without moving its cursor, so it arrives again on reconnection.

The application treats a row whose parent is not stored as it treats a parent category or a transfer link whose target is missing: as absent. Nothing cascades, so deleting a category or a transfer means setting `deleted` on its children or on both halves as well.

**Uploads** follow dependency levels, since the server's foreign keys refuse a child before its parent:

1. `wallets`, `known_users`
2. `wallet_grants_held`
3. `wallet_grants_issued`, `accounts`, `categories`, `labels`
4. `debts`, `planned`
5. `planned_entries`, `planned_labels`
6. `records`
7. `record_labels`

A wallet's rows at one level are sent only once none of that wallet's rows at a lower level are waiting. They go in batches of up to 200, each awaited until acknowledged and then taken off the outbox, unless the row changed again meanwhile. A wallet's own streams open only once the server holds the grant claiming it, since their handshake is refused until then. Rows of one table go in any order: `categories.category_id` and `records.transfer_id` are not foreign keys on the server either.

A batch the server refuses ends the stream. Its rows are then sent one at a time, and a row refused on its own is dropped from the outbox and reported, so one bad row cannot hold back everything queued behind it. A batch refused as `unavailable` is the exception: it stays queued whole, since every row of a wallet being rotated is refused until the rotation ends.

**Newly granted wallets.** Whenever the held grants or the known users change, the engine fetches from `GET /api/wallets` the wallets whose grants that change made it unwrap again, and whose key it holds (see Rows a stream cannot push above). When one of those streams reconnects instead, it fetches the wallets it holds the key of but does not store, which is all a stream going live can know is behind. A wallet new to the device then opens its own streams with no cursor, and their initial sync delivers everything. The owner deleting a wallet marks it and every grant they issued on it deleted. Every other holder is delivered the dropped grant alone, so the wallet reads as revoked on their devices and their copy stays there until they keep it or delete it. Anyone else deleting it leaves it: their grant is dropped, its key forgotten, and the wallet removed from the device alone. Either way, everything in the wallet is removed from the device, children before parents since they reach it through them, along with its streams' cursors and its rows kept unopened. Granted access again, the user is missing the wallet locally and fetches it like any newly granted one, and its streams start over with no cursor.

**Forking** copies every row the device holds of a wallet, deleted ones left out, into a new wallet claimed under a new domain key like any other new one (`forkWallet` in `frontend/app/lib/wallet.ts`). What the device holds is settled first, as above. Every id is new, and every reference points at the copy of its target. A row whose required reference has no copy is left out, and an optional reference without one is cleared.

The tests in `frontend/app/sync/engine.test.ts` run the real engine against an in-memory PGlite with the app's migrations and a fake server.

### Key rotation

`frontend/app/sync/rotation.ts` rotates a wallet the user owns (whitepaper Section 8.3) through the ordinary sync streams. It needs a trusted session, since an untrusted one clears the local database, and the rotation with it, when its tab closes. Its progress is a row in `key_rotations`, which also keeps the grants the owner confirmed keep access, as the id, user and access level the owner was shown, and the `PK_S` of the account keys it runs under. A session holding other keys leaves it alone, and rotating it from one throws. A rotation that hasn't set its flag yet takes the list and account key of a later `prepare` or `rotate`, and one past it refuses another list. The rotation runs in three stages, and first drops every grant the owner issued on the wallet that isn't confirmed:

1. **`locking`.** The client sets the flag with `POST /api/wallets/:id/rotation`, which only the owner may do and which succeeds again for the session already holding it. It rewinds the cursors of the wallet's streams to the epoch, so they download every row again, deleted ones included, which a first sync leaves out. Once they have, it switches the wallet to the new key and, in one transaction, queues every sealed row of the wallet for upload again, one millisecond later than stored so last-write-wins takes it over the server's version.
2. **`reencrypting`.** The rows go up through the streams, sealed under the new key. Once they are acknowledged, the client rewraps the new key in the owner's own grant and in one grant per confirmed user, issued for the user and access level the owner was shown whatever the stored row says now, re-verifying each peer first. Each is issued later than the grant it replaces. It writes them in one transaction with the stage and the owner's new key source. Every other grant the owner issued on the wallet is dropped. A grant to a peer whose keys changed is dropped too, and one its holder dropped stays dropped.
3. **`rewrapping`.** Once the grants are acknowledged, the client clears the flag with `DELETE /api/wallets/:id/rotation`, and forgets the rotation.

The new key is held apart from the keys unwrapped from grants, and wins over them until the rotation completes, so a grant arriving meanwhile cannot switch the engine back to the old key. On start, the engine takes it from `key_rotations` before it uploads anything, unless the rotation is still `locking` or belongs to other account keys, and the rotation resumes in the background, trying again every 30 seconds until it completes. The owner's grant being dropped, from this device or another, ends it: the flag is cleared first, and the rotation is kept if the server refuses, so a wallet is never left flagged with nothing on the device remembering it.

Access to a wallet can be lost and come back, and the device keeps everything it holds throughout. A row written while the access was gone stays in the outbox, since a wallet-scoped upload without a key waits for one. Once a new grant brings a key, those rows go up and last-write-wins settles them against the server's version, like any other write made offline. The recorded key source still says its grant was dropped, so a grant older than it, replayed after the drop, cannot take the key back. The wallet row itself is fetched again when the new grant arrives, since the `wallets` stream left it out of every push while the grant was deleted. That is what brings the row the server holds, the `rotating` column included, so a wallet rotated while the access was gone doesn't stay flagged as rotating on the device.

When the server refuses the flag because another session holds it, such as this device's previous session that expired, the rotation stops retrying and waits. The home page offers to continue it, which calls the same endpoint with `takeOver` to move the flag to the current session, then resumes.

Changing the password first shows, for every wallet the user owns, who keeps access, and asks the user to confirm. It then stores each wallet's rotation with `prepare`, under the new account keys, sends the request that replaces the account's keys, and rotates every wallet under the new keys (see Accounts and sessions below). The request rewraps and signs the user's own grants again, and sends grants to peers as stored. A device that stops after the request resumes the rotations once unlocked with the new password. A request the server refused discards the prepared rotations, and one without an answer keeps them. A rotation failing after the change is reported apart and resumed in the background. A password change needs a trusted session and is refused while a rotation is running.

### Change notification

Every synchronised table carries four triggers on the server, generated by PL/pgSQL loops over a table name array in `backend/db/migrations/0001_triggers.sql`. A table added to the engine later gets the same loops in a new migration, rather than an edit to one already applied. `replace_if_newer` enforces last-write-wins at the database level, discarding an update whose `op_time` is older than the stored row's and stamping `synced_at` on one it accepts; `stamp_synced_at` stamps it on insert. The other two publish the affected identifiers to a per-table `NOTIFY` channel on change, once per statement. The engine subscribes lazily: a channel is listened to on first use rather than from a hardcoded list.

A `NOTIFY` payload must stay under 8000 bytes, which a statement touching about 200 rows would exceed. The store therefore writes an incoming batch in statements of at most 100 rows, inside one transaction, so the batch is still stored or refused as a whole. Each statement publishes its own notification, and each notification becomes its own live push, so a large batch reaches other clients as several messages. The client's side of the protocol is unaffected: it may send a batch of any size.

The client schema has its own triggers on every table, generated the same way in `frontend/app/db/migrations/0001_triggers.sql`, and described under [Client](#client) above. It has no notification trigger: the engine watches `sync_outbox` with a PGlite live query, the mechanism the interface already uses to follow the database.

### Testability

The engine's dependencies are injected as two interfaces — `SyncStore` for storage and `SyncEvents` for change notification — so `engine.ts` imports neither the database nor the Encore runtime. The real implementations live in `store.ts` and `events.ts` and are assembled only in the controller.

This is what lets the test suite run the real engine against in-memory fakes, with no Postgres and no Encore, covering access rejection, row validation, the session check and live push. The fake store runs a transaction by calling its callback on itself, so what the database answers for, such as last-write-wins, the domain boundary, atomic batches and every table's `protect`, is covered by the `*.db.test.ts` suites instead. It also required a plain `SyncPermissionError` in place of Encore's `APIError`, which cannot even be imported without the native runtime; the controller translates it at the boundary.

## Materialising planned payments

Planned payments need upcoming occurrences to become concrete rows without network coordination, since several offline devices may independently decide an occurrence should exist.

**An unreviewed occurrence is never written.** Expanding a recurrence rule over a date range is a pure computation — every device gets the same answer, and there is nothing to disagree about until someone acts. Upcoming occurrences are therefore a client-side projection: computed for display, never inserted. A `planned_entries` row is created only when the user actually approves or dismisses one.

This removes the problem rather than managing it. Because every row that exists represents a deliberate action, an ordinary `op_time` of now is always correct on it; there is no case of a device passively regenerating a default and overwriting a real decision, because nothing is written passively.

**Identifiers are deterministic anyway,** for a narrower reason: the same occurrence can still be acted on independently on two offline devices before either syncs. Both are genuine actions, so last-write-wins between them is correct regardless — determinism just makes it resolve to one row rather than two duplicates. The client computes `uuidv5(planned.id, "<domain>:" + occurrenceDateISO)`, where `<domain>` is `entry` or `records` so that an entry and the record it produces do not collide. No schema change: identifier columns are already plain UUIDs, and determinism is only a matter of which value the client supplies.

Two _conflicting_ real actions on one occurrence — approved on one device, dismissed on another — is an ordinary concurrent edit, and last-write-wins is the expected resolution rather than a problem to solve here.

## Accounts and sessions

`backend/users` registers accounts and answers the salt lookup, `backend/sessions` logs in and out, and `backend/auth` resolves the session behind every authenticated request. What the client derives and sends is Section 5 of `security-whitepaper.md`.

- `GET /api/users/username` returns a free username to register with, as two words of a curated English wordlist joined by a dash. Nothing reserves it, so a registration can still lose the race and has to ask again.
- `POST /api/users` registers an account from its username, salt, `AK`, public keys and self-signature, and logs it in. The account is usable immediately.
- `GET /api/users/:username/salt` returns the salt and the account's `cipherSuite` to derive `AK` with, or 404 for an unknown username.
- `GET /api/users/:id/keys` returns a user's published keys (Section 7.1) to anyone. They are the server's word until the client checks them against a greeting link or a known-users entry. An unknown id gets 404.

An endpoint taking an id answers 400 when Postgres can't parse it, through `orBadRequest` in `backend/lib/errors.ts`, rather than validating the id itself.

- `PUT /api/users/current/keys` replaces the account's salt, `AK` and published keys after a password change, stores the grants it issued and its known-users list rewritten under them, and ends every other session, all in one transaction. It takes the current `AK` beside the token, checked with the account row locked, so of two concurrent changes only one passes. It refuses a request that leaves out a grant the account issued that isn't dropped, or any entry of its known-users list. See `decisions.md`.
- `POST /api/wallets/:id/rotation` and `DELETE /api/wallets/:id/rotation` set and clear a wallet's rotation flag, see [Key rotation](#key-rotation) above.
- `POST /api/sessions` logs in with the username and `AK`.
- `DELETE /api/sessions/current` logs out the session making the call.

Registration and login both return `{ token, userId }`. The client sends the token as `Authorization: Bearer <token>` on every authenticated call, the sync WebSocket included, where Encore's generated client carries it in the connection's subprotocol. The server stores only a hash of it in the `sessions` table, and a session expires after 30 days without use. See `decisions.md`.

On the client, `frontend/app/lib/session.ts` is the one place holding who is logged in and every key they hold: the token, user id and username in local storage beside the salt, suite and `PK_S` needed to unlock, and the account keys and unwrapped domain keys in memory only. It exposes the session as a computed ref, and every operation needing those keys — signing up, logging in and out, unlocking, claiming and sharing a wallet, creating and accepting greeting links, unwrapping the grants the user holds, changing the password — as a plain function. It never touches the local database: an operation producing rows returns them for the caller to store, and the sync plugin attaches what it needs to count pending changes and clear the database.

Every key derives from the password and `username || salt` (whitepaper Section 5.1). A login refuses a salt that isn't 32 bytes and an account suite whose KEM or signer isn't hybrid. The keys don't survive a reload, so the session only counts as open once `unlock` derives them again from the password, which works offline. Logging out forgets every key, then starts ending the session on the server and clearing the local database at once, and removes the stored session only once both settled, even if the server can't be reached. A failed clear keeps the stored session, so logging out can be tried again. Another tab removing the stored session makes every tab forget its keys, through the `storage` event. A session logged into without trusting the device is logged out the same way when its tab closes (see `decisions.md`).

**Without an account.** The whole app works with no session: the local database is where wallets live, and only syncing and sharing need the server. A wallet created without an account is stored with no grant and no domain key, since wrapping one needs the user's keys, and nothing outside the device knows it exists. It is listed, renamed, forked and deleted like any other, and deleting it hard deletes it, since no one else holds a copy.

`claimLocalWallets` in `frontend/app/lib/wallet.ts` claims every wallet stored here that no grant covers, each under a fresh domain key, and the sync plugin calls it before starting the engine. So creating an account, or logging into one, claims the wallets made before it and uploads them with everything in them. Whoever opens a session on the device claims them, so those wallets become that account's own.

This is a different thing from a session with no connection, which needs no claiming at all: the keys are already held, a new wallet is claimed locally like any other, and its grant sits in the outbox with the rest of the local writes until the server is reachable again. Only the absence of an account, not the absence of a network, leaves a wallet unclaimed.

A greeting link carries its fields in the URL fragment and opens `/greeting`, where the client checks it against `GET /api/users/:id/keys` and stores a `known_users` row. The page settles `known_users` first, and the row takes the version after every entry stored for the same peer, and replaces the current one if there is one. Wherever the client uses an entry, it takes the one with the highest version, deleted entries included, so a peer whose highest version is deleted counts as not verified. Sharing needs the user to own the wallet. It re-checks the peer's published keys against their entry, then stores the signed grant in `wallet_grants` like any other local write. Sharing again with a peer whose current grant was issued for an earlier key of theirs rotates the wallet too.

## Infrastructure

**Backend** — Encore (TypeScript), built as a Docker image. Migrations run on boot when `CLOUD_PROVIDER=jelastic` is set.

**Frontend** — Nuxt, statically generated and embedded into the backend image as an SPA, served by `backend/spa`.

**Hosting** — Jelastic (Infomaniak), with `dev` and `prod` environments driven from branches of the same name by `.github/workflows/build-push-deploy.yml`. Setting up a new environment is not automated; see `deployment.md`.

**Database** — Postgres, one instance per environment, created and configured by hand per `deployment.md`.

## Where the frontend stands

`frontend/app/db/` holds the plaintext schema and its migrations, bundled into `export.json` and applied by the worker holding PGlite when it is elected, and `frontend/app/sync/` the client half of the sync engine. The home page lists, creates, renames, deletes, forks, shares and revokes wallets through it, says when a wallet was revoked, is being rotated or can't be read, and on a trusted device offers to keep a wallet available offline. The login and signup pages open a session through `frontend/app/lib/session.ts` (see Accounts and sessions), and the engine runs while one is open. Known users and greeting links have their own page, the greeting link its landing page, and changing the password the account page, all minimal. The port of `wallet-spa`'s interface is outstanding — see `roadmap.md`.

`wallet-spa`'s PouchDB layer does not carry over; PGlite is a different storage engine entirely and the data access has to be rebuilt. Its Vue components, forms, stores and translations should transfer with moderate rework, being a Vue SPA to Nuxt move rather than a rewrite.

## Future: double-entry bookkeeping

A unified double-entry model would replace transfers, planned payments, savings goals, categories and debts with a single concept, where every entry has multiple debit and credit lines — a salary split between spending money and a holiday fund becomes one entry rather than several linked ones. It is a better model. It is deferred to v2 so that v1 does not migrate the data model twice before anything ships. See `decisions.md`.
