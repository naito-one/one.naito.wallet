# Naito Wallet

A local-first, end-to-end encrypted, self-hostable money tracking app.

## Docs

The documentation, including the security whitepaper and the architecture overview, is at https://naito.one/wallet/docs.

- [`docs/architecture-verbose.md`](docs/architecture-verbose.md) — temporary verbose docs about every detail of the architecture
- [`docs/decisions.md`](docs/decisions.md) — why the design is the way it is, and what's still open
- [`docs/mobile-apps.md`](docs/mobile-apps.md) — the plan for the Android and iOS apps
- [`docs/glossaries/`](docs/glossaries/) — how each locale renders the app's recurring terms
- [`CHANGELOG.md`](CHANGELOG.md) — what shipped in each release

## Stack

- **Backend**: [Encore](https://encore.dev) (TypeScript) + Postgres + Drizzle, deployed as a Docker image
- **Frontend**: Nuxt, with [PGlite](https://pglite.dev) as the local-first client store
- **Sync**: a generic realtime engine (`backend/sync/`, `frontend/app/sync/`) — Postgres `LISTEN`/`NOTIFY` over an Encore streaming API, last-write-wins conflict resolution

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

### Local secrets and settings

`encore run` reads the backend's secrets from `backend/.secrets.local.cue`, which Git ignores:

```cue
PostFinanceSpaceId: "<space id>"
PostFinanceUserId: "<application user id>"
PostFinanceAuthKey: "<authentication key>"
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

- **The PostFinance secrets** come from a PostFinance Checkout test space. Without all three, the app offers no card, TWINT or PostFinance Pay, and a server with neither PostFinance nor BTCPay takes no payments and lets every account sync for free. In the space:
  1. Give the application user a role that can read payment method configurations, read and create transactions, read and delete tokens, read and create refunds, and read webhook encryption keys.
  2. Activate one payment method configuration for each method the app offers: card (Visa and Mastercard), TWINT and PostFinance Pay.
  3. Add a webhook URL pointing at `https://<domain>/api/deposits/postfinance`, with the domain of the environment that uses the space.
  4. Add two webhook listeners on that URL, both with payload signing on and "Notify Every Change" off: one on the Transaction entity at the states `FULFILL` and `FAILED`, one on the Refund entity at the state `SUCCESSFUL`.
- **The BTCPay secrets** let the server take Bitcoin through a BTCPay Server store. Without the first three, the app offers no Bitcoin. In BTCPay:
  1. Create an API key for the store with the permissions to create invoices, view invoices and manage invoice status (`btcpay.store.cancreateinvoice`, `btcpay.store.canviewinvoices`, `btcpay.store.canmanageinvoicestatus`).
  2. Add a store webhook pointing at `https://<domain>/api/deposits/btcpay`, with automatic redelivery on, a secret, and every event whose name starts with "Invoice". That secret is `BTCPayWebhookSecret`.
- **The store secrets** let the server sell the subscription through Google Play and the App Store. `StoreAccountKey` is any random string, such as 32 bytes in base64; changing it later stops older purchases from being restored on a new device. A store sells nothing without `StoreAccountKey` and its own secrets: `PlayServiceAccount` is the JSON key of a Google Cloud service account invited to the Play Console with permission to view financial data and manage orders, and the three `AppStore*` secrets are an App Store Connect in-app purchase key.
- **`AdminToken`** is what admin requests send in `X-Admin-Token`. Generate one with `npm run admin-token:generate` from `backend/`. A request that reads it while it is missing fails with a 500.

The bank account shown for bank and cash deposits, and the payee and email shown on a payment confirmation, are built into the frontend from `NUXT_PUBLIC_DEPOSIT_*` variables, which CI reads from the `DEPOSIT_*` repository variables. Copy `frontend/.env.example` to `frontend/.env`, whose placeholders are enough to develop with.

`OPEN_REGISTRATION=true` lets anyone sign up. Unset, only an invite link from `POST /api/invites` can create an account, so set it before `encore run` to sign up locally: `OPEN_REGISTRATION=true encore run`.

`OPEN_BETA=true` runs an open beta until `OPEN_BETA_END_DATE`, an ISO 8601 date such as `2027-04-01T12:00:00Z`. Until then, the app shows a feedback button and a toast at signup and login. The first `OPEN_BETA_SEATS` accounts that sign up get `OPEN_BETA_FREE_MONTHS` months for free, on a server with a payment provider. Once every seat is taken, only an invite link signs up until the end date, which the app gives as the launch date. The `open_beta` table counts the seats taken, so a redeploy doesn't give them out again. The server refuses to boot when `OPEN_BETA=true` comes with a missing or invalid setting.

A deployed server must set `ENCORE_LOG=off` and `ENCORE_NOLOG=1`, which turn off Encore's request logs and its runtime's own logs, and its infra config (`backend/infra.<branch>.json`) must not have a `metrics` section or anything else that sends data to Encore Cloud or another service. Encore's request logs and traces hold a line per request with the account that made it, which the privacy policy promises we never keep; the app writes its own log through `backend/lib/log.ts` instead.

`STORAGE_LIMIT_MB` sets how many MB an account may store, 100 when unset, unless support gave it a limit of its own through `PUT /api/users/:username/storage-limit`.

`scripts/seed-deposits.sh <username>` replaces the deposits of a local account with one deposit in each state the subscription page shows, without going through PostFinance.

### Statistics dashboards

Grafana shows the statistics of every environment. It runs in Coolify's Infrastructure One project with no domain, so open it through an SSH tunnel, `ssh -L 3000:127.0.0.1:3000 <server>`, then `http://localhost:3000`, and log in as `admin` with the password Coolify shows for the service. `grafana/` holds what it runs: `compose.yaml` is the Coolify service, and `setup.sh` creates its datasources on the server in `/data/naito-grafana`.

Grafana reads each environment's database as the `grafana` role, which can only read the statistics tables. The migration `0002_grafana.sql` grants it them whenever the role exists, so a role created after the migrations ran needs that file run by hand. A new statistics table needs its own grant there.

The dashboards are generated by `grafana/dashboards.py`. To change one, edit the script, run it, and copy `grafana/dashboards/` to `/data/naito-grafana/dashboards/` on the server, owned by `root:472` with mode `0640`. Grafana loads them within a minute, and refuses edits made in its interface.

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

### Profiling on a phone

`scripts/device-perf/perf.mjs` measures the Android app on a phone over adb and the DevTools protocol: boot timings, the SQL a page runs, DevTools traces and the backend traffic. Running it without arguments lists its commands. It needs the APK from `scripts/android.sh --live` and a build of the app with the instrumentation in `scripts/device-perf/instrumentation.patch`, which exposes the app's own functions to it and marks the timings it reads. The patch is never committed:

```bash
git apply scripts/device-perf/instrumentation.patch
cd frontend && NUXT_SITE_URL=http://localhost:3000 NATIVE=open pnpm exec nuxt generate && cd ..
node scripts/device-perf/perf.mjs serve &
node scripts/device-perf/perf.mjs setup 10000
node scripts/device-perf/perf.mjs cold 5
git apply -R scripts/device-perf/instrumentation.patch
```

Measure a generated build rather than `pnpm dev`, whose unbundled modules make every boot slower than a real one. `setup` signs up an account and gives it paid time in the local backend's database, since an account without paid time never syncs where payments are on.

### App icons

The web app's manifest icons, `apple-touch-icon.png` and the Android and iOS apps' icons are rendered from `frontend/public/favicon.svg`, after a root `pnpm install`.

```bash
node scripts/icons.mjs
```

### Frontend build environment

`import.meta.appEnv` is `'local' | 'dev' | 'prod'`, declared in `frontend/appEnv.d.ts` and replaced at build time. A build picks its value with `nuxt generate --envName dev` or `--envName prod`, which the `$env` overrides in `frontend/nuxt.config.ts` match; those overrides also set the site's base URL per environment. Anything built without `--envName`, the dev server included, is `'local'`. `.github/workflows/build-push-deploy.yml` passes the branch name, so the `dev` branch deploys a `'dev'` build and the `prod` branch a `'prod'` one.

`NATIVE=open`, `NATIVE=play` or `NATIVE=ios` builds the files that app bundles, where `import.meta.native` names the build instead of being false: a plain SPA with nothing prerendered and no service worker, talking to the server of the environment named by `--envName`. `.github/workflows/build-android.yml` builds the open APK and the Play AAB from them on GitHub's runners, on every push to `dev` or `prod`; `frontend/android/` is the Capacitor project it builds. A `prod` release gets the open APK attached. `.github/workflows/build-ios.yml` builds `frontend/ios/` for the simulator.

`scripts/android.sh` builds the same APK on your machine in Docker, so no local Java or Android SDK is needed, and installs it with `adb` on a phone connected over USB or wireless debugging. Its signing key lives in `~/.cache/naito-wallet-android`, so a phone holding an APK from GitHub has to uninstall it once. With `--live`, the app loads its pages from your dev server, and a saved change shows on the phone at once:

```bash
scripts/android.sh --live    # once, and again after a change under frontend/android/ or to the Capacitor plugins
cd backend && encore run
cd frontend && NATIVE=open pnpm dev
adb reverse tcp:3000 tcp:3000 && adb reverse tcp:4000 tcp:4000    # each time the phone reconnects
```

`adb reverse` makes the phone's `localhost` reach your machine's, which the WebView treats as a secure context, unlike a LAN address.

Development-only interface, such as the PGlite REPL and the test data seeder, is shown when `import.meta.appEnv !== 'prod'`. Nuxt's own `import.meta.dev` and `<DevOnly>` can't carry this: `nuxt build` forces `dev` to false whatever the config says, and the `<DevOnly>` markup is stripped out of every template that is not built by the dev server. So a deployed dev build has to check the environment itself.

There is no login screen yet, so nothing syncs until the browser holds a session. Register an account with `POST /api/users` (any username, a 32-byte salt and placeholder key material, all base64), then store the `{ token, userId }` it returns and reload:

```js
localStorage.setItem('nt1:wallet:session', JSON.stringify({ token, userId }))
```

### Code best practices

- **Drizzle over raw SQL.** Queries use Drizzle's builders, `INSERT ... SELECT` and `ON CONFLICT` included. A raw `sql` template is only for what Drizzle can't express, such as `set_config`, and for the live query system, which needs plain SQL.
- **Name every computed column of a live query with `.as()`.** A live query becomes a view, and Postgres names an unnamed expression after a function in it, such as `coalesce`. Two columns named alike in one select make the view fail with "column specified more than once".
- **The whitepaper's names, verbatim.** Where the [security whitepaper](https://naito.one/wallet/docs/security-and-privacy/security-whitepaper) names something, the code uses that exact name, even against TypeScript conventions: `KDF`, `SymEnc`, `KGenE`, `Encap`, `sHASH`, `PRG`, `K_wrap`. The exceptions are `MK` and `AK`, spelled out as `masterKey` and `authKey`. A primitive the whitepaper names is exported under that name, even if it only aliases a library function. Where the whitepaper sets no name, pick one name per concept, prefer the shorter one (`crypt` over `encryption`), and use it everywhere.
- **Durations through Luxon.** A period of a second or more, such as `GRACE_PERIOD`, is written as a Luxon `Duration` converted to ms, like `Duration.fromObject({ days: 7 }).toMillis()`, so its length reads at a glance.
- **Base64 through `Buffer`.** Never `btoa`/`atob`. The frontend converts only through `toBase64` and `fromBase64` in `frontend/app/utils.ts`. `fromBase64` returns a plain `Uint8Array`, which PGlite's `bytea` columns expect.
- **Base64 only at the API boundary.** Binary the server creates and reads itself, such as a token hash, stays a `Buffer` and goes in a `rawBytea` column.
- **Plural for collections, singular for one of them.** Tables, their Drizzle consts, sync registration names, API paths, services and controllers are plural: `wallet_grants`, `walletGrants`, `wallet_grants_held`, `/api/wallets`, `wallets.service.ts`. A type inferred from a schema and any custom type describe one row and are singular: `WalletGrant`, `Session`.
- **Namespace as `nt1`.** This covers Postgres custom settings (`nt1.remote`), browser storage keys (`nt1:wallet:session`) and similar identifiers. The product name stays in names, such as the database `one.naito.wallet`.
- **A string showing a count is a plural message.** Call it with the count as `t(key, count)` and write its en.ts value with one branch per English form, separated by `|`, even when the forms read the same, such as `'{n} selected | {n} selected'`. Other languages need branches English doesn't, and a translation can only have them when the en.ts value does.
- **A translation key is named after where it's shown.** Strings shown on a page live under `pages.<page>`, one shown in a component goes in `components.<folder><Component>`, such as `components.walletEntry` for `frontend/app/components/wallet/Entry.vue`. A string several places share goes in `general`. Moving markup into a component moves its keys with it, in every locale file.
- **Icon Bundle.** Every icon the interface uses is manually listed in `nuxt.config.ts`'s `icon.clientBundle.icons`. The icons a category can take come from `frontend/modules/categoryIcons.ts`.
- **An icon-only control goes through `IconButton` or `IconLink`.** They wrap a `UButton` or a `ULink` in a `UTooltip` and give both the tooltip and the accessible name from one `label` prop, so the two can never drift apart.
- **A choice from a list goes through `ItemPicker`, `TouchSelect` or `MenuSelect`.** `ItemPicker` is for a list worth searching, picking several or creating in, and opens as a modal on a small screen. `TouchSelect` is a `USelect` for a plain list of options, and `MenuSelect` a button opening one, such as a setting; both open like a native select on a touch screen. Neither focuses a field on its own, so the keyboard only opens when the user taps one.
- **Every overlay the user can dismiss calls `useModalHistory` with its `open` ref**, so the back button closes it instead of leaving the page. That covers each `UModal` and the mobile sidebar, but not popovers.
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

**Before the first deploy to `prod`**, which has not happened yet, migrations are regenerated from scratch rather than stacked: delete them all, generate one fresh schema migration, and recreate the custom ones on top. This keeps them compact while the schema changes quickly. It matters most in the frontend, which bundles every migration into `export.json` and applies them on each boot.

**After the first deploy to `prod`**, changes go through pull requests. While a PR is not merged on `dev`, regenerate the migrations it adds rather than stacking several. Once it is merged on `dev`, its migrations are final and are never edited or deleted. From then on only local databases need resetting; the `dev` and `prod` deployments never do, except in special cases.

There are two kinds of migration:

- **Schema migrations** are generated by `drizzle-kit generate` from the schema and keep the random name it picks. Don't write or edit them by hand.
- **Custom migrations** hold what Drizzle can't generate, such as triggers and functions. Create them with `drizzle-kit generate --custom --name=<name>` and give them a descriptive name. Drizzle can't recreate them, so when regenerating, set their SQL aside, delete the migrations folder including `meta/`, generate the fresh schema migration, then recreate each custom one under the same name and in the same order, and paste its SQL back.

**A migration must not break the release before it.** A rolling update runs the old and the new container against the same Postgres for a few seconds, and the new one migrates before the old one stops. So a rename or a drop takes two releases: the first stops using the column or table, the second removes it. This holds from the first deploy to `prod` on. Before that, a regenerated migration means a reset database, which breaks the old container anyway.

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

### Upgrading PGlite

A new breaking version of PGlite can't open the data an older one wrote. Below 1.0 that is a new minor version, from 1.0 on a new major. The local database is named after the breaking version that writes it, `DB_NAME` in `frontend/app/db/name.ts`, and a test fails until `PGLITE_BREAKING_VERSION` there matches the installed package. Any other release keeps the data, but can move the Emscripten internals that `frontend/app/db/idbfs.ts` replaces, which `idbfs.test.ts` covers.

To move to a new breaking version, such as 0.5 to 0.6:

1. Install the old version under an alias next to the new one, with the `@electric-sql/pglite-tools` release whose peer dependency is that exact version: `pnpm add pglite-05@npm:@electric-sql/pglite@0.5.8 pglite-tools-05@npm:@electric-sql/pglite-tools@0.4.8`. Update `@electric-sql/pglite-tools` in the dev dependencies to the release matching the new version.
2. Bump `PGLITE_BREAKING_VERSION`.
3. Add an entry to `upgrades` in `frontend/app/db/upgrade.ts`, named `one.naito.wallet@0.5`, newest first. It imports both aliased packages dynamically, so a normal boot never downloads them, then opens `idb://one.naito.wallet@0.5` with the old `PGlite` and returns the text of the old `pgDump`. See [PGlite's upgrade guide](https://pglite.dev/docs/upgrade).

On boot, the leader tab imports the newest older database it finds in one transaction, deletes it, then runs the migrations. Drop an entry, and its aliased packages, once no client is expected to still hold that version.

## License

[Functional Source License 1.1, Apache 2.0 Future License](LICENSE.md) — free to self-host and modify; may not be offered to third parties as a hosted or managed service. Each release converts to Apache 2.0 two years after publication.
