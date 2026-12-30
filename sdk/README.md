# naito Wallet SDK

Read and write your [naito Wallet](https://naito.one/wallet) wallets from your own programs, with the same end-to-end encryption as the app. The SDK keeps a local copy of the wallets an API key reaches in an in-memory [PGlite](https://pglite.dev) database, so you query them with [Drizzle](https://orm.drizzle.team) and write through the app's own functions. The server only ever sees ciphertext.

Needs Node 22 or later.

```bash
npm install @naito.one/wallet-sdk
```

## Getting a key

In the app, open **Share**, then **Manage API keys**, and create a key. Pick the wallets it reaches and whether it may write to each. The key is shown once: keep it like a password. Anyone holding it can read those wallets.

## Reading

```ts
import { and, eq, gte } from 'drizzle-orm'
import { openWallet, schema } from '@naito.one/wallet-sdk'

const wallet = await openWallet({ apiKey: process.env.NAITO_API_KEY! })
await wallet.synced()

const march = await wallet.db
  .select()
  .from(schema.records)
  .where(
    and(
      eq(schema.records.deleted, false),
      gte(schema.records.datetime, new Date('2027-03-01')),
    ),
  )

await wallet.close()
```

Rows are never removed, only marked `deleted`, so filter them out. Amounts are `numeric` values as strings, negative for money going out.

## Writing

Write through the app's functions, inside a transaction. They keep the app's rules, such as writing both halves of a transfer.

```ts
import { insertRecord, toMoney } from '@naito.one/wallet-sdk'

await wallet.db.transaction((tx) =>
  insertRecord(tx, {
    accountId,
    categoryId,
    labelIds: [],
    value: toMoney('-12.50'),
    payee: 'Bakery',
    description: null,
    datetime: new Date(),
  }),
)
await wallet.synced() // waits for the upload too
```

A write queues its rows and returns at once. They upload in the background, and `wallet.status.pending` counts those still waiting. The server refuses a write to a wallet the key may only read, and the SDK then drops the row.

## Modes

| `mode`                | Downloads                                            | For                                                      |
| --------------------- | ---------------------------------------------------- | -------------------------------------------------------- |
| `'replica'` (default) | Every row of the key's wallets, then every change    | Queries, writes, anything                                |
| `{ since: cursors }`  | Only rows changed after `cursors`, then every change | Reacting to new rows, such as a scheduled job's next run |

```ts
const cursors = await wallet.cursors() // save these, they hold no wallet data
// next run
const wallet = await openWallet({ apiKey, mode: { since: cursors } })
```

In `since` mode, a write that needs a row the SDK didn't download fails, such as a record on an account that changed before `cursors`. It can't be combined with a database of your own, below, which already resumes where its last run stopped.

To keep a replica across runs, pass a PGlite database of your own. The SDK keeps its tables in the `wallet` schema, leaves your tables alone, and only downloads what changed since the last run:

```ts
import { PGlite } from '@electric-sql/pglite'
import { live } from '@electric-sql/pglite/live'

const pg = await PGlite.create('./data', { extensions: { live } })
const wallet = await openWallet({ apiKey, pg })
```

That database then holds your wallets in plaintext, so protect it like the key. Rows still waiting to upload when you `close` stay in it and upload on the next run.

## Following the sync

```ts
wallet.onStatus((status) => {
  if (status.lost.length) console.warn('No longer reaches', status.lost)
})
```

`wallet.status` reports what the sync engine sees: rows `pending` upload, whether it is `online`, wallets `refused` or `lost`, and whether the account is inactive or the key was deleted (`sessionEnded`). A wallet is `lost` when the key no longer reaches it, for example after its owner changed its key. A lost wallet only comes back with a new key. `synced({ timeout })` waits 30 s by default. When it times out, its error lists the tables that are still downloading or uploading.

Only one wallet can be open per process at a time.

## A full example

This program adds ten expenses, one every 5 seconds, to the first account of a wallet the key may write to. Run it with `NAITO_API_KEY=… node upload.mjs`, after `npm install @naito.one/wallet-sdk drizzle-orm`.

```js
import { and, eq, inArray } from 'drizzle-orm'
import {
  insertRecord,
  openWallet,
  schema,
  toMoney,
} from '@naito.one/wallet-sdk'

const wallet = await openWallet({
  apiKey: process.env.NAITO_API_KEY,
  // server: 'https://wallet.example.com', for a self-hosted server
})
wallet.onStatus(({ pending, refused, lost }) => {
  console.log({ pending, refused, lost })
})
// wait for the first download, so the queries below see every row
await wallet.synced()

const writable = Object.keys(wallet.access).filter(
  (walletId) => wallet.access[walletId] === 'write',
)
if (writable.length === 0) {
  throw new Error('The key may not write to any wallet')
}

const [account] = await wallet.db
  .select()
  .from(schema.accounts)
  .where(
    and(
      eq(schema.accounts.deleted, false),
      inArray(schema.accounts.walletId, writable),
    ),
  )
// a record's category has to belong to the same wallet as its account
const [category] = await wallet.db
  .select()
  .from(schema.categories)
  .where(
    and(
      eq(schema.categories.deleted, false),
      eq(schema.categories.walletId, account.walletId),
    ),
  )

for (let i = 1; i <= 10; i++) {
  await wallet.db.transaction((tx) =>
    insertRecord(tx, {
      accountId: account.id,
      categoryId: category.id,
      labelIds: [],
      value: toMoney(`-${i}.00`),
      payee: `Example ${i}`,
      description: null,
      datetime: new Date(),
    }),
  )
  await wallet.synced()
  console.log(`Uploaded record ${i} of 10`)
  if (i < 10) {
    await new Promise((resolve) => setTimeout(resolve, 5000))
  }
}

await wallet.close()
```

## What a key can't do

A key can't create, share or delete a wallet, and can't read the account's own data, such as the list of verified users. Its access is fixed when it is created. The [security whitepaper explains how API keys work](https://naito.one/wallet/docs/security-and-privacy/security-whitepaper#_84-api-keys), and [what deleting a key rotates](https://naito.one/wallet/docs/security-and-privacy/security-whitepaper#_83-revocation-and-key-rotation).

Deleting the key in the app stops it at once and changes the key of every wallet it reached that you own, so a copy of the key someone kept opens nothing new.

## Reading a bank file

`@naito.one/wallet-sdk/statement` reads the payments of a bank file in CAMT.053, MT940, OFX or QIF, with the readers of the app's import. It needs no API key and loads none of the SDK's dependencies, so it also runs in a browser.

```ts
import { readFile } from 'node:fs/promises'
import { moneyText, readStatementLines } from '@naito.one/wallet-sdk/statement'

const lines = readStatementLines([await readFile('statement.xml')])
for (const line of lines ?? []) {
  console.log(line.date, line.amount && moneyText(line.amount), line.payee)
}
```

`readStatementLines` takes the bytes of one or several files, and returns null when none of them is a bank file. An amount is a `numeric` string, negative for money going out. `moneyText` writes it without its trailing zeros.

## Versions and breaking changes

The SDK is the app's own client code, and it ships with the app under the same version number. The database schema and the write functions are the app's, unwrapped, so a release that changes them changes the SDK, often in a minor version. Every release that breaks the SDK lists what changed under **Breaking changes in the SDK** in its [release notes](https://github.com/naito-one/one.naito.wallet/releases). Pin an exact version, and read the notes before upgrading.

## License

[Functional Source License 1.1, Apache 2.0 Future License](https://github.com/naito-one/one.naito.wallet/blob/main/LICENSE.md).
