import { PGlite } from '@electric-sql/pglite'
import { live, type PGliteWithLive } from '@electric-sql/pglite/live'
import { eq } from 'drizzle-orm'
import { PgDialect } from 'drizzle-orm/pg-core/dialect'
import { drizzle } from 'drizzle-orm/pglite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import migrations from '../db/migrations/export.json'
import * as schema from '../db/schema'
import type { sync } from '../lib/client'
import { accountSuite, deriveAccountKeys } from '../lib/crypto/account'
import {
  grantMessage,
  grantSuite,
  unwrapDomainKey,
  wrapDomainKey,
  type Grant,
  type SignedGrant,
} from '../lib/crypto/grant'
import {
  CURRENT_AEAD_SUITE,
  HKDF_SHA512,
  PRG,
  SCRYPT,
} from '../lib/crypto/primitives'
import { P521_ECDH, P521_ECDSA } from '../lib/crypto/publicKey'
import { composeSuite } from '../lib/crypto/registry'
import {
  claimWallet,
  endSession,
  getDomainKey,
  setDomainKey,
  startSession,
} from '../lib/session'
import { delay } from '../lib/shared'
import {
  claimLocalWallets,
  createWallet,
  deleteWallet,
  forkWallet,
} from '../lib/wallet'
import { decode, encode } from './codec'
import type { WireStream } from './connection'
import { SyncEngine } from './engine'
import { syncTables, type ClientSyncTable, type Row } from './registry'
import { KeyRotation } from './rotation'
import { createLocalStore, type LocalDb } from './store'

// app/lib/wallet.ts writes to the app's own database, which is this test's in-memory one
vi.mock('~/db/database', () => ({
  get db() {
    return db
  },
}))

/**
 * Runs the real engine against a real in-memory PGlite with the app's migrations, so the triggers it relies on are exercised too. Only the server is faked
 */

// ---------------------------------------------------------------------------
// Test doubles
// ---------------------------------------------------------------------------

/**
 * One stream as the server side sees it: what the client sent, and a way to reply
 */
class FakeStream implements WireStream {
  readonly sent: sync.SyncInMessage[] = []
  closed = false
  private queue: sync.SyncOutMessage[] = []
  private waiting?: () => void

  constructor(
    readonly handshake: sync.SyncHandshake,
    private server: FakeServer,
  ) {}

  get key() {
    return `${this.handshake.table}:${this.handshake.domainId}`
  }

  async send(msg: sync.SyncInMessage) {
    this.sent.push(msg)
    this.server.received(this, msg)
  }

  reply(msg: Partial<sync.SyncOutMessage>) {
    if (this.closed) {
      return
    }
    this.queue.push({ rows: [], ...msg })
    this.wake()
  }

  // what the real engine does on any error
  fail(code: sync.SyncError['code']) {
    this.reply({ error: { code, message: code } })
    this.close()
  }

  close() {
    this.closed = true
    this.wake()
  }

  async *[Symbol.asyncIterator]() {
    while (true) {
      if (this.queue.length > 0) {
        yield this.queue.shift()!
      } else if (this.closed) {
        return
      } else {
        await new Promise<void>((resolve) => (this.waiting = resolve))
      }
    }
  }

  private wake() {
    const waiting = this.waiting
    this.waiting = undefined
    waiting?.()
  }
}

/**
 * Answers every handshake with its initial sync and acknowledges every batch, unless told otherwise, and logs what happened in order
 */
class FakeServer {
  readonly streams: FakeStream[] = []
  readonly log: string[] = []
  readonly stored: Row[] = []
  // initial sync per stream key, in the server's form
  initial = new Map<string, Row[]>()
  // stream keys whose handshake is refused
  refused = new Set<string>()
  // stream keys whose handshake fails with another code, such as `unavailable` for a wallet another session is rotating
  failures = new Map<string, sync.SyncError['code']>()
  // in ms
  ackDelay = 0
  acknowledge = true
  refuse?: (rows: Row[]) => boolean
  // what a batch `refuse` selects is refused with
  refuseCode: sync.SyncError['code'] = 'permission_denied'
  wallets: Row[] = []

  open = async (handshake: sync.SyncHandshake) => {
    const stream = new FakeStream(handshake, this)
    this.streams.push(stream)
    this.log.push(`open ${stream.key}`)
    setTimeout(() => {
      const failure = this.refused.has(stream.key)
        ? 'permission_denied'
        : this.failures.get(stream.key)
      if (failure) {
        stream.fail(failure)
      } else {
        // like the real server, a first sync leaves deleted rows out
        stream.reply({
          rows: (this.initial.get(stream.key) ?? []).filter(
            (row) => handshake.lastOnline || !row.deleted,
          ),
          initial: true,
        })
      }
    })
    return stream
  }

  received(stream: FakeStream, msg: sync.SyncInMessage) {
    this.log.push(`send ${stream.key}`)
    if (this.refuse?.(msg.rows)) {
      setTimeout(() => stream.fail(this.refuseCode))
      return
    }
    if (!this.acknowledge) {
      return
    }
    setTimeout(() => {
      this.stored.push(...msg.rows)
      this.log.push(`ack ${stream.key}`)
      stream.reply({ ack: msg.batch })
    }, this.ackDelay)
  }

