# naito Wallet

A local-first, end-to-end encrypted, self-hostable money tracking app.

## Docs

The documentation, including the security whitepaper and the architecture overview, is at https://naito.one/wallet/docs.

- [`docs/architecture-verbose.md`](docs/architecture-verbose.md) — temporary verbose docs about every detail of the architecture
- [`docs/decisions.md`](docs/decisions.md) — why the design is the way it is, and what's still open
- [`docs/database-transitions.md`](docs/database-transitions.md) — columns and tables a release stopped using, which a later release has to remove
- [`docs/mobile-apps.md`](docs/mobile-apps.md) — the plan for the Android and iOS apps
- [`docs/secrets.md`](docs/secrets.md) — every secret, where it is set and where it comes from
- [`sdk/README.md`](sdk/README.md) — the SDK, as its users read it on npm
- [`docs/ui.md`](docs/ui.md) — the rules every screen of the app follows
- [`docs/glossaries/`](docs/glossaries/) — how each locale renders the app's recurring terms
- [`CHANGELOG.md`](CHANGELOG.md) — what shipped in each release

## Stack

- **Backend**: [Encore](https://encore.dev) (TypeScript) + Postgres + Drizzle, deployed as a Docker image
- **Frontend**: Nuxt, with [PGlite](https://pglite.dev) as the local-first client store
- **Sync**: a generic realtime engine (`backend/sync/`, `frontend/app/sync/`) — Postgres `LISTEN`/`NOTIFY` over an Encore streaming API, last-write-wins conflict resolution
- **SDK**: `sdk/`, the frontend's sync engine and write functions compiled into a Node package for API keys

## Developing

Both workspaces run on Node 26, as `frontend/package.json`'s `devEngines` and the CI workflows declare.

The repo root has its own `package.json`, for tooling that spans both workspaces and uses pnpm:

```bash
pnpm install
```

This installs Prettier (with its one plugin, `prettier-plugin-tailwindcss`, for class sorting) and husky, and sets up a git pre-commit hook (`.husky/pre-commit`) that formats every staged file before the commit is made, repo-wide. It needs no further setup once run.

Backend:

```bash
cd backend
npm install
encore run
```

Runs against a local Postgres that Encore provisions automatically. `npm test` runs the suites that need no infrastructure, the sync engine's among them — fully isolated from Postgres and the Encore runtime. `encore test` runs those and the database suites, named `*.db.test.ts`, against a database of its own, separate from the one `encore run` uses.

The Encore CLI refuses to run a project whose `encore.dev` package is newer than itself. CI installs the CLI named by the `ENCORE_CLI_VER` repository variable, so that variable, the package and your own CLI move together. We stay on Encore 1, which `encore version update` would leave for Encore 2, so install a version by name: `curl -L https://encore.dev/install.sh | bash -s -- <version>`.

Frontend:

```bash
cd frontend
pnpm install
pnpm dev
```

The frontend uses pnpm, not npm. The local database is PGlite, kept in the browser's IndexedDB and migrated at startup. A frontend served from `localhost` talks to the backend at `encore run`'s local address, so start the backend first. `pnpm test` runs the client sync engine's test suite against an in-memory PGlite and a fake server, with no backend needed.

SDK:

```bash
cd sdk
pnpm install
pnpm test
```

The SDK, published to npm as `@naito.one/wallet-sdk`, has almost no code of its own: tsdown compiles the frontend's schema, migrations, sync engine and write functions into it, imported through the `~` alias. `sdk/src/database.ts` replaces the app's database module, which needs a browser, so the SDK must pass its own database to every function it calls. Its dependencies are the frontend's, pinned to the exact versions the frontend's lockfile installs, which a test checks. `npm run encore:client:gen` in `backend/` also writes `sdk/src/client.ts`, with only the endpoints tagged `sdk`, the ones an API key may call. CI stages the SDK on npm with every release, under the release's version, and it goes live once a maintainer approves it in the package's Staged Packages tab on npmjs.com.

The SDK exports the client schema and the functions listed in `sdk/src/index.ts` unwrapped, so a change to either can break the programs using it. Such a change gets a changelog entry under `### Breaking changes in the SDK`, which its users are told to read before upgrading.

### Local secrets and settings

`encore run` reads the backend's secrets from `backend/.secrets.local.cue`, which Git ignores:

```cue
PayrexxInstance: "<instance name>"
PayrexxApiKey: "<API key>"
PayrexxWebhookKey: "<webhook signing key>"
AdminToken: "<token>"
StoreAccountKey: "<random key>"
PlayServiceAccount: "<service account JSON key>"
AppStoreIssuerId: "<issuer id>"
AppStoreKeyId: "<key id>"
AppStorePrivateKey: "<PEM text of the .p8 key>"
BTCPayUrl: "<https://btcpay.example, without a trailing slash>"
BTCPayStoreId: "<store id>"
BTCPayApiKey: "<API key>"
BTCPayWebhookSecret: "<webhook secret>"
```

[`docs/secrets.md`](docs/secrets.md) says where to get each of them. Leaving out a payment provider's secrets turns that provider off.

The bank account shown for bank and cash deposits, and the payee and email shown on a payment confirmation, are built into the frontend from `NUXT_PUBLIC_DEPOSIT_*` variables, which CI reads from the `DEPOSIT_*` repository variables. Copy `frontend/.env.example` to `frontend/.env`, whose placeholders are enough to develop with.

`OPEN_REGISTRATION=true` lets anyone sign up. Unset, only an invite link from `POST /api/invites` can create an account, so set it before `encore run` to sign up locally: `OPEN_REGISTRATION=true encore run`.

`OPEN_BETA=true` runs an open beta until `OPEN_BETA_END_DATE`, an ISO 8601 date such as `2027-04-01T12:00:00Z`. Until then, the app shows a feedback button and a toast at signup and login. The first `OPEN_BETA_SEATS` accounts that sign up get `OPEN_BETA_FREE_MONTHS` months for free, on a server with a payment provider. Once every seat is taken, only an invite link signs up until the end date, which the app gives as the launch date. The `open_beta` table counts the seats taken, so a redeploy doesn't give them out again. The Android and iOS apps are never part of the open beta, so a signup from one follows `OPEN_REGISTRATION` and gets no free months. The server refuses to boot when `OPEN_BETA=true` comes with a missing or invalid setting.

A deployed server must set `ENCORE_LOG=off` and `ENCORE_NOLOG=1`, which turn off Encore's request logs and its runtime's own logs, and its infra config (`backend/infra.<branch>.json`) must not have a `metrics` section or anything else that sends data to Encore Cloud or another service. Encore's request logs and traces hold a line per request with the account that made it, which the privacy policy promises we never keep; the app writes its own log through `backend/lib/log.ts` instead.

`STORAGE_LIMIT_MB` sets how many MB an account may store, 100 when unset, unless support gave it a limit of its own through `PUT /api/users/:username/storage-limit`.

`scripts/seed-deposits.sh <username>` replaces the deposits of a local account with one deposit in each state the subscription page shows, without going through Payrexx.

### Statistics dashboards

Grafana shows the statistics of every environment. It runs in Coolify's Infrastructure One project with no domain, so open it through an SSH tunnel, `ssh -L 3000:127.0.0.1:3000 <server>`, then `http://localhost:3000`, and log in as `admin` with the password Coolify shows for the service. `grafana/` holds what it runs: `compose.yaml` is the Coolify service, and `setup.sh` creates its datasources on the server in `/data/naito-grafana`.

Grafana reads each environment's database as the `grafana` role, which can only read the statistics tables, the open beta's seats, the ids and paid time of `users`, the end of store subscriptions, and the row count of every table through `grafana_row_counts()`. The migrations `0002_grafana.sql`, `0008_grafana_beta.sql` and `0010_grafana_stats.sql` grant it them whenever the role exists, so a role created after the migrations ran needs their grants run by hand. A new table it reads needs its grant in a new migration of the same kind.

The dashboards are generated by `grafana/dashboards.py`. To change one, edit the script, run it, and copy `grafana/dashboards/` to `/data/naito-grafana/dashboards/` on the server, owned by `root:472` with mode `0640`. Grafana loads them within a minute, and refuses edits made in its interface. It keeps a dashboard whose file was removed, so a removed dashboard also has to be deleted in its interface.

The alerts are generated by `grafana/alerts.py`. They email support@naito.one when an environment's `/api/health` stops answering, when its statistics database can't be queried, and on any failure that day with a 5xx or outside a request, such as a renewal or a webhook. Grafana sends them through the support mailbox, whose password is the service's `SMTP_PASSWORD` in Coolify. To change one, run the script, copy `grafana/alerting/` to `/data/naito-grafana/provisioning/alerting/` the same way, and restart the service, since Grafana reads alerting provisioning only at startup. Grafana runs on the same server as the app, so an outage of the whole server sends nothing.

### Browser debugging scripts

Four scripts in `scripts/` drive a real Chrome over the DevTools protocol, for the things a tab only does when it is frozen, restored or sharing a database with another tab. None of them runs automatically, and none is a test. Each takes `CHROME` for the browser binary and needs Node 22 or later for its global `WebSocket`; each one's own comment says what its output means.

```bash
# why a page can't be restored from the back/forward cache, with the reason behind DevTools' "Internal error"
node scripts/bfcache.mjs https://dev.wallet.naito.one/login

# what two tabs do when the one holding the database is frozen and then closed
cd frontend && pnpm generate --envName dev && cd ..
node scripts/serve-static.mjs frontend/.output/public 34180 &
node scripts/multitab.mjs http://localhost:34180/wallets/<id>/accounts

# what PGlite's own onLeaderChange announces, which `leaderEpoch` depends on
node scripts/pglite-leader.mjs
```

`bfcache.mjs` and `multitab.mjs` take an `INIT_SCRIPT` that runs in the page before anything else, which is how a suspect is ruled out — `window.Worker=function(){throw new Error('x')}` keeps PGlite out of the way, and tells an app-level problem from one in the local database. `serve-static.mjs` answers a client-side route with `200.html` and a 200, the way the backend does, because a 404 would keep every page out of the back/forward cache by itself.

### Test wallets

`frontend/scripts/demo-wallet.mjs` writes the wallet the app's demo wallets are made from, as a file to import, with options the app doesn't use, such as the dates it covers and how much the income and expenses are scaled. Run it from `frontend/` without arguments to see them:

```bash
node scripts/demo-wallet.mjs personal ~/personal.json --start 2023-11-16 --income 0.85
```

### Profiling on a phone

`scripts/device-perf/perf.mjs` measures the Android app on a phone over adb and the DevTools protocol: boot timings, the SQL a page runs, DevTools traces and the backend traffic. Running it without arguments lists its commands. It needs the APK from `scripts/android.sh --live` and a build of the app with the instrumentation in `scripts/device-perf/instrumentation.patch`, which exposes the app's own functions to it and marks the timings it reads. The patch is never committed:

```bash
git apply scripts/device-perf/instrumentation.patch
cd frontend && NUXT_SITE_URL=http://localhost:3000 NATIVE=oss pnpm exec nuxt generate && cd ..
node scripts/device-perf/perf.mjs serve &
node scripts/device-perf/perf.mjs setup 10000
node scripts/device-perf/perf.mjs cold 5
git apply -R scripts/device-perf/instrumentation.patch
```

Measure a generated build rather than `pnpm dev`, whose unbundled modules make every boot slower than a real one. `setup` signs up an account and gives it paid time in the local backend's database, since an account without paid time never syncs where payments are on.

### App icons

The web app's manifest icons, `apple-touch-icon.png` and the Android and iOS apps' icons are rendered from `frontend/public/favicon.svg`, and the link preview image `og-card.png` from the wordmark, `frontend/app/assets/wordmark.svg`, and the dark phone captures of the store listing copied into `scripts/og-card/`, after a root `pnpm install`.

```bash
node scripts/icons.mjs
```

### Frontend build environment

`import.meta.appEnv` is `'local' | 'dev' | 'prod'`, declared in `frontend/appEnv.d.ts` and replaced at build time. A build picks its value with `nuxt generate --envName dev` or `--envName prod`, which the `$env` overrides in `frontend/nuxt.config.ts` match; those overrides also set the site's base URL per environment. Anything built without `--envName`, the dev server included, is `'local'`. `.github/workflows/build-push-deploy.yml` passes the branch name, so the `dev` branch deploys a `'dev'` build and the `prod` branch a `'prod'` one.

`NATIVE=oss`, `NATIVE=play` or `NATIVE=ios` builds the files that app bundles, where `import.meta.native` names the build instead of being false: a plain SPA with nothing prerendered and no service worker, talking to the server of the environment named by `--envName`. `.github/workflows/build-android.yml` builds the OSS APK and the Play AAB from them on GitHub's runners, on every push to `dev` and when a push to `prod` releases a new version; `frontend/android/` is the Capacitor project it builds. A `prod` release gets the OSS APK attached. With `NATIVE=ios`, `frontend/modules/iosStrings.ts` also writes the iOS app's string catalog, `Localizable.xcstrings`, from the `iosShortcuts` section of the locale files, so the native strings are translated like any other; Swift names them by key. The catalog is ignored by Git, so a fresh checkout needs one `NATIVE=ios` build before it opens in Xcode. `.github/workflows/build-ios.yml` runs when a push to `prod` releases a new version, where it signs `frontend/ios/` and uploads it to TestFlight, and builds it for the simulator when run by hand, with the steps in `frontend/ios/App/fastlane/Fastfile`. The signing certificate is kept encrypted in the private `ios-certificates` repo, which the build reaches with the `MATCH_PASSWORD` and `MATCH_DEPLOY_KEY` secrets and creates through the App Store Connect key in `ASC_ISSUER_ID`, `ASC_KEY_ID` and `ASC_KEY_P8`.

`scripts/android.sh` builds the same APK on your machine in Docker, so no local Java or Android SDK is needed, and installs it with `adb` on a phone connected over USB or wireless debugging. Its signing key lives in `~/.cache/naito-wallet-android`, so a phone holding an APK from GitHub has to uninstall it once. With `--live`, the app loads its pages from your dev server, and a saved change shows on the phone at once:

```bash
scripts/android.sh --live    # once, and again after a change under frontend/android/ or to the Capacitor plugins
cd backend && encore run
cd frontend && NATIVE=oss pnpm dev
adb reverse tcp:3000 tcp:3000 && adb reverse tcp:4000 tcp:4000    # each time the phone reconnects
```

`adb reverse` makes the phone's `localhost` reach your machine's, which the WebView treats as a secure context, unlike a LAN address.

Development-only interface, such as the PGlite REPL and the test data seeder, is shown when `import.meta.appEnv !== 'prod'`. Nuxt's own `import.meta.dev` and `<DevOnly>` can't carry this: `nuxt build` forces `dev` to false whatever the config says, and the `<DevOnly>` markup is stripped out of every template that is not built by the dev server. So a deployed dev build has to check the environment itself.

### Code best practices

The interface has rules of its own, in [`docs/ui.md`](docs/ui.md).

- **Drizzle over raw SQL.** Queries use Drizzle's builders, `INSERT ... SELECT` and `ON CONFLICT` included. A raw `sql` template is only for what Drizzle can't express, such as `set_config`, and for the live query system, which needs plain SQL.
- **Name every computed column of a live query with `.as()`.** A live query becomes a view, and Postgres names an unnamed expression after a function in it, such as `coalesce`. Two columns named alike in one select make the view fail with "column specified more than once".
- **Every sort ends on `id`.** A sort in SQL or in JS breaks its ties by the row's `id`, so tied rows never swap places when a query runs again. Postgres returns tied rows in any order, and an edited row can move among them. Names are sorted in JS with `localeCompare` and the user's locale, since the database's collation doesn't follow the user's language.
- **The whitepaper's names, verbatim.** Where the [security whitepaper](https://naito.one/wallet/docs/security-and-privacy/security-whitepaper) names something, the code uses that exact name, even against TypeScript conventions: `KDF`, `SymEnc`, `KGenE`, `Encap`, `sHASH`, `PRG`, `K_wrap`. The exceptions are `MK` and `AK`, spelled out as `masterKey` and `authKey`. A primitive the whitepaper names is exported under that name, even if it only aliases a library function. Where the whitepaper sets no name, pick one name per concept, prefer the shorter one (`crypt` over `encryption`), and use it everywhere.
- **Durations through Luxon.** A period of a second or more, such as `GRACE_PERIOD`, is written as a Luxon `Duration` converted to ms, like `Duration.fromObject({ days: 7 }).toMillis()`, so its length reads at a glance.
- **Base64 through `Buffer`.** Never `btoa`/`atob`. The frontend converts only through `toBase64` and `fromBase64` in `frontend/app/utils.ts`. `fromBase64` returns a plain `Uint8Array`, which PGlite's `bytea` columns expect.
- **Base64 only at the API boundary.** Binary the server creates and reads itself, such as a token hash, stays a `Buffer` and goes in a `rawBytea` column.
- **Plural for collections, singular for one of them.** Tables, their Drizzle consts, sync registration names, API paths, services and controllers are plural: `wallet_grants`, `walletGrants`, `wallet_grants_held`, `/api/wallets`, `wallets.service.ts`. A type inferred from a schema and any custom type describe one row and are singular: `WalletGrant`, `Session`.
- **Namespace as `nt1`.** This covers Postgres custom settings (`nt1.remote`), browser storage keys (`nt1:wallet:session`) and similar identifiers. The product name stays in names, such as the database `one.naito.wallet`.
- **A string showing a count is a plural message.** Call it with the count as `t(key, count)` and write its en.ts value with one branch per English form, separated by `|`, even when the forms read the same, such as `'{n} selected | {n} selected'`. Other languages need branches English doesn't, and a translation can only have them when the en.ts value does.
- **A translation key is named after where it's shown.** Strings shown on a page live under `pages.<page>`, one shown in a component goes in `components.<folder><Component>`, such as `components.walletEntry` for `frontend/app/components/wallet/Entry.vue`. A string several places share goes in `general`. Moving markup into a component moves its keys with it, in every locale file.
- **Don't add a server-side guard against something the key design already neutralises.**
- **The home, login and signup pages also run in Node, at build time.** `routeRules` in `nuxt.config.ts` prerenders them, so their code, their layout's and `app.vue`'s must not touch the browser, PGlite or the sync engine while rendering: put such code behind `import.meta.client`, or the component behind `<ClientOnly>`. A form on these pages keeps its submit button disabled until mounted, because the browser would otherwise submit it to the server, password included.
- **No inline scripts, `eval` or other origins.** The Content-Security-Policy in `backend/lib/headers.ts` blocks them, and it only applies when Encore serves the generated frontend, so `pnpm dev` never shows the violation. `frontend/modules/externalScripts.ts` moves the inline scripts Nuxt writes into generated pages into files, but a script added at runtime, such as through `useHead`, stays blocked.

### Test writing best practices

- Crypto, permissions and sync correctness are the paths where a regression costs the most, so they get tests first.
- A function that needs Postgres to answer for it, such as a sync registration's `visible` condition, goes in a suite named `*.db.test.ts` beside the code it covers, which `encore test` runs and `npm test` leaves out. `backend/sync/tables/wallets.db.test.ts` is the reference.
- A database test writes its rows through `backend/sync/tables/fixtures.ts` and leaves nothing behind, either by rolling the transaction back or by calling `cleanup`. A test of row locks has to commit its fixtures, since the second connection it opens can't see an open transaction's writes. `backend/sync/tables/writes.db.test.ts` is the reference for both shapes: fixtures committed and cleaned up, each write rolled back.

### Database migrations

Both the backend and the frontend keep Drizzle migrations, and both follow the same rules.

|                  | Backend, from `backend/`                                  | Frontend, from `frontend/`                                                                                  |
| ---------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Schema migration | `npm run db:migration:generate`                           | `pnpm db:migration:generate`                                                                                |
| Custom migration | `npm run db:migration:generate -- --custom --name=<name>` | `pnpm exec drizzle-kit generate --custom --name=<name>`, fill it in, then `pnpm db:client:migration:export` |

The backend script runs `drizzle-kit generate` from `backend/db/`, where the config's relative paths resolve. The frontend's also bundles every migration into `app/db/migrations/export.json`, which the app applies to PGlite at startup; commit both. Backend migrations apply at boot too: Encore runs them locally, and `backend/db/database.ts` runs them itself when `RUN_MIGRATIONS=true`.

Changes go through pull requests. While a PR is not merged on `dev`, regenerate the migrations it adds rather than stacking several. Once it is merged on `dev`, its migrations are final and are never edited or deleted. From then on only local databases need resetting; the `dev` and `prod` deployments never do, except in special cases.

There are two kinds of migration:

- **Schema migrations** are generated by `drizzle-kit generate` from the schema and keep the random name it picks. Don't write or edit them by hand.
- **Custom migrations** hold what Drizzle can't generate, such as triggers and functions. Create them with `drizzle-kit generate --custom --name=<name>` and give them a descriptive name.

**A migration must not break the release before it.** A rolling update runs the old and the new container against the same Postgres for a few seconds, and the new one migrates before the old one stops. So a rename or a drop takes two releases: the first stops using the column or table, the second removes it. The first adds an entry to [`docs/database-transitions.md`](docs/database-transitions.md), which the second deletes.

Deleting or rewriting a migration that has already run breaks every database that applied it:

- **Clients** that connected must clear their local database: delete the site's IndexedDB in the browser's dev tools.
- **A local backend** must be reset with `encore db reset one.naito.wallet` from `backend/`. Encore tracks applied migrations by filename, so a migration rewritten in place is silently skipped rather than failing.
- **A deployed backend** must have every schema dropped and an empty `public` schema recreated, after which the next boot migrates it from scratch:

  ```sql
  DROP SCHEMA public CASCADE;
  DROP SCHEMA drizzle CASCADE; -- where the migrator records what it applied
  CREATE SCHEMA public AUTHORIZATION wallet; -- the user the app connects as, so it can create its tables
  ```

  For the `dev` deployment, `pnpm reset:dev` from the repo root does it over SSH and redeploys the app, once CI has pushed the new image. It reads the SSH destination and key from `VPS` and `SSH_KEY`.

### Compacting the local migrations

Every device runs every frontend migration once, and a new one runs them all, so we compact them once they pile up. The current set is in `frontend/app/db/migrations/` and is recorded in `drizzle.__wallet_migrations`. Every set a compaction replaced is frozen in a JSON file and listed in `LEGACY_SETS` in `frontend/app/db/legacy.ts`, oldest first, with the table it recorded to. On boot, `migrateFromLegacy` in `frontend/app/db/migrate.ts` finds the oldest legacy table a database has, brings the database to the end of that set, records the migrations of the next set whose end state equals it as applied, drops the legacy table, and repeats until the current set. The SDK only knows the current set.

We can't know when the last installed app older than a compaction has updated, so legacy sets are never removed. The worker downloads one only when the database still records it, so a normal boot never does.

To compact:

1. Move `frontend/app/db/migrations/export.json` to a new file next to `legacyMigrations.json`, and add it at the end of `LEGACY_SETS` with the table it recorded to, the current `MIGRATIONS_TABLE.migrationsTable`. In `migrated.ts`, give `MIGRATIONS_TABLE` a new name, such as `__wallet_migrations_2`. Drizzle only compares the last applied migration's date with each migration's, so a new set can't share the old one's table.
2. Delete the rest of `frontend/app/db/migrations/` and generate it again: one schema migration with `pnpm db:migration:generate`, then one custom migration holding every function and trigger of the old custom migrations, then `pnpm db:client:migration:export`.
3. Set the new entry's `through` to the `when` of the last migration in the new `meta/_journal.json`. Migrations added later run on every database.
4. Run `pnpm db:release-fixture` from `frontend/`, since the fixture names a migration of the old set.
5. `migrate.test.ts` checks that a database migrated by the legacy sets ends with the schema of a new one and keeps its rows.

A compaction breaks the SDK's databases kept across runs, which only know the old set, so it gets an entry under `### Breaking changes in the SDK`.

### A migration that fails on a device

`releaseFixture.test.ts` migrates `frontend/app/db/releaseFixture.sql`, the rows of both demo wallets as the last release stored them, and fails if a migration throws or loses a row, so CI refuses to deploy it. `pnpm db:release-fixture` writes the fixture again, at every release.

A migration can still fail on one device, such as when an `ALTER TABLE` rewriting a large table runs out of memory. Every migration runs in one transaction, so the database stays as the last release left it. The worker then opens it again without migrating and never writes it to disk, and the page, finding it behind (`isMigrated`), keeps it from the app. `DatabaseRescueModal` makes the user download a backup, one export file per wallet read from the columns the database holds, then delete the local database. After the reload, `DatabaseRestoreModal` imports the backup files of the wallets no account held, and skips the others, which download again.

### Upgrading PGlite

A new breaking version of PGlite can't open the data an older one wrote. Below 1.0 that is a new minor version, from 1.0 on a new major. The local database is named after the breaking version that writes it, `DB_NAME` in `frontend/app/db/name.ts`, and a test fails until `PGLITE_BREAKING_VERSION` there matches the installed package. Any other release keeps the data, but can move the Emscripten internals that `frontend/app/db/idbfs.ts` replaces, which `idbfs.test.ts` covers.

To move to a new breaking version, such as 0.5 to 0.6:

1. Install the old version under an alias next to the new one, with the `@electric-sql/pglite-tools` release whose peer dependency is that exact version: `pnpm add pglite-05@npm:@electric-sql/pglite@0.5.8 pglite-tools-05@npm:@electric-sql/pglite-tools@0.4.8`. Update `@electric-sql/pglite-tools` in the dev dependencies to the release matching the new version.
2. Bump `PGLITE_BREAKING_VERSION`.
3. Add an entry to `upgrades` in `frontend/app/db/upgrade.ts`, named `one.naito.wallet@0.5`, newest first. It imports both aliased packages dynamically, so a normal boot never downloads them, then opens `idb://one.naito.wallet@0.5` with the old `PGlite` and returns the text of the old `pgDump`. See [PGlite's upgrade guide](https://pglite.dev/docs/upgrade).

On boot, the leader tab imports the newest older database it finds in one transaction, deletes it, then runs the migrations. Drop an entry, and its aliased packages, once no client is expected to still hold that version.

## License

[Functional Source License 1.1, Apache 2.0 Future License](LICENSE.md) — free to self-host and modify; may not be offered to third parties as a hosted or managed service. Each release converts to Apache 2.0 two years after publication.
