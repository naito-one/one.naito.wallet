# Code practices

The rules code follows in every workspace. Tests have [rules of their own](test-practices.md), and so does the [interface](ui.md).

## Code

- **Drizzle over raw SQL.** Queries use Drizzle's builders, `INSERT ... SELECT` and `ON CONFLICT` included. A raw `sql` template is only for what Drizzle can't express, such as `set_config`, and for the live query system, which needs plain SQL.
- **Name every computed column of a live query with `.as()`.** A live query becomes a view, and Postgres names an unnamed expression after a function in it, such as `coalesce`. Two columns named alike in one select make the view fail with "column specified more than once".
- **A chart draws once, from every query it reads.** Chart.js restarts its animation on each update, so a chart that redraws when a late query answers visibly reloads. The component waits for every query behind the chart with `useFirstSync` and shows a skeleton until then. A query whose parameters depend on other rows, such as a records query starting where the budgets' periods start, answers a second time once those rows arrive. Its `pending` is true while it runs again, and its `rows` still hold the previous query's answer. Keep the previous values while a query is pending, with a computed that returns its `previous` argument, and keep the skeleton while there is no previous value yet. `useStatisticsView`'s `view`, `Projections.vue`'s `records` and the budget page's `figures` do this.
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

## GitHub workflows

- **Pin every action to a commit.** Whoever controls an action's repository can move its tags, and an action can read the secrets of the job it runs in. Write the commit, then the version as a comment: `uses: actions/checkout@d23441a… # v6.1.0`. `gh api repos/actions/checkout/commits/v6.1.0 --jq .sha` gives the commit of a version.

## Backend services

One directory per resource, named in the plural like its path: `wallets/` serves `/api/wallets`. `wallets/` is the reference.

- `encore.service.ts` declares the service and nothing else, under a block comment describing it. Encore publishes that comment as the service's documentation, so every service has one.
- `<name>.controller.ts` holds the endpoints: request and response types, `getAuthData()`, and turning a missing result into an `APIError`. No queries.
- `<name>.service.ts` holds plain exported functions that take the caller's user id as an argument and return data. No `encore.dev/api` imports.

Endpoints return the resource directly, never a `{ success, result }` envelope, and fail by throwing an `APIError` with the right code rather than catching and rewrapping everything as `aborted`. A read of synchronised rows goes through that table's sync registration (`getSyncTable` and `createDrizzleSyncStore`) instead of a second hand-written query, so it can never return more than the stream would.

Encore's static analyser does not infer generics. `authHandler` and similar must be called with explicit type arguments and assigned to a named const, or the build fails with "generic functions are not yet supported".
