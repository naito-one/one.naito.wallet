# Naito Wallet

A local-first, end-to-end encrypted, self-hostable personal finance app.

**Status: early development.** The sync engine on both sides, the wallet data model, and the CI/deploy pipeline are built; the wallet interface and the end-to-end encryption layer are not yet implemented. See [`docs/roadmap.md`](docs/roadmap.md) for what's done and what's next.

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

Backend:

```bash
cd backend
npm install
encore run
```

Runs against a local Postgres that Encore provisions automatically. `npm test` runs the sync engine's test suite — fully isolated from Postgres and the Encore runtime, no infra needed.

Frontend:

```bash
cd frontend
pnpm install
pnpm dev
```

The frontend uses pnpm, not npm. The local database is PGlite, kept in the browser's IndexedDB and migrated at startup. A frontend served from `localhost` talks to the backend at `encore run`'s local address, so start the backend first. `pnpm test` runs the client sync engine's test suite against an in-memory PGlite and a fake server, with no backend needed.

There is no login screen yet, so nothing syncs until the browser holds a session. Register an account with `POST /api/users` (any username, a 32-byte salt and placeholder key material, all base64), then store the `{ token, userId }` it returns and reload:

```js
localStorage.setItem('nt1:wallet:session', JSON.stringify({ token, userId }))
```

After changing `frontend/app/db/schema.ts`, `pnpm db:migration:generate` writes the migration and rebundles what the app applies at startup. A migration edited after the app has run needs the site's IndexedDB cleared, since an applied migration is never run again.

## License

[Functional Source License 1.1, Apache 2.0 Future License](LICENSE.md) — free to self-host and modify; may not be offered to third parties as a hosted or managed service. Each release converts to Apache 2.0 two years after publication.
