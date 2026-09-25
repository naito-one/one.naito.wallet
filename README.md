# Naito Wallet

A local-first, end-to-end encrypted, self-hostable personal finance app.

**Status: early development.** The sync engine on both sides, the wallet data model, the end-to-end encryption layer, and the CI/deploy pipeline are built; the wallet interface is not yet implemented. See [`docs/roadmap.md`](docs/roadmap.md) for what's done and what's next.

## Docs

- [`docs/security-whitepaper.md`](docs/security-whitepaper.md) — threat model, cryptography, sharing and revocation
- [`docs/architecture.md`](docs/architecture.md) — data model, sync engine, infrastructure
- [`docs/decisions.md`](docs/decisions.md) — why the design is the way it is, and what's still open
- [`docs/deployment.md`](docs/deployment.md) — what a new backend environment needs before it'll boot
- [`docs/roadmap.md`](docs/roadmap.md) — phased plan and current status
- [`CHANGELOG.md`](CHANGELOG.md) — what shipped in each release

## Stack

- **Backend**: [Encore](https://encore.dev) (TypeScript) + Postgres + Drizzle, deployed as a Docker image
- **Frontend**: Nuxt, with [PGlite](https://pglite.dev) as the local-first client store
- **Sync**: a generic realtime engine (`backend/sync/`, `frontend/app/sync/`) — Postgres `LISTEN`/`NOTIFY` over an Encore streaming API, last-write-wins conflict resolution

## Developing

Both workspaces run on Node 22, as `frontend/package.json`'s `devEngines` and the CI workflows declare.

Backend:

```bash
cd backend
npm install
encore run
```

Runs against a local Postgres that Encore provisions automatically. `npm test` runs the suites that need no infrastructure, the sync engine's among them — fully isolated from Postgres and the Encore runtime. `encore test` runs those and the database suites, named `*.db.test.ts`, against a database of its own, separate from the one `encore run` uses.

Frontend:

```bash
cd frontend
pnpm install
pnpm dev
```

The frontend uses pnpm, not npm. The local database is PGlite, kept in the browser's IndexedDB and migrated at startup. A frontend served from `localhost` talks to the backend at `encore run`'s local address, so start the backend first. `pnpm test` runs the client sync engine's test suite against an in-memory PGlite and a fake server, with no backend needed.

There is no login screen yet, so nothing syncs until the browser holds a session. Register an account with `POST /api/users` (any username, a 32-byte salt and placeholder key material, all base64), then store the `{ token, userId }` it returns and reload:

```js
localStorage.setItem("nt1:wallet:session", JSON.stringify({ token, userId }));
```

### Code best practices

- **Drizzle over raw SQL.** Queries use Drizzle's builders, `INSERT ... SELECT` and `ON CONFLICT` included. A raw `sql` template is only for what Drizzle can't express, such as `set_config`, and for the live query system, which needs plain SQL.
- **One home per thing.** A constant is defined once, in the module that owns the concept, and imported everywhere else. A query used in more than one place goes in a shared module, such as `frontend/app/sync/store.ts`.
- **A new helper applies everywhere it fits.** When you extract a helper, a spread object or a column group, convert every existing site with the same shape. A site deliberately left out gets a comment saying why.
- **Pass the existing type.** A function takes the type that already holds what it needs, such as `AccountKeys` or `PeerKeys`. Don't invent a new shape that callers have to build through a converter.
- **Real reactivity in Vue.** Use reactive collections (`reactive(new Map())`), computed properties or effects. Don't bump a counter by hand to force a re-render.
- **The whitepaper's names, verbatim.** Where `docs/security-whitepaper.md` names something, the code uses that exact name, even against TypeScript conventions: `KDF`, `SymEnc`, `KGenE`, `Encap`, `sHASH`, `PRG`, `K_wrap`. The exceptions are `MK` and `AK`, spelled out as `masterKey` and `authKey`. A primitive the whitepaper names is exported under that name, even if it only aliases a library function. Where the whitepaper sets no name, pick one name per concept, prefer the shorter one (`crypt` over `encryption`), and use it everywhere.
- **Base64 through `Buffer`.** Never `btoa`/`atob`. The frontend converts only through `toBase64` and `fromBase64` in `frontend/app/utils.ts`. `fromBase64` returns a plain `Uint8Array`, which PGlite's `bytea` columns expect.
- **Base64 only at the API boundary.** Binary the server creates and reads itself, such as a token hash, stays a `Buffer` and goes in a `rawBytea` column.
- **Plural for collections, singular for one of them.** Tables, their Drizzle consts, sync registration names, API paths, services and controllers are plural: `wallet_grants`, `walletGrants`, `wallet_grants_held`, `/api/wallets`, `wallets.service.ts`. A type inferred from a schema and any custom type describe one row and are singular: `WalletGrant`, `Session`.
- **Namespace as `nt1`.** This covers Postgres custom settings (`nt1.remote`), browser storage keys (`nt1:wallet:session`) and similar identifiers. The product name stays in names, such as the database `one.naito.wallet`.
- **Don't hide which accounts exist.** An unknown username or id gets a plain 404, with no decoys and no timing equalisation. Don't validate an id's format before querying. Wrap the query in `orBadRequest` from `backend/lib/errors.ts` instead, which turns Postgres's parse error into a 400.
- **Server checks route data, they don't protect it.** The security boundary is who holds the key. Don't add a server-side guard against something the key design already neutralises, such as a restored grant after a rotation. Access conditions go in `canAccess` and helpers like `canAccessWallet`, never in `joinDomain`.

### Test writing best practices

- Crypto, permissions and sync correctness are the paths where a regression costs the most, so they get tests first.
- Name a test after the rule it proves, in a plain-English sentence. A reader should understand the test from its code; add a comment only where they likely won't.
- A test must call the real function it covers. A hand-written copy of a function that touches the database, such as a table's `protect`, only proves the copy behaves as written.
- **Never wait a fixed time, and never poll.** A test that pauses and then asserts something did not happen proves nothing, since the code may still be about to do it, and one that pauses before asserting something did happen fails on a slow machine. Wait for the event instead: the promise the fake server's `reply` returns, which settles once the engine stored that message, or `engine.idle()`, which settles once the engine has nothing left to do. Before asserting that nothing happened, first wait for the engine to take the input in — `engine.status.pending` for a local write — then for it to go idle. `until` in `frontend/app/sync/engine.test.ts` waits on any reactive state without polling, and the local database is not reactive, so a condition over it is asserted after one of those events rather than waited on.
- A function that needs Postgres to answer for it, such as a sync registration's `visible` condition, goes in a suite named `*.db.test.ts` beside the code it covers, which `encore test` runs and `npm test` leaves out. `backend/sync/tables/wallets.db.test.ts` is the reference.
- A database test writes its rows through `backend/sync/tables/fixtures.ts` and leaves nothing behind, either by rolling the transaction back or by calling `cleanup`. A test of row locks has to commit its fixtures, since the second connection it opens can't see an open transaction's writes. `backend/sync/tables/writes.db.test.ts` is the reference for both shapes: fixtures committed and cleaned up, each write rolled back.

### Database migrations

Both the backend and the frontend keep Drizzle migrations, and both follow the same rules.

|                  | Backend, from `backend/`                                  | Frontend, from `frontend/`                                                                                  |
| ---------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Schema migration | `npm run db:migration:generate`                           | `pnpm db:migration:generate`                                                                                |
| Custom migration | `npm run db:migration:generate -- --custom --name=<name>` | `pnpm exec drizzle-kit generate --custom --name=<name>`, fill it in, then `pnpm db:client:migration:export` |

The backend script runs `drizzle-kit generate` from `backend/db/`, where the config's relative paths resolve. The frontend's also bundles every migration into `app/db/migrations/export.json`, which the app applies to PGlite at startup; commit both. Backend migrations apply at boot too: Encore runs them locally, and `backend/db/database.ts` runs them itself when `CLOUD_PROVIDER=jelastic`.

**Before the first deploy to `prod`**, which has not happened yet, migrations are regenerated from scratch rather than stacked: delete them all, generate one fresh schema migration, and recreate the custom ones on top. This keeps them compact while the schema changes quickly. It matters most in the frontend, which bundles every migration into `export.json` and applies them on each boot.

**After the first deploy to `prod`**, changes go through pull requests. While a PR is not merged on `dev`, regenerate the migrations it adds rather than stacking several. Once it is merged on `dev`, its migrations are final and are never edited or deleted. From then on only local databases need resetting; the `dev` and `prod` deployments never do, except in special cases.

There are two kinds of migration:

- **Schema migrations** are generated by `drizzle-kit generate` from the schema and keep the random name it picks. Don't write or edit them by hand.
- **Custom migrations** hold what Drizzle can't generate, such as triggers and functions. Create them with `drizzle-kit generate --custom --name=<name>` and give them a descriptive name. Drizzle can't recreate them, so when regenerating, set their SQL aside, delete the migrations folder including `meta/`, generate the fresh schema migration, then recreate each custom one under the same name and in the same order, and paste its SQL back.

Deleting or rewriting a migration that has already run breaks every database that applied it:

- **Clients** that connected must clear their local database: delete the site's IndexedDB in the browser's dev tools.
- **A local backend** must be reset with `encore db reset one.naito.wallet` from `backend/`. Encore tracks applied migrations by filename, so a migration rewritten in place is silently skipped rather than failing.
- **A deployed backend** must have every schema dropped and an empty `public` schema recreated, after which the next boot migrates it from scratch:

  ```sql
  DROP SCHEMA public CASCADE;
  DROP SCHEMA drizzle CASCADE; -- where the migrator records what it applied
  CREATE SCHEMA public;
  ```

## License

[Functional Source License 1.1, Apache 2.0 Future License](LICENSE.md) — free to self-host and modify; may not be offered to third parties as a hosted or managed service. Each release converts to Apache 2.0 two years after publication.
