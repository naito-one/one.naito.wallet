# naito Wallet

![naito Wallet: money tracking for the many, end-to-end encrypted](docs/assets/feature.png)

naito Wallet is a private money tracking and budgeting app that never asks for your bank login. Your device encrypts everything end-to-end before it syncs, so our servers in Switzerland only store what they can't read. It works offline, imports your bank's CSV or Excel files and the exports of apps like YNAB, tracks what friends owe you, and handles budgets, recurring payments and several currencies. No ads, no tracking, no AI.

Use it for free on one device at [wallet.naito.one](https://wallet.naito.one) or with the [Android APK](https://github.com/naito-one/one.naito.wallet/releases), and pay CHF 3 a month to sync and share. If the app or its code is useful to you, paying for it is also how you support its development. [naito.one/wallet](https://naito.one/wallet) tells the rest, and the [documentation](https://naito.one/wallet/docs) holds the user guide, the security whitepaper and the architecture overview. The code is source available and you can host it yourself; each release becomes Apache 2.0 two years later.

## Stack

- **Backend**: [Encore](https://encore.dev) (TypeScript) + Postgres + Drizzle, deployed as a Docker image
- **Frontend**: Nuxt, with [PGlite](https://pglite.dev) as the local-first client store
- **Sync**: a generic realtime engine (`backend/sync/`, `frontend/app/sync/`) — Postgres `LISTEN`/`NOTIFY` over an Encore streaming API, last-write-wins conflict resolution
- **SDK**: `sdk/`, the frontend's sync engine and write functions compiled into a Node package for API keys

## Docs

What shipped in each release is in the [changelog](CHANGELOG.md), which the site also shows at [naito.one/wallet/changelog](https://naito.one/wallet/changelog).

Developing and understanding the codebase, in `docs/development/`:

- [Setting up](docs/development/setup.md) — installing and running each workspace, and the local secrets and settings
- [Architecture](docs/development/architecture.md) — every detail of how the system is built
- [Code practices](docs/development/code-practices.md) — the rules code follows
- [Test practices](docs/development/test-practices.md) — the rules tests follow
- [Interface rules](docs/development/ui.md) — the rules every screen of the app follows
- [Database](docs/development/database.md) — migrations, compacting them, a migration failing on a device, and upgrading PGlite
- [Frontend builds](docs/development/frontend-builds.md) — build environments, the Android and iOS apps, and the app icons
- [Debugging and measuring tools](docs/development/tools.md) — browser scripts, test wallets and profiling on a phone
- [Statistics dashboards](docs/development/dashboards.md) — Grafana's dashboards and alerts
- [Releasing](docs/development/releasing.md) — cutting a release, and what a push to `prod` publishes
- [Secrets](docs/development/secrets.md) — every secret, where it is set and where it comes from
- [The SDK](sdk/README.md), as its users read it on npm

Translations, in `docs/translations/`: one glossary per locale, saying how it renders the app's recurring terms.

Living documents, in `docs/living/`:

- [Design decisions](docs/living/decisions.md) — why the design is the way it is, and what's still open
- [Database transitions](docs/living/database-transitions.md) — columns and tables a release stopped using, which a later release has to remove
- [Font sizes](docs/living/font-sizes.md) — where the decision on the interface's font sizes stands
- [WEBCAT](docs/living/webcat.md) — the design for letting browsers check the web app against a signed list
- [VPS disk benchmark](docs/living/disk-benchmark.md) — whether the VPS disk carries the Bitcoin node and the app together

## License

[Functional Source License 1.1, Apache 2.0 Future License](LICENSE.md) — free to self-host and modify; may not be offered to third parties as a hosted or managed service. Each release converts to Apache 2.0 two years after publication.
