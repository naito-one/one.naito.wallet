# naito Wallet

The README, imported below, indexes the developer docs in `docs/`. This file only adds what is specific to working as an agent; anything a developer needs goes in those docs instead. Read a doc when the work reaches its area, rather than up front. Backend-specific Encore guidance is in `backend/.claude/CLAUDE.md` (CLI-generated, do not hand-edit).

@README.md

## Docs and tracking

- **Current progress** is on the [Trello board](https://trello.com/b/wGwOItBV/naito-wallet), which you can access through MCP. Read it for context freely; create, move or comment on cards only when explicitly asked.
- **Pending decisions** are in `docs/living/decisions.md`, along with the reasoning behind settled ones and the alternatives that were rejected. Check it before proposing a design change — it may already have been weighed.
- **Keep the markdown in `docs/` up to date** as part of doing the work, not afterwards. A change to the schema, the sync engine or the crypto design should land with the doc edit that reflects it. Specs describe the current design; rationale, rejected options and open questions go in `decisions.md`. When cleaning up a spec, move its history there rather than deleting it.
- **The code practices, test practices and interface rules** are in `docs/development/code-practices.md`, `test-practices.md` and `ui.md`. The skills below load them at the moment they apply.
- **Add an entry to `CHANGELOG.md`'s `[Unreleased]` section** for any user-visible change, as part of the same commit — same rule as the other docs. Internal refactors, docs-only, test-only and devops changes don't need one. Order sections like the explanation lists them.

## Package managers differ per workspace

- The repo root uses **pnpm** (`pnpm-lock.yaml`), for root-level tooling only: Prettier, husky and the pre-commit hook. It has no `pnpm-workspace.yaml` and doesn't install `backend/` or `frontend/`'s dependencies.
- `backend/` uses **npm** (`package-lock.json`), because of an Encore bug that otherwise would make pnpm the choice there too.
- `frontend/` and `sdk/` use **pnpm** (`pnpm-lock.yaml`, `pnpm-workspace.yaml`)

Never run `npm` in `frontend/`, `sdk/` or the root, or `pnpm` in `backend/`.

## Backend

Run from `backend/`.

| Command                     | What it does                                                                                                                                                                                                                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `encore run`                | Start the app against a local Postgres that Encore provisions                                                                                                                                                                                                                                               |
| `encore check`              | Compile + boot + health-check without leaving anything running. Use this to verify a change builds. It hangs while the user's `encore run` is up, so first check `http://localhost:4000/__encore/healthz`; if that answers 200, `encore run` has already rebuilt the change and you test against it instead |
| `npm test`                  | Vitest, without the `*.db.test.ts` suites. The sync engine tests are fully mocked — no database, no Encore runtime needed                                                                                                                                                                                   |
| `encore test`               | Vitest with Encore provisioning test infra, which adds the `*.db.test.ts` suites and gives them a database of their own. Use it after touching anything the database answers for, such as a registration's `visible` condition                                                                              |
| `npm run encore:client:gen` | Regenerate the typed API client into `../frontend/app/lib/client.ts`. Re-run after changing any endpoint signature                                                                                                                                                                                          |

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

## SDK

Run from `sdk/`.

| Command          | What it does                                                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`      | Vitest, against an in-memory PGlite and the frontend's `FakeServer`. About 15 s                                                                                                          |
| `pnpm typecheck` | `tsc` over the SDK and every frontend file it compiles in                                                                                                                                |
| `pnpm build`     | tsdown, into `dist/`. After adding an export, check that `dist/index.mjs` imports nothing outside `dependencies`, and that `dist/statement.mjs` and the chunk it loads import no package |

A change to a frontend file the SDK compiles in, such as the schema or a write function, needs `pnpm typecheck` and `pnpm test` here too.

## Skills that run on their own

- `code-practices`, right before writing or changing code, when the `tdd` skill isn't running it already.
- `ui-practices`, right before creating or changing what the UI shows or how it behaves, in or out of `tdd`.
- `migrations`, before changing either database schema or writing a migration.
- `comments`, as the last step of any change that touched code, the changelog or docs, after the typecheck and the tests and before reporting.

## Formatting

Write valid code and don't spend effort on its style: the pre-commit hook (`.husky/pre-commit`) runs the root's Prettier over every staged file, repo-wide. Never run a formatter yourself, neither `prettier --write` nor `prettier --check`, at any point of a task.

## Gotchas

- **`backend/encore.gen/` and `backend/.encore/` are CLI-regenerated.** Never edit them.
- **`shared/shared.ts` is the real file**; `backend/lib/shared.ts` and `frontend/app/lib/shared.ts` are symlinks to it. Edit the real path — writing through a symlink is refused.
- **Commits are the user's to make.** Do not run `git commit`, `git add` or `git push` unless explicitly asked.
