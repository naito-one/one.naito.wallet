# Setting up

How to install and run each workspace on your machine, and the secrets and settings the backend reads locally.

Both workspaces run on Node 26, as `frontend/package.json`'s `devEngines` and the CI workflows declare.

## Repo root

The repo root has its own `package.json`, for tooling that spans both workspaces and uses pnpm:

```bash
pnpm install
```

This installs Prettier (with its one plugin, `prettier-plugin-tailwindcss`, for class sorting) and husky, and sets up a git pre-commit hook (`.husky/pre-commit`) that formats what is staged before the commit is made, repo-wide. Unstaged changes in the same files stay out of the commit. It needs no further setup once run.

## Backend

```bash
cd backend
npm install
encore run
```

Runs against a local Postgres that Encore provisions automatically. `npm test` runs the suites that need no infrastructure, the sync engine's among them — fully isolated from Postgres and the Encore runtime. `encore test` runs those and the database suites, named `*.db.test.ts`, against a database of its own, separate from the one `encore run` uses.

The Encore CLI refuses to run a project whose `encore.dev` package is newer than itself. CI installs the CLI named by the `ENCORE_CLI_VER` repository variable, so that variable, the package and your own CLI move together. We stay on Encore 1, which `encore version update` would leave for Encore 2, so install a version by name: `curl -L https://encore.dev/install.sh | bash -s -- <version>`.

## Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

The frontend uses pnpm, not npm. The local database is PGlite, kept in the browser's IndexedDB and migrated at startup. A frontend served from `localhost` talks to the backend at `encore run`'s local address, so start the backend first. `pnpm test` runs the client sync engine's test suite against an in-memory PGlite and a fake server, with no backend needed.

`@rolldown/binding-linux-x64-gnu` is pinned as a plain **devDependency**, not an `optionalDependencies` entry. This is deliberate and load-bearing: pnpm's `minimumReleaseAge` policy combined with a known pnpm bug silently drops optional dependencies that fail the age check, which breaks `nuxt prepare` in CI with a "Cannot find native binding" error. Declaring it non-optional is the only fix that worked. It is also listed in `pnpm-workspace.yaml`'s `minimumReleaseAgeExclude`.

## SDK

```bash
cd sdk
pnpm install
pnpm test
```

The SDK, published to npm as `@naito.one/wallet-sdk`, has almost no code of its own: tsdown compiles the frontend's schema, migrations, sync engine and write functions into it, imported through the `~` alias. `sdk/src/database.ts` replaces the app's database module, which needs a browser, so the SDK must pass its own database to every function it calls. Its dependencies are the frontend's, pinned to the exact versions the frontend's lockfile installs, which a test checks. `npm run encore:client:gen` in `backend/` also writes `sdk/src/client.ts`, with only the endpoints tagged `sdk`, the ones an API key may call. CI stages the SDK on npm with every release, under the release's version, and it goes live once a maintainer approves it in the package's Staged Packages tab on npmjs.com.

`sdk/src/statement.ts` is a second entry, `@naito.one/wallet-sdk/statement`, with the bank statement readers of the import. A browser page loads it without the SDK's dependencies, so the files it compiles in must import no package.

The SDK exports the client schema and the functions listed in `sdk/src/index.ts` and `sdk/src/statement.ts` unwrapped, so a change to either can break the programs using it. Such a change gets a changelog entry under `### Breaking changes in the SDK`, which its users are told to read before upgrading.

## Local secrets and settings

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

[secrets.md](secrets.md) says where to get each of them. Leaving out a payment provider's secrets turns that provider off.

The bank account shown for bank and cash deposits, and the payee and email shown on a payment confirmation, are built into the frontend from `NUXT_PUBLIC_DEPOSIT_*` variables, which CI reads from the `DEPOSIT_*` repository variables. Copy `frontend/.env.example` to `frontend/.env`, whose placeholders are enough to develop with.

`OPEN_REGISTRATION=true` lets anyone sign up. Unset, only an invite link from `POST /api/invites` can create an account, so set it before `encore run` to sign up locally: `OPEN_REGISTRATION=true encore run`.

`OPEN_BETA=true` runs an open beta until `OPEN_BETA_END_DATE`, an ISO 8601 date such as `2027-04-01T12:00:00Z`. Until then, the app shows a feedback button and a toast at signup and login. The first `OPEN_BETA_SEATS` accounts that sign up get `OPEN_BETA_FREE_MONTHS` months for free, on a server with a payment provider. Once every seat is taken, only an invite link signs up until the end date, which the app gives as the launch date. The `open_beta` table counts the seats taken, so a redeploy doesn't give them out again. The Android and iOS apps are never part of the open beta, so a signup from one follows `OPEN_REGISTRATION` and gets no free months. The server refuses to boot when `OPEN_BETA=true` comes with a missing or invalid setting.

A deployed server must set `ENCORE_LOG=off` and `ENCORE_NOLOG=1`, which turn off Encore's request logs and its runtime's own logs, and its infra config (`backend/infra.<branch>.json`) must not have a `metrics` section or anything else that sends data to Encore Cloud or another service. Encore's request logs and traces hold a line per request with the account that made it, which the privacy policy promises we never keep; the app writes its own log through `backend/lib/log.ts` instead.

`STORAGE_LIMIT_MB` sets how many MB an account may store, 100 when unset, unless support gave it a limit of its own through `PUT /api/users/:username/storage-limit`.

`scripts/seed-deposits.sh <username>` replaces the deposits of a local account with one deposit in each state the subscription page shows, without going through Payrexx.
