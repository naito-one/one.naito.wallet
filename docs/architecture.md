# How Naito Wallet works

Naito Wallet is a personal finance app that keeps your data on your own device and encrypts it before it leaves. The server stores and relays what your devices send it, but it can't read your accounts, records or amounts. This page explains how the pieces fit together. The cryptography is specified in the [security whitepaper](security-whitepaper.md), and this page links to it rather than repeating it.

## The big picture

```mermaid
flowchart LR
  subgraph Browser
    UI[App pages] -->|read and write| DB[(Local database)]
    DB --> Sync[Sync engine]
    Sync <--> Codec[Encryption]
    Keys[Keyring] --> Codec
    Rotation[Key rotation] --> Sync
  end
  subgraph Server
    API[REST endpoints]
    Stream[Sync endpoint]
    PG[(Postgres)]
    API --> PG
    Stream <--> PG
  end
  Codec <-->|encrypted rows| Stream
  Keys -->|login, keys, grants| API
  Rotation -->|rotation lock| API
```

The app never waits for the network. Every page reads from and writes to a database in the browser. A sync engine copies changes between that database and the server in the background, and encrypts and decrypts rows on their way through. When you are offline, your changes wait in the local database and go out once you reconnect.

## The data

Your data lives in **wallets**. A wallet holds accounts, categories, labels, debts, planned payments and records, and it is the unit of sharing: you share a whole wallet with someone, never a single record.

Each user also holds a few rows of their own:

- **Wallet grants**, one per wallet you hold. A grant says which access level you have, and carries the wallet's key encrypted for you and signed by the wallet's owner.
- **Known users**, the people whose identity you have verified, so you can share wallets with them.

Every synchronised row has the same four bookkeeping fields:

| Field       | Meaning                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------ |
| `id`        | A random UUID, chosen by the device that created the row                                   |
| `op_time`   | When the row was last changed, by the clock of the device that changed it                  |
| `deleted`   | Whether the row is deleted. A deletion is an ordinary change, so it syncs like any other   |
| `synced_at` | When the server last stored the row, by the server's clock. Only the server ever sets this |

## Domains

The server sorts every row into a **domain**, which decides who may read and write it. There are two kinds:

- A **user domain** holds one user's own rows: their grants, the grants they issued, and their known users. Only that user can reach it.
- A **wallet domain** holds the contents of one wallet. Every user holding a grant on that wallet can read it, and the grant's access level decides whether they can also write to it.

A domain is also the unit the sync engine works in: it downloads, uploads and tracks progress per domain.

## Where each piece of data is readable