  opened(key: string) {
    return this.streams.filter((s) => s.key === key)
  }

  current(key: string) {
    return this.opened(key).find((s) => !s.closed)
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const USER = '11111111-1111-4111-8111-111111111111'
const WALLET = '22222222-2222-4222-8222-222222222222'
// fast suites, since nothing here needs a password stretched
const KEYS = deriveAccountKeys(
  new Uint8Array(32),
  new Uint8Array(32),
  accountSuite(HKDF_SHA512, P521_ECDH, P521_ECDSA),
)
const PEER = '33333333-3333-4333-8333-333333333333'
const PEER_KEYS = deriveAccountKeys(
  new Uint8Array(32).fill(1),
  new Uint8Array(32),
  accountSuite(HKDF_SHA512, P521_ECDH, P521_ECDSA),
)
const SHARED_WALLET = '44444444-4444-4444-8444-444444444444'
const JANUARY = new Date('2026-01-01T00:00:00.000Z')

async function waitFor(
  predicate: () => boolean | Promise<boolean>,
  timeoutMs = 3000,
): Promise<void> {
  const start = Date.now()
  while (!(await predicate())) {
    if (Date.now() - start > timeoutMs) {
      throw new Error('timed out waiting for condition')
    }
    await delay(10)
  }
}

/**
 * The server's form of a local row, as a stream delivers it
 */
async function wire(table: ClientSyncTable, row: Row, syncedAt = new Date()) {
  return {
    ...(await encode(table, row, WALLET)),
    syncedAt: syncedAt.toISOString(),
  }
}

function account(overrides: Partial<schema.Account> = {}): schema.Account {
  return {
    id: crypto.randomUUID(),
    walletId: WALLET,
    name: 'Cash',
    color: 'green',
    currency: 'CHF',
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
    ...overrides,
  }
}

/**
 * The grant claiming WALLET, as a local row
 */
function grant(
  overrides: Partial<schema.WalletGrant> = {},
): schema.WalletGrant {
  return {
    id: crypto.randomUUID(),
    ...claim,
    opTime: JANUARY,
    deleted: false,
    ...overrides,
  }
}

/**
 * What logging in anew does, on another device or after a reload: no domain key is held
 */
function loginAgain() {
  void startSession({ token: 'token', userId: USER }, 'test', KEYS)
}

// USER's entry for PEER, as the local database holds it
function knownPeer(
  overrides: Partial<schema.KnownUser> = {},
): schema.KnownUser {
  return {
    id: crypto.randomUUID(),
    ownerId: USER,
    userId: PEER,
    signingPublicKey: PEER_KEYS.sign.publicKey,
    // only the signing suite is used
    accountSuite: composeSuite(SCRYPT, P521_ECDH, P521_ECDSA),
    nickname: 'Bob',
    verifiedAt: JANUARY,
    version: 1,
    opTime: JANUARY,
    deleted: false,
    ...overrides,
  }
}

// a grant PEER issued USER on `walletId`, as the local database holds it
function peerGrant(walletId: string, DOM_KEY_W: Uint8Array) {
  const issued: Grant = {
    walletId,
    userId: USER,
    grantedBy: PEER,
    accessLevel: 'write',
    grantedAt: JANUARY,
  }
  return grant({
    ...issued,
    ...wrapDomainKey(
      DOM_KEY_W,
      walletId,
      KEYS.crypt.publicKey,
      grantSuite(KEYS.suite.crypt),
    ),
    signature: PEER_KEYS.suite.sign.Sign(
      grantMessage(issued, KEYS.sign.publicKey),
      PEER_KEYS.sign.secretKey,
    ),
  })
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

let pg: PGliteWithLive
let db: LocalDb
let server: FakeServer
let engine: SyncEngine
let claim: SignedGrant

beforeEach(async () => {
  pg = (await PGlite.create({
    extensions: { live },
  })) as unknown as PGliteWithLive
  db = drizzle(pg as unknown as PGlite, { schema })
  // @ts-ignore same as app/db/database.ts
  await new PgDialect().migrate(migrations, db._.session, 'test')
  server = new FakeServer()
  engine = new SyncEngine({
    db: () => db,
    pg: () => pg,
    open: server.open,
    findWallets: async (ids) =>
      server.wallets.filter((w) => ids.includes(w.id as string)),
    retryDelay: 10,
  })
  // codec.ts needs a key to seal and open rows against, so tests stand in for login and for creating the wallet
  loginAgain()
  claim = claimWallet(WALLET)
})

afterEach(async () => {
  await engine.stop()
  await pg.close()
  endSession()
})

const outbox = () => db.select().from(schema.syncOutbox)

describe('local database', () => {
  it('stamps and queues a local write, and neither for a received row', async () => {
    await db.insert(schema.accounts).values({ ...account(), opTime: undefined })
    const received = account()
    await createLocalStore(db).applyRemote(syncTables.accounts, [received])

    const stored = await db.select().from(schema.accounts)
    const local = stored.find((a) => a.id !== received.id)!
    expect(local.opTime.valueOf()).toBeGreaterThan(JANUARY.valueOf())
    expect(stored.find((a) => a.id === received.id)!.opTime).toEqual(JANUARY)
    expect((await outbox()).map((o) => o.rowId)).toEqual([local.id])
  })

  it('lets a local edit supersede a row stamped by a clock ahead of ours', async () => {
    const future = new Date(Date.now() + 3_600_000)
    const received = account({ opTime: future })
    await createLocalStore(db).applyRemote(syncTables.accounts, [received])

    await db
      .update(schema.accounts)
      .set({ name: 'Edited' })
      .where(eq(schema.accounts.id, received.id))

    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.opTime.valueOf()).toBeGreaterThan(future.valueOf())
    expect(await outbox()).toHaveLength(1)
  })

  it('ignores a received row older than the stored one', async () => {
    const store = createLocalStore(db)
    const row = account({ opTime: new Date('2026-02-01T00:00:00.000Z') })
    await store.applyRemote(syncTables.accounts, [row])
    await store.applyRemote(syncTables.accounts, [
      { ...row, name: 'Stale', opTime: JANUARY },
    ])

    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Cash')
  })

  it('forgets everything in a wallet, rows reached through their parents included, and nothing of another wallet', async () => {
    const store = createLocalStore(db)
    const kept = account({ walletId: SHARED_WALLET })
    const forgotten = account()
    const spent = {
      id: crypto.randomUUID(),
      accountId: forgotten.id,
      categoryId: crypto.randomUUID(),
      value: '12.5000',
      datetime: JANUARY,
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    }
    await store.applyRemote(syncTables.accounts, [kept, forgotten], {
      stream: `accounts:${WALLET}`,
      syncedAt: JANUARY,
    })
    await store.applyRemote(syncTables.records, [spent], {
      stream: `accounts:${SHARED_WALLET}`,
      syncedAt: JANUARY,
    })
    await db.insert(schema.recordLabels).values({
      recordId: spent.id,
      labelId: crypto.randomUUID(),
    })

    const undecoded = (table: string, rowId: string, domain: string) => ({
      table,
      rowId,
      domain,
      opTime: JANUARY,
      wire: {},
    })
    await db
      .insert(schema.syncUndecoded)
      .values([
        undecoded('accounts', forgotten.id, WALLET),
        undecoded('wallets', WALLET, USER),
        undecoded('accounts', kept.id, SHARED_WALLET),
      ])

    await store.forgetWalletContents(WALLET)

    expect(
      (await db.select().from(schema.syncUndecoded)).map((e) => e.rowId),
    ).toEqual([kept.id])
    expect(await db.select().from(schema.accounts)).toEqual([kept])
    expect(await db.select().from(schema.records)).toEqual([])
    expect(await db.select().from(schema.recordLabels)).toEqual([])
    expect(await outbox()).toEqual([])
    expect(await store.getCursor(`accounts:${WALLET}`)).toBeUndefined()
    expect(await store.getCursor(`accounts:${SHARED_WALLET}`)).toEqual(JANUARY)
  })
})

describe('codec', () => {
  it('seals every value that is not an identifier, and reads it back', async () => {
    const row = account({ name: 'Savings' })
    const sent = await encode(syncTables.accounts, row, WALLET)

    expect(sent).toMatchObject({
      id: row.id,
      walletId: WALLET,
      cipherSuite: CURRENT_AEAD_SUITE.cipherSuite,
    })
    expect(sent).not.toHaveProperty('name')
    expect(await decode(syncTables.accounts, sent, WALLET)).toEqual(row)
  })

  it('refuses to open a row whose plaintext columns were tampered with', async () => {
    const row = account({ name: 'Savings' })
    const sent = await encode(syncTables.accounts, row, WALLET)

    await expect(
      decode(
        syncTables.accounts,
        { ...sent, opTime: new Date().toISOString() },
        WALLET,
      ),
    ).rejects.toThrow()
  })

  it('carries binary columns as base64, sealed or not', async () => {
    const access = grant({ cipher: new Uint8Array([1]) })
    const sent = await encode(syncTables.wallet_grants_held, access)
    expect(sent.cipher).toBe('AQ==')
    expect(await decode(syncTables.wallet_grants_held, sent)).toEqual(access)

    const peer = knownPeer()
    expect(
      await decode(
        syncTables.known_users,
        await encode(syncTables.known_users, peer),
      ),
    ).toEqual(peer)
  })

  it('refuses a row missing a required column', async () => {
    const { name: _, ...incomplete } = account()
    await expect(
      decode(
        syncTables.accounts,
        await encode(syncTables.accounts, incomplete, WALLET),
        WALLET,
      ),
    ).rejects.toThrow(/name/)
  })
})

describe('sync engine', () => {
  it('stores what a stream delivers without the rows it references, and resumes each stream from its own cursor', async () => {
    const orphan: schema.Record = {
      id: crypto.randomUUID(),
      accountId: crypto.randomUUID(),
      categoryId: crypto.randomUUID(),
      debtId: null,
      transferId: null,
      plannedId: null,
      value: '12.5000',
      payee: null,
      description: null,
      datetime: JANUARY,
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    }
    server.initial.set(`records:${WALLET}`, [
      await wire(
        syncTables.records,
        orphan,
        new Date('2026-02-01T00:00:00.000Z'),
      ),
    ])
    server.initial.set(`accounts:${WALLET}`, [
      await wire(
        syncTables.accounts,
        account(),
        new Date('2026-03-01T00:00:00.000Z'),
      ),
    ])

    await engine.start(USER)
    engine.setDemand('test', ['accounts', 'records'], [WALLET])
    await waitFor(async () => {
      const [records, accounts] = await Promise.all([
        db.select().from(schema.records),
        db.select().from(schema.accounts),
      ])
      return records.length === 1 && accounts.length === 1
    })
    expect(await outbox()).toEqual([])

    await engine.stop()
    await engine.start(USER)
    await waitFor(
      () =>
        server.opened(`records:${WALLET}`).length === 2 &&
        server.opened(`accounts:${WALLET}`).length === 2,
    )

    const lastOnline = (key: string) =>
      server.opened(key).map((s) => s.handshake.lastOnline)
    expect(lastOnline(`records:${WALLET}`)).toEqual([
      undefined,
      '2026-02-01T00:00:00.000Z',
    ])
    expect(lastOnline(`accounts:${WALLET}`)).toEqual([
      undefined,
      '2026-03-01T00:00:00.000Z',
    ])
  })

  it('opens the stream a local write needs, uploads it and takes it off the outbox once acknowledged', async () => {
    await engine.start(USER)
    await db.insert(schema.accounts).values({
      walletId: WALLET,
      name: 'Savings',
      color: 'blue',
      currency: 'CHF',
      created: new Date(),
    })

    await waitFor(async () => (await outbox()).length === 0)
    expect(server.stored).toHaveLength(1)
    expect(
      await decode(syncTables.accounts, server.stored[0]!, WALLET),
    ).toMatchObject({
      name: 'Savings',
    })
    // no page asked for it, so it closes once there is nothing left to upload
    await waitFor(() => server.current(`accounts:${WALLET}`) === undefined)
  })

  it('never uploads a row it received, and lets a newer received row cancel a pending local edit', async () => {
    const row = account()
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, row),
    ])
    server.acknowledge = false

    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await waitFor(
      async () => (await db.select().from(schema.accounts)).length === 1,
    )
    await delay(200)
    expect(server.log.filter((e) => e.startsWith('send'))).toEqual([])

    await db
      .update(schema.accounts)
      .set({ name: 'Local' })
      .where(eq(schema.accounts.id, row.id))
    await waitFor(() => server.log.includes(`send accounts:${WALLET}`))

    server.current(`accounts:${WALLET}`)!.reply({
      rows: [
        await wire(syncTables.accounts, {
          ...row,
          name: 'Remote',
          opTime: new Date(Date.now() + 60_000),
        }),
      ],
    })
    await waitFor(async () => (await outbox()).length === 0)
    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Remote')
  })

