# naito Wallet

Local-first, end-to-end encrypted money tracking app. `backend/` is Encore (TypeScript) + Postgres + Drizzle; `frontend/` is Nuxt with PGlite as the local store. The public docs, including the architecture overview, are at https://naito.one/wallet/docs; the internal design docs live in `docs/`, starting with `docs/architecture-verbose.md`.

Backend-specific Encore guidance is in `backend/.claude/CLAUDE.md` (CLI-generated, do not hand-edit).

The README is the developer guide and is imported below; this file only adds what is specific to working as an agent. Put information useful to any developer in the README rather than here.

@README.md

## Docs and tracking

- **Current progress** is on the [Trello board](https://trello.com/b/wGwOItBV/naito-wallet), which you can access through MCP.
- **Pending decisions** are in `docs/decisions.md`, along with the reasoning behind settled ones and the alternatives that were rejected. Check it before proposing a design change — it may already have been weighed.
- **Keep the markdown in `docs/` up to date** as part of doing the work, not afterwards. A change to the schema, the sync engine or the crypto design should land with the doc edit that reflects it. Specs describe the current design; rationale, rejected options and open questions go in `decisions.md`. When cleaning up a spec, move its history there rather than deleting it.
- **Follow the README's code and test best practices.** A correction joins that list when it is a non-trivial rule about this workspace, which a developer here has to be told. A correction you need because of how you work as a tool, and that a developer would never have to read, goes in your own memory instead. When you can't tell the two apart, use your memory.
- **Do not touch the Trello board unless asked.** Reading it for context is fine; creating cards, moving them or commenting happens only on explicit request.
- **Add an entry to `CHANGELOG.md`'s `[Unreleased]` section** for any user-visible change, as part of the same commit — same rule as the other docs. Internal refactors, docs-only changes and test-only changes don't need one.

## Releasing

The root `package.json`'s `version` is the single canonical version for the app — it ships as one Docker image, so neither the backend nor the frontend carries its own. To cut a release: rename `CHANGELOG.md`'s `[Unreleased]` heading to `[X.Y.Z] - YYYY-MM-DD`, bump the root `package.json` to match, start a fresh empty `[Unreleased]` above it, run `pnpm db:release-fixture` in `frontend/` so the next release's migrations are tested against this one's data, and push to `prod`.

`.github/workflows/build-push-deploy.yml`'s `release` job then reads that version's section verbatim (via `scripts/get-release-notes.mjs`) and publishes it as a GitHub Release, tagged `vX.Y.Z`. It fails loudly if the version was bumped but the changelog wasn't. The same push uploads the Play bundle to the production track as a draft, the iOS build to TestFlight, and the SDK to npm as a staged version, which you approve in the package's Staged Packages tab on npmjs.com. When a release for that version already exists, the Android and iOS builds and the release are all skipped, so redeploying `prod` without a version bump — a hotfix — is safe and creates nothing.

## Package managers differ per workspace

- The repo root uses **pnpm** (`pnpm-lock.yaml`), for root-level tooling only: Prettier, husky and the pre-commit hook. It has no `pnpm-workspace.yaml` and doesn't install `backend/` or `frontend/`'s dependencies.
- `backend/` uses **npm** (`package-lock.json`), because of an Encore bug that otherwise would make pnpm the choice there too.
- `frontend/` and `sdk/` use **pnpm** (`pnpm-lock.yaml`, `pnpm-workspace.yaml`)

Never run `npm` in `frontend/`, `sdk/` or the root, or `pnpm` in `backend/`.

## Database migrations

The policy, commands and reset procedures are in the README's "Database migrations" section. On top of it:

- A column or table rename makes `drizzle-kit generate` ask interactively whether it is a rename or a drop and add, which you cannot answer. Finish the rest of the work, then tell the user they need to run the generate command themselves.
- When you regenerate or rewrite migrations, tell the user which resets it implies. Never reset a deployed database; `encore db reset` on the local one is fine, then verify the result by querying the database directly rather than trusting the log.

## Backend

Run from `backend/`.

| Command                     | What it does                                                                                                                                                                                                                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `encore run`                | Start the app against a local Postgres that Encore provisions                                                                                                                                                                                                                                               |
| `encore check`              | Compile + boot + health-check without leaving anything running. Use this to verify a change builds. It hangs while the user's `encore run` is up, so first check `http://localhost:4000/__encore/healthz`; if that answers 200, `encore run` has already rebuilt the change and you test against it instead |
| `npm test`                  | Vitest, without the `*.db.test.ts` suites. The sync engine tests are fully mocked — no database, no Encore runtime needed                                                                                                                                                                                   |
| `encore test`               | Vitest with Encore provisioning test infra, which adds the `*.db.test.ts` suites and gives them a database of their own. Use it after touching anything the database answers for, such as a registration's `visible` condition                                                                              |
| `npm run encore:client:gen` | Regenerate the typed API client into `../frontend/app/lib/client.ts`. Re-run after changing any endpoint signature                                                                                                                                                                                          |

### Services

One directory per resource, named in the plural like its path: `wallets/` serves `/api/wallets`. `wallets/` is the reference.

- `encore.service.ts` declares the service and nothing else, under a block comment describing it. Encore publishes that comment as the service's documentation, so every service has one.
- `<name>.controller.ts` holds the endpoints: request and response types, `getAuthData()`, and turning a missing result into an `APIError`. No queries.
- `<name>.service.ts` holds plain exported functions that take the caller's user id as an argument and return data. No `encore.dev/api` imports.

Endpoints return the resource directly, never a `{ success, result }` envelope, and fail by throwing an `APIError` with the right code rather than catching and rewrapping everything as `aborted`. A read of synchronised rows goes through that table's sync registration (`getSyncTable` and `createDrizzleSyncStore`) instead of a second hand-written query, so it can never return more than the stream would.

### Migrations

`0001_triggers.sql` is custom and generates the sync triggers with PL/pgSQL loops over a table-name array. A new synced table needs the same loops run over its name, in a new custom migration.

A change to wallet data usually touches both schemas. A new value goes only in `frontend/app/db/schema.ts`, since on the server it lives inside `payload`; a new table goes in both, with a registration on each side (`backend/sync/tables/` and `frontend/app/sync/registry.ts`); a new foreign key goes only in the server's, since the client schema has no constraints beyond primary keys.

## Frontend

Run from `frontend/`.

| Command                        | What it does                                                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`                     | Dev server                                                                                                                                                                           |
| `pnpm build` / `pnpm generate` | SSR build / static generation. `generate` is what CI runs, and its output is embedded into the backend Docker image                                                                  |
| `pnpm preview`                 | Serve a built app                                                                                                                                                                    |
| `pnpm typecheck`               | `vue-tsc` over the whole app, `.vue` files included. Run it once a change is done. TypeScript stays on 6, since `vue-tsc` doesn't run on 7                                           |
| `pnpm test`                    | Vitest. The sync engine tests run against an in-memory PGlite and a fake server, the session tests against a fake accounts server and an in-memory `localStorage`, no backend needed |

To run one test and see its `console.log` output, use `pnpm exec vitest run <file> -t '<name>' --reporter=verbose`. The default reporter drops the output of passing tests, even with `--silent=false`.

`postinstall` runs `nuxt prepare` automatically.

### Local database

`app/db/schema.ts` is the client's schema: every synced table, with wallet data and known users in plaintext, plus the local-only `sync_outbox` and `sync_cursors`. `app/db/migrations/0001_triggers.sql` is custom and installs the sync triggers on every table through a table-name array, like the backend's; a new synced table needs them too, the same way as on the backend.

The app never sets `op_time` and never talks to the sync engine directly: it writes to PGlite, and the engine opens the stream of the wallet named by the route's `walletId` parameter. See `docs/architecture-verbose.md`.

### Native binding pin

`@rolldown/binding-linux-x64-gnu` is pinned as a plain **devDependency**, not an `optionalDependencies` entry. This is deliberate and load-bearing: pnpm's `minimumReleaseAge` policy combined with a known pnpm bug silently drops optional dependencies that fail the age check, which breaks `nuxt prepare` in CI with a "Cannot find native binding" error. Declaring it non-optional is the only fix that worked. It is also listed in `pnpm-workspace.yaml`'s `minimumReleaseAgeExclude`.

## SDK

Run from `sdk/`.

| Command          | What it does                                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| `pnpm test`      | Vitest, against an in-memory PGlite and the frontend's `FakeServer`. About 15 s                                 |
| `pnpm typecheck` | `tsc` over the SDK and every frontend file it compiles in                                                       |
| `pnpm build`     | tsdown, into `dist/`. Check that `dist/index.mjs` imports nothing outside `dependencies` after adding an export |

A change to a frontend file the SDK compiles in, such as the schema or a write function, needs `pnpm typecheck` and `pnpm test` here too.

## Formatting

Prettier, its one plugin (`prettier-plugin-tailwindcss`, for class sorting) and husky are installed only at the repo root (`pnpm install` there). Neither `backend/` nor `frontend/` carries its own copy, its own `.prettierrc` or its own `.prettierignore` — the single root `.prettierrc` and `.prettierignore` cover the whole repo, since Prettier resolves config and ignore rules per file regardless of which directory it's invoked from. There is no per-workspace `format` script; running `prettier --write .` from the root is the only way to bulk-format, and you shouldn't need to run it.

Write valid code and don't spend effort on its style. A pre-commit hook (`.husky/pre-commit`) formats every staged file before each commit, repo-wide, in one pass. Since commits are the user's to make, you never run a formatter yourself during a task — not once, not while working, not as a last step before reporting. `prettier --write` and `prettier --check` both add nothing: the hook already covers every file it owns, and a formatter turns valid input into valid output, so there is nothing to confirm either way. A task has no formatting step at all, which makes the order write, typecheck, test, report.

## Comments

Comments are the `comments` skill's job. Run it as the last step of any change that touched code, after the typecheck and the tests, before reporting.

## Gotchas

- **`backend/encore.gen/` and `backend/.encore/` are CLI-regenerated.** Never edit them.
- **`shared/shared.ts` is the real file**; `backend/lib/shared.ts` and `frontend/app/lib/shared.ts` are symlinks to it. Edit the real path — writing through a symlink is refused.
- **Encore's static analyser does not infer generics.** `authHandler` and similar must be called with explicit type arguments and assigned to a named const, or the build fails with "generic functions are not yet supported".
- **Commits are the user's to make.** Do not run `git commit`, `git add` or `git push` unless explicitly asked.