| Place                    | What it holds                                                                                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Your device's database   | Everything, readable. This is the copy the app works on                                                                                                                                                                               |
| In transit to the server | Each row's content sealed in one encrypted `payload`, beside the bookkeeping fields and the ids of the rows it refers to                                                                                                              |
| The server's database    | The same as in transit. The server sees how many rows a wallet has, how they link to each other and when they changed, but not what they say. See the whitepaper's [plaintext metadata](security-whitepaper.md#62-plaintext-metadata) |

Grants are the exception: they are stored as they are, because the wallet key inside them is already encrypted for its recipient, and the owner's signature stops the server from changing them.

## How a change travels

Say you add a record on your laptop, and your phone is online.

1. **The page writes the record to the local database.** It doesn't talk to the sync engine. A database trigger stamps the row's `op_time` and adds it to an outbox of changes waiting to upload.
2. **The sync engine uploads the outbox.** It encrypts each row with its wallet's key and sends rows in batches, parents before children, so the server never receives a record before the account it belongs to.
3. **The server checks and stores the batch,** in one transaction. It checks that your session is still valid and that your grant lets you write to the wallet. It puts back any field you aren't allowed to change, such as which wallet the row belongs to. It refuses a row it can't read, a row dated far in the future, and every row if you may only read the wallet. It then stores each other row unless it already holds a newer version, and stamps `synced_at`.
4. **The server acknowledges the batch,** listing the rows it refused and why. Your laptop removes the stored rows from its outbox.
5. **Postgres notifies the server that the rows changed.** The server pushes them to every other device connected to that wallet, after checking again that each one still has access.
6. **Your phone opens and stores the record.** It decrypts the row, checks that it belongs to the wallet it arrived for, and stores it unless it already holds a newer version. The page showing your records updates by itself, because pages read the local database through live queries.

### Conflicts

When two devices change the same row, the change with the later `op_time` wins, on every device and on the server. The comparison happens inside the database on both sides, so a slow upload can never overwrite a newer change. Conflicts are resolved per row, not per field: if you rename an account on one device and change its colour on another, one of the two changes is lost.

A deletion is a change like any other, so the server keeps every deleted row as a tombstone: its identifiers, references and sync columns, with nothing sealed in its payload. A device that comes back after months with an edit made before the deletion loses to it; an edit made after it wins. The server never holds what the user deleted, so someone given access to the wallet later can't read it either.

### Catching up after being offline

Each device remembers, per table and domain, the newest `synced_at` it has received. When it reconnects it asks for everything stored since then, and the server sends those rows before any live change. Because `synced_at` is the server's clock, a device whose own clock is wrong still catches up correctly.

## The sync connection

The sync engine talks to the server over WebSockets at `/api/sync`. Each WebSocket carries one domain with all its tables: the user's carries their known users, wallets and grants, and a wallet's carries its accounts, records and the rest. On opening one, the client says which domain it wants and the newest `synced_at` it holds of each table. The server checks access, sends the rows changed since then, parents before children, and then pushes changes as they happen. In the other direction, the client sends batches, which can hold rows of several tables, and the server acknowledges each one.

A device always keeps the user's connection open, because its grants and known users decide which wallet keys the device holds. It opens a wallet's connection when a page shows the wallet, when the wallet has changes waiting to upload, or when you asked to keep that wallet available offline.

When something goes wrong with the whole connection, the server sends the reason and closes it. When only some rows of a batch are wrong, the server stores the others and lists those rows with the reason in its acknowledgement. Either way, the client decides what to do from the reason:

| Reason                  | What the client does                                                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Session ended           | Stops syncing and asks you to log in again                                                                                              |
| No access               | Stops trying that wallet until your grants change                                                                                       |
| Wallet being rekeyed    | Waits until the rotation is over, keeping your changes                                                                                  |
| Row dated in the future | Dates the row again if your clock has gone back since. Otherwise keeps it, warns you that your clock is ahead, and sends it again later |
| Row refused for good    | Goes back to the server's version of the row, or removes the row if the server never had it, and tells you it wasn't saved              |
| Anything else           | Tries again later, waiting longer each time                                                                                             |

## Encryption and keys

The whitepaper specifies the cryptography. In short:

- Your **account keys** are derived from your password on your device. The server sees your public keys and a second key derived from the password, which proves you know it but reveals nothing about the keys that decrypt your data.
- Each wallet has its own **wallet key**, which encrypts every row in it. You receive it through your grant, encrypted for you and signed by the wallet's owner, and your device only accepts it after checking that signature against an owner you have verified.
- The **keyring** in the app unwraps the wallet keys from your grants and holds them in memory. When your grants change, it unwraps them again.
- **Encryption sits at the edge of the sync engine.** Rows are sealed just before they are sent and opened just after they arrive, so the rest of the app only sees readable rows. A row that arrives before its key, for example because the owner shared the wallet with you before you verified them, waits encrypted on the device until the key arrives.

## Sharing and revoking

To share a wallet, its owner encrypts the wallet key for the other person and uploads a signed grant. Their device picks the grant up through its own user domain and can then read the wallet. Only the owner issues grants, and a grant can be read-only.

Taking access away has to change the wallet key, because the person losing access may have kept the old one. This is a **key rotation**, run by one of the owner's devices:

1. The device takes a **rotation lock** on the wallet through the REST API. While it holds the lock, the server refuses the wallet to every other session, so nobody writes under the old key or downloads rows they can't open yet. Their changes wait on their devices.
2. The owner confirms who keeps access.
3. The device makes a new wallet key, downloads the whole wallet, encrypts every row again under the new key and uploads it.
4. It issues new grants to the people who keep access, and releases the lock.

A rotation survives the device restarting or going offline, and another of the owner's devices can take it over if the first one is lost. The whitepaper's [revocation](security-whitepaper.md#83-revocation-and-key-rotation) section covers the guarantees.

## Sessions, devices and tabs

Logging in creates a **session**. The server checks the session again before every row it accepts and every row it sends, so logging out, or changing your password on another device, cuts off a connection that is already open. An account whose subscription ended can still download its wallets, but the server refuses its uploads once a grace period of 7 days is over. During the grace period it can't change who its wallets are shared with or its password, since both start a key rotation, but a rotation already started can finish. Deleting the account is always possible, and deletes every wallet it owns.

When you log in, you say whether you trust the device. On a trusted device, the session and the local database stay after you close the app. On an untrusted one, closing the tab logs out and clears the local database.

All tabs of the app in one browser share one local database. It runs in a background worker of one tab, chosen by election, and the other tabs send it their queries. When that tab closes, another one takes over. Each tab runs its own sync engine against the shared database.

## The server

The server is one [Encore](https://encore.dev) application written in TypeScript, backed by Postgres. Its services are:

| Service    | Responsibility                                                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth`     | Identifies the caller of every authenticated request from their session token                                                                         |
| `sessions` | Logging in and out                                                                                                                                    |
| `users`    | Registering accounts, publishing public keys, changing the password, and the paid-user count                                                          |
| `sync`     | The sync endpoint, and a registration per synchronised table that says how its rows are protected                                                     |
| `wallets`  | Fetching wallets, and the rotation lock                                                                                                               |
| `deposits` | Payments: starting them, crediting them from provider webhooks or by an admin, charging the renewals of card payments every few hours, and cancelling |
| `cleanup`  | Hard deleting, every few hours, the rows no device can bring back, expired sessions, and deposits nobody pays any more                                |
| `spa`      | Serving the app itself on every path no other endpoint claims                                                                                         |

Most of what the server knows about a table lives in its sync registration: which domain a row belongs to, who may read and write that domain, and which fields a user may not change. The sync engine itself is generic and knows nothing about wallets beyond these registrations.

Postgres does the work that has to be atomic. Triggers keep the newer of two versions of a row, stamp `synced_at`, and announce every change on a channel the sync service listens to.

## Running it

The app ships as one Docker image: the server, with the app built as static files inside it. It needs a Postgres database and applies its own migrations when it starts. [Self-hosting](self-hosting.md) sets up a new environment from scratch.

## Where to find things in the code

| Part                            | Location                                                   |
| ------------------------------- | ---------------------------------------------------------- |
| App pages and components        | `frontend/app/pages/`, `frontend/app/components/`          |
| Local database and its triggers | `frontend/app/db/`                                         |
| Sync engine                     | `frontend/app/sync/engine.ts`, `connection.ts`, `store.ts` |
| Encryption at the sync boundary | `frontend/app/sync/codec.ts`                               |
| Keyring and account keys        | `frontend/app/lib/keyring.ts`, `frontend/app/lib/crypto/`  |
| Login and sessions              | `frontend/app/lib/session.ts`                              |
| Wallet rules the engine runs    | `frontend/app/sync/walletRules.ts`                         |
| Key rotation                    | `frontend/app/sync/rotation.ts`                            |
| Server sync engine              | `backend/sync/engine.ts`                                   |
| Per-table rules                 | `backend/sync/tables/`                                     |
| Database schema and triggers    | `backend/db/schema.ts`, `backend/db/migrations/`           |
| Payments and providers          | `backend/deposits/`, `postfinance.ts`, `renewals.timer.ts` |