  it('ignores an echo of its own upload, and keeps a newer local edit queued', async () => {
    const row = account()
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await db.insert(schema.accounts).values({ ...row, opTime: undefined })
    await waitFor(async () => (await outbox()).length === 0)
    const [uploaded] = server.stored

    server.acknowledge = false
    await db
      .update(schema.accounts)
      .set({ name: 'Newer' })
      .where(eq(schema.accounts.id, row.id))
    await waitFor(
      () =>
        server.log.filter((e) => e === `send accounts:${WALLET}`).length === 2,
    )
    server.current(`accounts:${WALLET}`)!.reply({
      rows: [{ ...uploaded!, syncedAt: new Date().toISOString() }],
    })
    await delay(200)

    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Newer')
    expect(await outbox()).toHaveLength(1)
  })

  it('uploads a new wallet level by level: the wallet, then the grant claiming it, then what is in it', async () => {
    server.ackDelay = 20
    await engine.start(USER)

    await db.transaction(async (tx) => {
      await tx
        .insert(schema.wallets)
        .values({ id: WALLET, name: 'Home', created: new Date() })
      await tx
        .insert(schema.walletGrants)
        .values({ ...grant(), opTime: undefined })
      await tx
        .insert(schema.categories)
        .values({ walletId: WALLET, name: 'Food', color: 'red', icon: 'food' })
    })

    await waitFor(async () => (await outbox()).length === 0)
    const at = (event: string) => {
      const index = server.log.indexOf(event)
      expect(index, event).toBeGreaterThanOrEqual(0)
      return index
    }
    expect(at(`ack wallets:${USER}`)).toBeLessThan(
      at(`send wallet_grants_held:${USER}`),
    )
    // the wallet's own streams are refused until the server holds the grant
    expect(at(`ack wallet_grants_held:${USER}`)).toBeLessThan(
      at(`open categories:${WALLET}`),
    )
    at(`ack categories:${WALLET}`)
    // uploaded once, on the stream that can claim it
    expect(server.log).not.toContain(`send wallet_grants_issued:${USER}`)
  })

  it('does not reopen a stream the server refused until a grant arrives', async () => {
    server.refused.add(`accounts:${WALLET}`)
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])

    await waitFor(() => server.opened(`accounts:${WALLET}`).length === 1)
    await delay(300)
    expect(server.opened(`accounts:${WALLET}`)).toHaveLength(1)

    server.refused.clear()
    await waitFor(
      () =>
        server.current(`wallet_grants_held:${USER}`) !== undefined &&
        engine.status.live > 0,
    )
    server.current(`wallet_grants_held:${USER}`)!.reply({
      rows: [await wire(syncTables.wallet_grants_held, grant())],
    })
    await waitFor(() => server.opened(`accounts:${WALLET}`).length === 2)
  })

  it('keeps the streams a new demand shares with the old one, and closes the rest', async () => {
    await engine.start(USER)
    engine.setDemand('test', ['accounts', 'records'], [WALLET])
    await waitFor(
      () =>
        server.current(`accounts:${WALLET}`) !== undefined &&
        server.current(`records:${WALLET}`) !== undefined,
    )

    engine.setDemand('test', ['accounts', 'labels'], [WALLET])
    await waitFor(
      () =>
        server.current(`records:${WALLET}`) === undefined &&
        server.current(`labels:${WALLET}`) !== undefined,
    )
    expect(server.opened(`accounts:${WALLET}`)).toHaveLength(1)
  })

  it('resends a refused batch row by row, and drops only the row the server refuses', async () => {
    // we expect errors, this prevents them from showing in the test run output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const good = account({ name: 'Good' })
    const bad = account({ name: 'Bad' })
    server.refuse = (rows) => rows.some((r) => r.id === bad.id)

    await engine.start(USER)
    await db.insert(schema.accounts).values([good, bad])

    await waitFor(async () => (await outbox()).length === 0)
    expect(server.stored.map((r) => r.id)).toEqual([good.id])
    error.mockRestore()
  })

  it('unwraps the grants it stored before starting, which their stream never delivers again', async () => {
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    const key = getDomainKey(WALLET)
    loginAgain()

    await engine.start(USER)

    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('opens a wallet stream without its key, moves past the rows it cannot open, and stores them once a grant brings the key', async () => {
    const syncedAt = new Date('2026-02-01T00:00:00.000Z')
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, account(), syncedAt),
    ])
    const held = await wire(syncTables.wallet_grants_held, grant())
    loginAgain()

    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await waitFor(
      async () =>
        (await createLocalStore(db).getCursor(`accounts:${WALLET}`)) !==
        undefined,
    )
    expect(await db.select().from(schema.accounts)).toEqual([])
    expect(await createLocalStore(db).getCursor(`accounts:${WALLET}`)).toEqual(
      syncedAt,
    )

    server.current(`wallet_grants_held:${USER}`)!.reply({ rows: [held] })
    await waitFor(
      async () => (await db.select().from(schema.accounts)).length === 1,
    )
    expect(await db.select().from(schema.syncUndecoded)).toEqual([])
  })

  it('keeps only the newest version of a row it cannot open, until a newer readable one arrives', async () => {
    const row = account()
    const unheld = PRG(32)
    const at = (ms: number) => new Date(JANUARY.valueOf() + ms)
    const version = async (ms: number, key?: Uint8Array) => ({
      ...(await encode(
        syncTables.accounts,
        { ...row, opTime: at(ms) },
        WALLET,
        key,
      )),
      syncedAt: new Date().toISOString(),
    })
    const stash = () => db.select().from(schema.syncUndecoded)
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await waitFor(() => server.current(`accounts:${WALLET}`) !== undefined)
    const stream = server.current(`accounts:${WALLET}`)!

    stream.reply({ rows: [await version(1, unheld)] })
    stream.reply({ rows: [await version(3, unheld)] })
    stream.reply({ rows: [await version(2, unheld)] })
    // readable, but older than what is stashed
    stream.reply({ rows: [await version(0)] })
    await waitFor(
      async () => (await db.select().from(schema.accounts)).length === 1,
    )
    expect((await stash()).map((e) => e.opTime)).toEqual([at(3)])

    stream.reply({ rows: [await version(4)] })
    await waitFor(async () => (await stash()).length === 0)
  })

  it('fetches the wallet of a grant claimed on another device, which its stream cannot push', async () => {
    server.wallets = [
      await wire(syncTables.wallets, {
        id: WALLET,
        name: 'Shared',
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      }),
    ]
    server.initial.set(`wallet_grants_held:${USER}`, [
      await wire(syncTables.wallet_grants_held, grant()),
    ])
    loginAgain()

    await engine.start(USER)

    await waitFor(
      async () => (await db.select().from(schema.wallets)).length === 1,
    )
    const [stored] = await db.select().from(schema.wallets)
    expect(stored!.name).toBe('Shared')
    expect(await outbox()).toEqual([])
  })

  it("doesn't read a grant from someone unverified, but opens it and fetches its wallet once they are a known user", async () => {
    // we expect errors, this prevents them from showing in the test run output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DOM_KEY_W = PRG(32)
    setDomainKey(SHARED_WALLET, DOM_KEY_W)
    server.wallets = [
      await wire(syncTables.wallets, {
        id: SHARED_WALLET,
        name: 'From Bob',
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      }),
    ]
    server.initial.set(`wallet_grants_held:${USER}`, [
      await wire(
        syncTables.wallet_grants_held,
        peerGrant(SHARED_WALLET, DOM_KEY_W),
      ),
    ])
    loginAgain()

    await engine.start(USER)
    await waitFor(() => engine.status.live >= 2)
    await delay(200)
    expect(getDomainKey(SHARED_WALLET)).toBeUndefined()
    expect(await db.select().from(schema.wallets)).toEqual([])

    server.current(`known_users:${USER}`)!.reply({
      rows: [await wire(syncTables.known_users, knownPeer())],
    })
    await waitFor(
      async () => (await db.select().from(schema.wallets)).length === 1,
    )
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
    error.mockRestore()
  })

  it('reads a grant from someone unverified once the app verifies them, without waiting for the entry to come back from the server', async () => {
    // we expect errors, this prevents them from showing in the test run output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DOM_KEY_W = PRG(32)
    setDomainKey(SHARED_WALLET, DOM_KEY_W)
    server.initial.set(`wallet_grants_held:${USER}`, [
      await wire(
        syncTables.wallet_grants_held,
        peerGrant(SHARED_WALLET, DOM_KEY_W),
      ),
    ])
    loginAgain()

    await engine.start(USER)
    await waitFor(() => engine.status.live >= 2)
    await delay(200)
    expect(getDomainKey(SHARED_WALLET)).toBeUndefined()

    // what accepting a greeting link writes, before the engine uploads it
    await db.insert(schema.knownUsers).values(knownPeer())

    await waitFor(() => getDomainKey(SHARED_WALLET) !== undefined)
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
    error.mockRestore()
  })

  it('settles once the streams we asked for have completed their initial sync and uploaded what they had queued', async () => {
    server.ackDelay = 50
    await engine.start(USER)
    await db.insert(schema.accounts).values(account())

    await engine.settle(['accounts'], [WALLET])

    expect(await outbox()).toEqual([])
    expect(server.stored).toHaveLength(1)
  })

  it('goes back to a wallet whose rotation another session abandoned, with the same key, and uploads what it queued', async () => {
    server.failures.set(`accounts:${WALLET}`, 'unavailable')
    const key = getDomainKey(WALLET)
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await waitFor(() => engine.status.locked.includes(WALLET))
    await db.insert(schema.accounts).values(account())
    await delay(100)
    expect(await outbox()).toHaveLength(1)

    // the flag is gone and the key never changed
    server.failures.clear()

    await waitFor(async () => (await outbox()).length === 0)
    expect(engine.status.locked).toEqual([])
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('keeps a batch refused while another session rotates its wallet queued whole, and uploads it once the rotation ends', async () => {
    let rotating = true
    server.refuse = () => rotating
    server.refuseCode = 'unavailable'
    await engine.start(USER)
    await db.insert(schema.accounts).values([account(), account()])

    await waitFor(() => engine.status.locked.includes(WALLET))
    await delay(100)
    expect(await outbox()).toHaveLength(2)
    rotating = false

    await waitFor(async () => (await outbox()).length === 0)
    const batches = server
      .opened(`accounts:${WALLET}`)
      .flatMap((stream) => stream.sent)
    expect(batches.every((batch) => batch.rows.length === 2)).toBe(true)
    expect(engine.status.locked).toEqual([])
  })

  it('drops the grant of a wallet the server no longer has, like revoked access', async () => {
    server.failures.set(`accounts:${WALLET}`, 'not_found')
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    loginAgain()

    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])

    await waitFor(
      async () =>
        (await db.select().from(schema.walletGrants))[0]?.deleted === true,
    )
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(await outbox()).toEqual([])
    await delay(200)
    expect(server.opened(`accounts:${WALLET}`)).toHaveLength(1)
  })

  it('deletes a wallet whose own grant comes back dropped, which another session deleted while this device was offline', async () => {
    const store = createLocalStore(db)
    const held = grant()
    await store.applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    await store.applyRemote(syncTables.wallet_grants_held, [held])
    loginAgain()
    await engine.start(USER)
    await waitFor(() => engine.status.live >= 2)

    // the other session deleted the wallet, which drops every grant on it. the `wallets` stream joins through our grant, so it never carries the deleted wallet row to us
    server.current(`wallet_grants_held:${USER}`)!.reply({
      rows: [
        await wire(syncTables.wallet_grants_held, {
          ...held,
          deleted: true,
          opTime: new Date('2026-02-01T00:00:00.000Z'),
        }),
      ],
    })

    await waitFor(
      async () => (await db.select().from(schema.wallets))[0]?.deleted === true,
    )
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(await outbox()).toEqual([])
  })

  it('stores a wallet row re-encrypted under a rotated key once its grant brings the key', async () => {
    const home = {
      id: WALLET,
      name: 'Home',
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    }
    await createLocalStore(db).applyRemote(syncTables.wallets, [home])
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    loginAgain()
    await engine.start(USER)
    engine.setDemand('test', ['wallets'])
    await waitFor(() => server.current(`wallets:${USER}`) !== undefined)

    // renamed during the rotation, which re-encrypted it under the new key
    const DOM_KEY_W = PRG(32)
    server.current(`wallets:${USER}`)!.reply({
      rows: [
        {
          ...(await encode(
            syncTables.wallets,
            {
              ...home,
              name: 'Renamed',
              opTime: new Date('2026-02-01T00:00:00.000Z'),
            },
            undefined,
            DOM_KEY_W,
          )),
          syncedAt: new Date().toISOString(),
        },
      ],
    })
    await waitFor(
      async () => (await db.select().from(schema.syncUndecoded)).length === 1,
    )
    server.current(`wallet_grants_held:${USER}`)!.reply({
      rows: [
        await wire(
          syncTables.wallet_grants_held,
          grant(
            wrapDomainKey(
              DOM_KEY_W,
              WALLET,
              KEYS.crypt.publicKey,
              grantSuite(KEYS.suite.crypt),
            ),
          ),
        ),
      ],
    })
    await waitFor(
      async () =>
        (await db.select().from(schema.wallets))[0]?.name === 'Renamed',
    )
  })

  it('says the keys are ready once it unwrapped the grants it stored, and not after stopping', async () => {
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    loginAgain()
    expect(engine.status.keysReady).toBe(false)

    await engine.start(USER)
    expect(engine.status.keysReady).toBe(true)
    expect(getDomainKey(WALLET)).toBeDefined()

    await engine.stop()
    expect(engine.status.keysReady).toBe(false)
  })

  it('clears every synced row, cursor and queued change', async () => {
    server.initial.set(`known_users:${USER}`, [
      await wire(syncTables.known_users, knownPeer()),
    ])
    await engine.start(USER)
    await waitFor(
      async () => (await db.select().from(schema.knownUsers)).length === 1,
    )
    await db.insert(schema.accounts).values(account())
    await db.insert(schema.syncUndecoded).values({
      table: 'accounts',
      rowId: crypto.randomUUID(),
      domain: WALLET,
      opTime: JANUARY,
      wire: {},
    })

    await engine.clear()

    expect(await db.select().from(schema.knownUsers)).toEqual([])
    expect(await db.select().from(schema.accounts)).toEqual([])
    expect(await db.select().from(schema.syncCursors)).toEqual([])
    expect(await db.select().from(schema.syncUndecoded)).toEqual([])
    expect(await outbox()).toEqual([])
  })
})

describe('key rotation', () => {
  // a rotation syncs every table of the wallet
  vi.setConfig({ testTimeout: 20 * 1000 })

  const home = {
    id: WALLET,
    name: 'Home',
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
  }

  // what the server holds of WALLET, sealed under the key `claim` wrapped
  async function seed() {
    const own = grant()
    const kept = account({ name: 'Kept' })
    const closed = account({ name: 'Closed', deleted: true })
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.wallets, [home])
    await store.applyRemote(syncTables.wallet_grants_held, [own])
    // this device synced after the account was deleted, so it never received it
    await store.applyRemote(syncTables.accounts, [kept])
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, kept),
      await wire(syncTables.accounts, closed),
    ])
    return { own, kept, closed }
  }

  function rotationWith(log: string[]) {
    return new KeyRotation({
      db: () => db,
      engine,
      lock: async (walletId) => {
        log.push(`lock ${walletId}`)
        return true
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
    })
  }

  it('re-encrypts every row under the lock, deleted ones included, then rewraps the grants and clears the flag', async () => {
    const { own, kept, closed } = await seed()
    loginAgain()
    await engine.start(USER)
    const old = getDomainKey(WALLET)!
    const log: string[] = []

    await rotationWith(log).rotate(WALLET)

    const DOM_KEY_W = getDomainKey(WALLET)!
    expect(DOM_KEY_W).not.toEqual(old)
    expect(log).toEqual([`lock ${WALLET}`, `unlock ${WALLET}`])
    expect(await db.select().from(schema.keyRotations)).toEqual([])
    expect(await outbox()).toEqual([])

    // every sealed row went up again under the new key, one millisecond later so the server takes it
    const sent = (id: string) =>
      server.stored.filter((r) => r.id === id).at(-1)!
    for (const row of [kept, closed]) {
      expect(await decode(syncTables.accounts, sent(row.id), WALLET)).toEqual({
        ...row,
        opTime: new Date(JANUARY.valueOf() + 1),
      })
    }
    expect((await decode(syncTables.wallets, sent(WALLET))).opTime).toEqual(
      new Date(JANUARY.valueOf() + 1),
    )

    // our grant went up rewrapped for the new key, after the rows
    const rewrapped = await decode(syncTables.wallet_grants_held, sent(own.id))
    expect(
      unwrapDomainKey(rewrapped as schema.WalletGrant, KEYS.crypt.secretKey),
    ).toEqual(DOM_KEY_W)
    expect(server.log.lastIndexOf(`ack accounts:${WALLET}`)).toBeLessThan(
      server.log.lastIndexOf(`send wallet_grants_held:${USER}`),
    )
  })

  it('resumes after a restart, sealing what it queued under the new key', async () => {
    const { kept } = await seed()
    const DOM_KEY_W = PRG(32)
    await db
      .insert(schema.keyRotations)
      .values({ walletId: WALLET, domainKey: DOM_KEY_W, stage: 'reencrypting' })
    await createLocalStore(db).requeueWallet(WALLET)
    loginAgain()

    await engine.start(USER)
    expect(getDomainKey(WALLET)).toEqual(DOM_KEY_W)
    await rotationWith([]).resume()

    await waitFor(
      async () => (await db.select().from(schema.keyRotations)).length === 0,
      15 * 1000,
    )
    const sent = server.stored.filter((r) => r.id === kept.id).at(-1)!
    expect(await decode(syncTables.accounts, sent, WALLET)).toMatchObject({
      name: 'Kept',
    })
  })

  it('waits for a takeover when another session holds the flag, such as the one that started it before it expired', async () => {
    await seed()
    await db
      .insert(schema.keyRotations)
      .values({ walletId: WALLET, domainKey: PRG(32), stage: 'reencrypting' })
    loginAgain()
    await engine.start(USER)
    const log: string[] = []
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      lock: async (walletId, takeOver) => {
        log.push(`lock ${walletId}${takeOver ? ' taking over' : ''}`)
        return Boolean(takeOver)
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
    })

    await rotation.resume()
    await waitFor(() => rotation.status.stuck.includes(WALLET))
    await delay(100)
    expect(log).toEqual([`lock ${WALLET}`])
    expect(await db.select().from(schema.keyRotations)).toHaveLength(1)

    await rotation.takeOver(WALLET)

    expect(log).toEqual([
      `lock ${WALLET}`,
      `lock ${WALLET} taking over`,
      `unlock ${WALLET}`,
    ])
    expect(rotation.status).toEqual({ rotating: [], stuck: [] })
    expect(await db.select().from(schema.keyRotations)).toEqual([])
  })

  it('stops when the owner leaves the wallet', async () => {
    const { own } = await seed()
    await db
      .insert(schema.keyRotations)
      .values({ walletId: WALLET, domainKey: PRG(32), stage: 'reencrypting' })
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      { ...own, deleted: true, opTime: new Date() },
    ])
    loginAgain()
    await engine.start(USER)
    const log: string[] = []

    await rotationWith(log).resume()

    await waitFor(
      async () => (await db.select().from(schema.keyRotations)).length === 0,
    )
    expect(log).toEqual([`unlock ${WALLET}`])
  })
})

describe('forking', () => {
  it('copies a wallet under new ids and a new key, its references pointing at the copies', async () => {
    const store = createLocalStore(db)
    const cash = account()
    const food: schema.Category = {
      id: crypto.randomUUID(),
      walletId: WALLET,
      categoryId: null,
      name: 'Food',
      color: 'red',
      icon: 'food',
      key: null,
      opTime: JANUARY,
      deleted: false,
    }
    const record = (overrides: Partial<schema.Record>): schema.Record => ({
      id: crypto.randomUUID(),
      accountId: cash.id,
      categoryId: food.id,
      debtId: null,
      transferId: null,
      plannedId: null,
      value: '12.5000',
      payee: null,
      description: null,
      datetime: JANUARY,
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
      ...overrides,
    })
    const spent = record({ debtId: crypto.randomUUID() })
    const transfer = record({ transferId: spent.id })
    await store.applyRemote(syncTables.accounts, [cash])
    await store.applyRemote(syncTables.categories, [food])
    await store.applyRemote(syncTables.records, [
      spent,
      transfer,
      record({ deleted: true }),
    ])

    const forkId = await forkWallet(WALLET, 'Copy')

    const [copy] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.walletId, forkId))
    expect(copy).toMatchObject({ name: cash.name })
    expect(copy!.id).not.toBe(cash.id)
    const records = await db
      .select()
      .from(schema.records)
      .where(eq(schema.records.accountId, copy!.id))
    expect(records).toHaveLength(2)
    const copied = records.find((r) => r.transferId === null)!
    // a debt this device doesn't hold isn't a reference
    expect(copied.debtId).toBeNull()
    expect(records.find((r) => r.id !== copied.id)!.transferId).toBe(copied.id)
    expect(getDomainKey(forkId)).toBeDefined()
    const [claimed] = await db
      .select()
      .from(schema.walletGrants)
      .where(eq(schema.walletGrants.walletId, forkId))
    expect(claimed).toMatchObject({ userId: USER, grantedBy: USER })
  })
})

describe('wallets created without an account', () => {
  it('are stored without a grant, and claimed by the next session', async () => {
    await db.insert(schema.walletGrants).values(grant())
    await db
      .insert(schema.wallets)
      .values({ id: WALLET, name: 'Home', created: JANUARY })
    await endSession()

    const offline = await createWallet('Offline')

    expect(
      await db
        .select()
        .from(schema.walletGrants)
        .where(eq(schema.walletGrants.walletId, offline)),
    ).toEqual([])

    loginAgain()
    await claimLocalWallets()

    const [claimed] = await db
      .select()
      .from(schema.walletGrants)
      .where(eq(schema.walletGrants.walletId, offline))
    expect(claimed).toMatchObject({
      userId: USER,
      grantedBy: USER,
      accessLevel: 'write',
    })
    expect(getDomainKey(offline)).toBeDefined()
    // the wallet that already had a grant is left alone
    expect(
      await db
        .select()
        .from(schema.walletGrants)
        .where(eq(schema.walletGrants.walletId, WALLET)),
    ).toHaveLength(1)
  })

  it('are hard deleted, since no one else knows about them', async () => {
    await endSession()
    const offline = await createWallet('Offline')

    await deleteWallet(offline)

    expect(await db.select().from(schema.wallets)).toEqual([])
  })
})
