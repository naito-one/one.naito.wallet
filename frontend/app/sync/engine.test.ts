import { type PGliteWithLive } from '@electric-sql/pglite/live'
import { eq } from 'drizzle-orm'
import { ref, watchEffect } from 'vue'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import * as schema from '../db/schema'
import { createTestDatabase, type TestDatabase } from '../db/testing'
import type { sync } from '../lib/client'
import { accountSuite, deriveAccountKeys } from '../lib/crypto/account'
import {
  grantMessage,
  grantSuite,
  unwrapDomainKey,
  wrapDomainKey,
  type SignedGrant,
} from '../lib/crypto/grant'
import {
  AES256GCMSIV,
  CURRENT_AEAD_SUITE,
  PRG,
  HKDF_SHA512,
  SCRYPT,
} from '../lib/crypto/primitives'
import { P521_ECDH, P521_ECDSA } from '../lib/crypto/publicKey'
import { composeSuite } from '../lib/crypto/registry'
import {
  claimWallet,
  endSession,
  forgetDomainKey,
  getDomainKey,
  setDomainKey,
  startSession,
  unverifiedIssuer,
} from '../lib/session'
import { SALT_LENGTH } from '../lib/shared'
import {
  claimLocalWallets,
  createWallet,
  deleteWallet,
  forkWallet,
} from '../lib/wallet'
import { decode, encode } from './codec'
import type { WireStream } from './connection'
import { SyncEngine } from './engine'
import {
  syncTables,
  WALLET_TABLES,
  type ClientSyncTable,
  type Row,
} from './registry'
import { KeyRotation } from './rotation'
import { createLocalStore, type LocalDb } from './store'

// app/lib/wallet.ts writes to the app's own database, which is this test's in-memory one
vi.mock('~/db/database', () => ({
  get db() {
    return db
  },
}))

// scrypt at its real cost takes about 300 ms per call, and these tests derive account keys many times. crypto.test.ts covers the real parameters
vi.mock('@noble/hashes/scrypt.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@noble/hashes/scrypt.js')>()
  return {
    ...actual,
    scrypt: (...[password, salt, options]: Parameters<typeof actual.scrypt>) =>
      actual.scrypt(password, salt, { ...options, N: 2 ** 10 }),
  }
})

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
  private queue: { msg: sync.SyncOutMessage; applied: () => void }[] = []
  // the message the engine is working on, which it tells us it is done with by asking for the next one
  private applying?: () => void
  private waiting?: () => void

  /**
   * Settles once the engine has stored this stream's initial sync, or has finished with the stream, which it says by closing its end
   */
  readonly live: Promise<void>
  private ready!: () => void

  constructor(
    readonly handshake: sync.SyncHandshake,
    private server: FakeServer,
  ) {
    this.live = new Promise<void>((resolve) => (this.ready = resolve))
  }

  /**
   * Send the initial sync, after which `live` settles
   */
  sendInitial(rows: sync.SyncOutMessage['rows']) {
    void this.reply({ rows, initial: true }).then(this.ready)
  }

  get key() {
    return `${this.handshake.table}:${this.handshake.domainId}`
  }

  async send(msg: sync.SyncInMessage) {
    this.sent.push(msg)
    this.server.received(this, msg)
  }

  /**
   * Send `msg`
   *
   * @returns A promise settling once the engine has stored it. The engine asks for the next message only once it is done with this one, so asking is what tells us. A message the stream dies under settles too, so nothing awaits a stream that ended
   */
  reply(msg: Partial<sync.SyncOutMessage>): Promise<void> {
    if (this.closed) {
      return Promise.resolve()
    }
    return new Promise<void>((resolve) => {
      this.queue.push({ msg: { rows: [], ...msg }, applied: resolve })
      this.wake()
    })
  }

  // what the real engine does on any error
  fail(code: sync.SyncError['code']) {
    void this.reply({ error: { code, message: code } })
    this.end()
  }

  /**
   * The engine's end of the stream, which it closes once it has taken in everything the stream did, refusals included
   */
  close() {
    // resolved here rather than in `end`, since by now the engine has recorded that the stream is over, and a refused stream has no initial sync to wait for
    this.ready()
    this.end()
  }

  /**
   * Stop the stream, from either end
   */
  private end() {
    this.closed = true
    this.server.changed()
    this.wake()
  }

  async *[Symbol.asyncIterator]() {
    try {
      while (true) {
        this.settle()
        const next = this.queue.shift()
        if (next) {
          this.applying = next.applied
          yield next.msg
        } else if (this.closed) {
          return
        } else {
          await new Promise<void>((resolve) => (this.waiting = resolve))
        }
      }
    } finally {
      this.settle()
      for (const { applied } of this.queue.splice(0)) {
        applied()
      }
    }
  }

  private settle() {
    const applying = this.applying
    this.applying = undefined
    applying?.()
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
  /**
   * Bumped on every change to what the fake exposes, so `until` has something reactive to watch its plain arrays through
   */
  readonly changes = ref(0)
  readonly streams: FakeStream[] = []
  readonly log: string[] = []
  readonly stored: Row[] = []
  // initial sync per stream key, in the server's form
  initial = new Map<string, Row[]>()
  // stream keys whose handshake is refused
  refused = new Set<string>()
  // stream keys whose handshake fails with another code, such as `unavailable` for a wallet another session is rotating
  failures = new Map<string, sync.SyncError['code']>()
  // stream keys whose initial sync waits for `release`
  withheld = new Set<string>()
  // stream keys whose handshake never opens, as a browser sees a WebSocket the server refused at the upgrade: the socket closes and nothing says why
  unreachable = new Set<string>()
  // what the engine's session probe is answered with
  sessionValid = true
  // in ms
  ackDelay = 0
  acknowledge = true
  refuse?: (rows: Row[]) => boolean
  // what a batch `refuse` selects is refused with
  refuseCode: sync.SyncError['code'] = 'permission_denied'
  wallets: Row[] = []
  // wallets `findWallets` serves to nobody, standing in for the registration's `visible` condition refusing a caller whose grant is deleted
  invisibleWallets = new Set<string>()
  // the ids of each `findWallets` call, in order, so a test can tell what the engine asked for and what it left out
  readonly walletLookups: string[][] = []

  open = async (handshake: sync.SyncHandshake) => {
    const key = `${handshake.table}:${handshake.domainId}`
    if (this.unreachable.has(key)) {
      this.log.push(`unreachable ${key}`)
      this.changed()
      throw new Error('the socket closed before it opened')
    }
    const stream = new FakeStream(handshake, this)
    this.streams.push(stream)
    this.log.push(`open ${stream.key}`)
    this.changed()
    setTimeout(() => {
      if (this.withheld.has(stream.key)) {
        return
      }
      const failure = this.refused.has(stream.key)
        ? 'permission_denied'
        : this.failures.get(stream.key)
      if (failure) {
        stream.fail(failure)
      } else {
        // like the real server, a first sync leaves deleted rows out
        stream.sendInitial(
          (this.initial.get(stream.key) ?? []).filter(
            (row) => handshake.lastOnline || !row.deleted,
          ),
        )
      }
    })
    return stream
  }

  received(stream: FakeStream, msg: sync.SyncInMessage) {
    this.log.push(`send ${stream.key}`)
    this.changed()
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
      this.changed()
      void stream.reply({ ack: msg.batch })
    }, this.ackDelay)
  }

  /**
   * Send the initial sync of every open stream of `key` it withheld
   */
  release(key: string) {
    this.withheld.delete(key)
    for (const stream of this.opened(key)) {
      stream.sendInitial(this.initial.get(key) ?? [])
    }
  }

  changed() {
    this.changes.value++
  }

  /**
   * Wait until `predicate` holds over what the server has seen or sent
   */
  until(predicate: () => boolean): Promise<void> {
    return until(() => {
      // read first, so the watcher runs again on every change the fake makes
      void this.changes.value
      return predicate()
    })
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
// fast suites, since nothing here needs a password stretched. scrypt is made cheap above
const KEYS = deriveAccountKeys(
  new Uint8Array(32),
  'test',
  new Uint8Array(SALT_LENGTH),
  accountSuite(SCRYPT, HKDF_SHA512, P521_ECDH, P521_ECDSA),
)
const PEER = '33333333-3333-4333-8333-333333333333'
const PEER_KEYS = deriveAccountKeys(
  new Uint8Array(32).fill(1),
  'peer',
  new Uint8Array(SALT_LENGTH),
  accountSuite(SCRYPT, HKDF_SHA512, P521_ECDH, P521_ECDSA),
)
// PEER's keys after changing their password
const PEER_NEW_KEYS = deriveAccountKeys(
  new Uint8Array(32).fill(2),
  'peer',
  new Uint8Array(SALT_LENGTH),
  accountSuite(SCRYPT, HKDF_SHA512, P521_ECDH, P521_ECDSA),
)
const SHARED_WALLET = '44444444-4444-4444-8444-444444444444'
const JANUARY = new Date('2026-01-01T00:00:00.000Z')
const FEBRUARY = new Date('2026-02-01T00:00:00.000Z')

/**
 * Wait until `predicate` holds, watching whatever reactive state it reads: the engine's status, a rotation's, the session's keys, and the fake server through `FakeServer.until`. Nothing is polled, so nothing here depends on how fast the machine runs
 *
 * The local database is not reactive, so a condition over it can't be waited on. Wait for the event that fills it instead, which is the promise `reply` returns or `engine.idle()`, then assert
 */
function until(predicate: () => boolean): Promise<void> {
  return new Promise<void>((resolve) => {
    let settled = false
    let stop: (() => void) | undefined
    stop = watchEffect(() => {
      if (!predicate()) {
        return
      }
      settled = true
      stop?.()
      resolve()
    })
    if (settled) {
      stop()
    }
  })
}

/**
 * Settles once a stream of `key` has delivered its initial sync and the engine has nothing left to do
 *
 * A stream replaced meanwhile, such as one closed to download a wallet again, is waited for again, so this settles on the stream that is open when the engine goes quiet
 */
async function synced(key: string) {
  let stream: FakeStream | undefined
  do {
    await server.until(() => server.current(key) !== undefined)
    stream = server.current(key)!
    await stream.live
    await engine.idle()
  } while (server.current(key) !== stream)
  return stream
}

/**
 * The server's form of a local row, as a stream delivers it
 */
async function wire(
  table: ClientSyncTable,
  row: Row,
  syncedAt = new Date(),
  domainId = WALLET,
) {
  return {
    ...(await encode(table, row, domainId)),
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
 * A record whose account and category are random ids, unless given
 */
function record(overrides: Partial<schema.Record> = {}): schema.Record {
  return {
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
    accountSuite: composeSuite(SCRYPT, HKDF_SHA512, P521_ECDH, P521_ECDSA),
    nickname: 'Bob',
    verifiedAt: JANUARY,
    version: 1,
    opTime: JANUARY,
    deleted: false,
    ...overrides,
  }
}

// USER's grant to themselves on WALLET after a rotation to `DOM_KEY_W`, as the local database holds it
function rotatedGrant(DOM_KEY_W: Uint8Array) {
  const unsigned: Omit<SignedGrant, 'signature'> = {
    ...claim,
    grantedAt: new Date(claim.grantedAt.valueOf() + 1),
    ...wrapDomainKey(
      DOM_KEY_W,
      WALLET,
      KEYS.crypt.publicKey,
      grantSuite(KEYS.suite.crypt),
    ),
  }
  return grant({
    ...unsigned,
    signature: KEYS.suite.sign.Sign(
      grantMessage(unsigned, KEYS.sign.publicKey),
      KEYS.sign.secretKey,
    ),
  })
}

// a grant PEER issued USER on `walletId`, as the local database holds it
function peerGrant(
  walletId: string,
  DOM_KEY_W: Uint8Array,
  { signer = PEER_KEYS, grantedAt = JANUARY } = {},
) {
  const unsigned: Omit<SignedGrant, 'signature'> = {
    walletId,
    userId: USER,
    grantedBy: PEER,
    accessLevel: 'write',
    grantedAt,
    ...wrapDomainKey(
      DOM_KEY_W,
      walletId,
      KEYS.crypt.publicKey,
      grantSuite(KEYS.suite.crypt),
    ),
  }
  return grant({
    ...unsigned,
    signature: signer.suite.sign.Sign(
      grantMessage(unsigned, KEYS.sign.publicKey),
      signer.sign.secretKey,
    ),
  })
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

let database: TestDatabase
let pg: PGliteWithLive
let db: LocalDb
let server: FakeServer
let engine: SyncEngine
let claim: SignedGrant

// creating a PGlite runs initdb, which takes about 1.5 s, so every test shares one and empties it afterwards
beforeAll(async () => {
  database = await createTestDatabase()
  pg = database.pg
  db = database.db
})

afterAll(async () => {
  await database.close()
})

beforeEach(async () => {
  // a write the previous test's engine finished after stop() would land here and make this test pass or fail by accident
  expect(await database.empty()).toBe(true)

  server = new FakeServer()
  engine = new SyncEngine({
    db: () => db,
    pg: () => pg,
    open: server.open,
    findWallets: async (ids) => {
      server.walletLookups.push(ids)
      return server.wallets.filter(
        (w) =>
          ids.includes(w.id as string) &&
          !server.invisibleWallets.has(w.id as string),
      )
    },
    probeSession: async () => {
      server.log.push('probe')
      server.changed()
      return server.sessionValid
    },
    retryDelay: 10,
  })
  // codec.ts needs a key to seal and open rows against, so tests stand in for login and for creating the wallet
  loginAgain()
  claim = claimWallet(WALLET)
})

afterEach(async () => {
  await engine.stop()
  endSession()
  await database.truncate()
})

const outbox = () => db.select().from(schema.syncOutbox)

describe('local database', () => {
  it('stamps and queues a local write but not a received row', async () => {
    await db.insert(schema.accounts).values({ ...account(), opTime: undefined })
    const received = account()
    await createLocalStore(db).applyRemote(syncTables.accounts, [received])

    const stored = await db.select().from(schema.accounts)
    const local = stored.find((a) => a.id !== received.id)!
    expect(local.opTime.valueOf()).toBeGreaterThan(JANUARY.valueOf())
    expect(stored.find((a) => a.id === received.id)!.opTime).toEqual(JANUARY)
    expect((await outbox()).map((o) => o.rowId)).toEqual([local.id])
  })

  it('dates a local edit after a received row from a clock that runs ahead', async () => {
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

  it('keeps a local write queued when a received row loses to it', async () => {
    const store = createLocalStore(db)
    const row = {
      id: WALLET,
      name: 'Home',
      currency: 'CHF',
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    }
    await store.applyRemote(syncTables.wallets, [row])
    await db
      .update(schema.wallets)
      .set({ name: 'Mine' })
      .where(eq(schema.wallets.id, WALLET))
    // the same row again, as fetching the server's current version of a wallet delivers. publishing the rotation flag doesn't move `op_time`, so this is what every flag change looks like here
    await store.applyRemote(syncTables.wallets, [row])

    const [stored] = await db.select().from(schema.wallets)
    expect(stored!.name).toBe('Mine')
    expect((await outbox()).map((e) => e.rowId)).toEqual([WALLET])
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

  it("forgets a wallet's rows, stashed rows and cursors, and keeps those of other wallets", async () => {
    const store = createLocalStore(db)
    const kept = account({ walletId: SHARED_WALLET })
    const forgotten = account()
    const spent = record({ accountId: forgotten.id })
    await store.applyRemote(syncTables.accounts, [kept, forgotten], {
      stream: `accounts:${WALLET}`,
      syncedAt: JANUARY,
    })
    await store.applyRemote(syncTables.records, [spent], {
      stream: `accounts:${SHARED_WALLET}`,
      syncedAt: JANUARY,
    })
    // records and record labels belong to the wallet through their account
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
  it('seals every value except identifiers, and decodes back to the same row', async () => {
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

  it.each([
    ['id', { id: crypto.randomUUID() }],
    ['walletId', { walletId: SHARED_WALLET }],
    ['cipherSuite', { cipherSuite: AES256GCMSIV.cipherSuite }],
    ['opTime', { opTime: new Date().toISOString() }],
    ['deleted', { deleted: true }],
  ])('refuses to decode a row whose %s was changed', async (_, tampered) => {
    const sent = await encode(syncTables.accounts, account(), WALLET)

    await expect(
      decode(syncTables.accounts, { ...sent, ...tampered }, WALLET),
    ).rejects.toThrow()
  })

  it('refuses to decode a row served as a row of another table with the same columns', async () => {
    const sent = await encode(syncTables.accounts, account(), WALLET)

    await expect(decode(syncTables.labels, sent, WALLET)).rejects.toThrow()
  })

  it('ignores a plaintext value the server adds next to the payload', async () => {
    const row = account({ name: 'Savings' })
    const sent = await encode(syncTables.accounts, row, WALLET)

    expect(
      await decode(syncTables.accounts, { ...sent, name: 'Evil' }, WALLET),
    ).toEqual(row)
  })

  it('seals the references of a record label', async () => {
    const link: schema.RecordLabel = {
      id: crypto.randomUUID(),
      recordId: crypto.randomUUID(),
      labelId: crypto.randomUUID(),
      opTime: JANUARY,
      deleted: false,
    }
    const sent = await encode(syncTables.record_labels, link, WALLET)

    expect(sent).toHaveProperty('payload')
    expect(await decode(syncTables.record_labels, sent, WALLET)).toEqual(link)
    await expect(
      decode(
        syncTables.record_labels,
        { ...sent, labelId: crypto.randomUUID() },
        WALLET,
      ),
    ).rejects.toThrow()
  })

  it('encodes binary columns as base64, sealed or not', async () => {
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
  it('stores a record whose account was never delivered', async () => {
    server.initial.set(`records:${WALLET}`, [
      await wire(syncTables.records, record()),
    ])

    await engine.start(USER)
    engine.setDemand('test', ['records'], [WALLET])

    await synced(`records:${WALLET}`)
    expect(await db.select().from(schema.records)).toHaveLength(1)
    expect(await outbox()).toEqual([])
  })

  it('resumes each stream from its own cursor', async () => {
    server.initial.set(`records:${WALLET}`, [
      await wire(
        syncTables.records,
        record(),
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
    await synced(`records:${WALLET}`)
    await synced(`accounts:${WALLET}`)

    await engine.stop()
    await engine.start(USER)
    await server.until(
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

  it('uploads a local write on a stream opened for it, and dequeues it once acknowledged', async () => {
    await engine.start(USER)
    await db.insert(schema.accounts).values({
      walletId: WALLET,
      name: 'Savings',
      color: 'blue',
      currency: 'CHF',
      created: new Date(),
    })

    await server.until(() => server.stored.length === 1)
    await engine.idle()
    expect(await outbox()).toEqual([])
    expect(
      await decode(syncTables.accounts, server.stored[0]!, WALLET),
    ).toMatchObject({
      name: 'Savings',
    })
    // no page asked for the stream, so it closes once nothing is left to upload
    expect(server.current(`accounts:${WALLET}`)).toBeUndefined()
  })

  it('never uploads a received row', async () => {
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, account()),
    ])

    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await synced(`accounts:${WALLET}`)
    expect(await db.select().from(schema.accounts)).toHaveLength(1)

    expect(server.log.filter((e) => e.startsWith('send'))).toEqual([])
  })

  it('lets a newer received row cancel a pending local edit', async () => {
    const row = account()
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, row),
    ])
    server.acknowledge = false
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await synced(`accounts:${WALLET}`)

    await db
      .update(schema.accounts)
      .set({ name: 'Local' })
      .where(eq(schema.accounts.id, row.id))
    await server.until(() => server.log.includes(`send accounts:${WALLET}`))

    // the row is stored, and the trigger drops what it had queued, before this settles
    await server.current(`accounts:${WALLET}`)!.reply({
      rows: [
        await wire(syncTables.accounts, {
          ...row,
          name: 'Remote',
          opTime: new Date(Date.now() + 60_000),
        }),
      ],
    })
    expect(await outbox()).toEqual([])
    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Remote')
  })

  it('keeps a newer local edit queued when the server echoes an older upload', async () => {
    const row = account()
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await db.insert(schema.accounts).values({ ...row, opTime: undefined })
    await server.until(() => server.stored.length === 1)
    await engine.idle()
    const [uploaded] = server.stored

    server.acknowledge = false
    await db
      .update(schema.accounts)
      .set({ name: 'Newer' })
      .where(eq(schema.accounts.id, row.id))
    await server.until(
      () =>
        server.log.filter((e) => e === `send accounts:${WALLET}`).length === 2,
    )
    await server.current(`accounts:${WALLET}`)!.reply({
      rows: [{ ...uploaded!, syncedAt: new Date().toISOString() }],
    })

    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Newer')
    expect(await outbox()).toHaveLength(1)
  })

  it('uploads a new wallet before its grant, and its grant before its contents', async () => {
    server.ackDelay = 20
    await engine.start(USER)

    await db.transaction(async (tx) => {
      await tx
        .insert(schema.wallets)
        .values({
          id: WALLET,
          name: 'Home',
          currency: 'CHF',
          created: new Date(),
        })
      await tx
        .insert(schema.walletGrants)
        .values({ ...grant(), opTime: undefined })
      await tx
        .insert(schema.categories)
        .values({ walletId: WALLET, name: 'Food', color: 'red', icon: 'food' })
    })

    await server.until(() => server.log.includes(`ack categories:${WALLET}`))
    await engine.idle()
    expect(await outbox()).toEqual([])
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
    // the grant is uploaded once, on the stream that can claim the wallet
    expect(server.log).not.toContain(`send wallet_grants_issued:${USER}`)
  })

  it('does not reopen a stream the server refused until a grant arrives', async () => {
    server.refused.add(`accounts:${WALLET}`)
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])

    // the engine has taken the refusal in and run out of work, so nothing is left to reopen the stream
    await server.until(() => server.opened(`accounts:${WALLET}`).length === 1)
    await server.opened(`accounts:${WALLET}`)[0]!.live
    await engine.idle()
    expect(server.opened(`accounts:${WALLET}`)).toHaveLength(1)

    server.refused.clear()
    await synced(`wallet_grants_held:${USER}`)
    await server.current(`wallet_grants_held:${USER}`)!.reply({
      rows: [await wire(syncTables.wallet_grants_held, grant())],
    })
    await engine.idle()

    expect(server.opened(`accounts:${WALLET}`)).toHaveLength(2)
  })

  it('keeps the streams the old and new demands share, and closes the others', async () => {
    await engine.start(USER)
    engine.setDemand('test', ['accounts', 'records'], [WALLET])
    await server.until(
      () =>
        server.current(`accounts:${WALLET}`) !== undefined &&
        server.current(`records:${WALLET}`) !== undefined,
    )

    engine.setDemand('test', ['accounts', 'labels'], [WALLET])
    await server.until(
      () =>
        server.current(`records:${WALLET}`) === undefined &&
        server.current(`labels:${WALLET}`) !== undefined,
    )
    expect(server.opened(`accounts:${WALLET}`)).toHaveLength(1)
  })

  it('drops only the row the server refuses from a refused batch', async () => {
    // we expect errors, this prevents them from showing in the test run output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const good = account({ name: 'Good' })
    const bad = account({ name: 'Bad' })
    server.refuse = (rows) => rows.some((r) => r.id === bad.id)

    await engine.start(USER)
    await db.insert(schema.accounts).values([good, bad])

    // nothing is queued any more and the server took one of the two rows, so the other was dropped
    await server.until(
      () => engine.status.pending === 0 && server.stored.length === 1,
    )
    expect(server.stored.map((r) => r.id)).toEqual([good.id])
    error.mockRestore()
  })

  it('unwraps the stored grants on start', async () => {
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    const key = getDomainKey(WALLET)
    loginAgain()

    // the grants stream doesn't deliver a stored grant again
    await engine.start(USER)

    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('stashes rows it cannot decrypt yet, and stores them once a grant brings the key', async () => {
    const syncedAt = new Date('2026-02-01T00:00:00.000Z')
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, account(), syncedAt),
    ])
    const held = await wire(syncTables.wallet_grants_held, grant())
    loginAgain()

    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await synced(`accounts:${WALLET}`)
    expect(await db.select().from(schema.accounts)).toEqual([])
    expect(await createLocalStore(db).getCursor(`accounts:${WALLET}`)).toEqual(
      syncedAt,
    )

    await server.current(`wallet_grants_held:${USER}`)!.reply({ rows: [held] })
    // the row is stashed, so the key that opens it is what makes the engine store it, in the work the grant set off
    await engine.idle()
    expect(await db.select().from(schema.accounts)).toHaveLength(1)
    expect(await db.select().from(schema.syncUndecoded)).toEqual([])
  })

  it('stashes only the newest version of a row it cannot decrypt', async () => {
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
    await server.until(() => server.current(`accounts:${WALLET}`) !== undefined)
    const stream = server.current(`accounts:${WALLET}`)!

    void stream.reply({ rows: [await version(1, unheld)] })
    void stream.reply({ rows: [await version(3, unheld)] })
    void stream.reply({ rows: [await version(2, unheld)] })
    // decryptable, but older than the stashed version
    await stream.reply({ rows: [await version(0)] })
    expect(await db.select().from(schema.accounts)).toHaveLength(1)
    expect((await stash()).map((e) => e.opTime)).toEqual([at(3)])

    await stream.reply({ rows: [await version(4)] })
    expect(await stash()).toEqual([])
  })

  it('fetches the wallet of a grant claimed on another device', async () => {
    server.wallets = [
      await wire(syncTables.wallets, {
        id: WALLET,
        name: 'Shared',
        currency: 'CHF',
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

    await synced(`wallet_grants_held:${USER}`)
    const [stored] = await db.select().from(schema.wallets)
    expect(stored!.name).toBe('Shared')
    expect(await outbox()).toEqual([])
  })

  it("opens a peer's grant and fetches its wallet only once the peer's known-users entry arrives", async () => {
    // we expect errors, this prevents them from showing in the test run output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DOM_KEY_W = PRG(32)
    setDomainKey(SHARED_WALLET, DOM_KEY_W)
    server.wallets = [
      await wire(syncTables.wallets, {
        id: SHARED_WALLET,
        name: 'From Bob',
        currency: 'CHF',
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
    await synced(`wallet_grants_held:${USER}`)
    await synced(`known_users:${USER}`)
    expect(getDomainKey(SHARED_WALLET)).toBeUndefined()
    expect(await db.select().from(schema.wallets)).toEqual([])

    await server.current(`known_users:${USER}`)!.reply({
      rows: [await wire(syncTables.known_users, knownPeer())],
    })
    // the entry lets the grant open, and the key brings in the wallet it reaches
    await until(() => getDomainKey(SHARED_WALLET) !== undefined)
    await engine.idle()
    expect(await db.select().from(schema.wallets)).toHaveLength(1)
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
    error.mockRestore()
  })

  it("opens a peer's grant as soon as the peer's known-users entry is written locally", async () => {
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
    await synced(`wallet_grants_held:${USER}`)
    await synced(`known_users:${USER}`)
    expect(getDomainKey(SHARED_WALLET)).toBeUndefined()

    // what accepting a greeting link writes, before the engine uploads the entry
    await db.insert(schema.knownUsers).values(knownPeer())

    await until(() => getDomainKey(SHARED_WALLET) !== undefined)
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
    error.mockRestore()
  })

  it("forgets a wallet's key as soon as the user deletes the known-users entry vouching for its grant", async () => {
    // we expect errors, this prevents them from showing in the test run output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DOM_KEY_W = PRG(32)
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.known_users, [knownPeer()])
    await store.applyRemote(syncTables.wallet_grants_held, [
      peerGrant(SHARED_WALLET, DOM_KEY_W),
    ])
    loginAgain()

    await engine.start(USER)
    await synced(`wallet_grants_held:${USER}`)
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)

    await db.update(schema.knownUsers).set({ deleted: true })

    await until(() => getDomainKey(SHARED_WALLET) === undefined)
    expect(unverifiedIssuer(SHARED_WALLET)).toBe(PEER)
    error.mockRestore()
  })

  describe('the rotation flag the server publishes', () => {
    /**
     * The wallet row as the server serves it, with the column only the server writes
     */
    async function walletWire(rotating: boolean) {
      return {
        ...(await wire(syncTables.wallets, {
          id: WALLET,
          name: 'Home',
          currency: 'CHF',
          created: JANUARY,
          opTime: JANUARY,
          deleted: false,
        })),
        rotating,
      }
    }

    it('records a wallet the server reports another session is rotating', async () => {
      server.initial.set(`wallets:${USER}`, [await walletWire(true)])
      await engine.start(USER)
      engine.setDemand('test', ['wallets'])

      await synced(`wallets:${USER}`)
      expect(
        (await db.select().from(schema.walletRotations))[0]?.walletId,
      ).toBe(WALLET)
    })

    it('records the flag of a wallet row it cannot open', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      // sealed while the key is still held, then the key is forgotten, which is how a wallet shared by someone not verified yet arrives
      server.initial.set(`wallets:${USER}`, [await walletWire(true)])
      forgetDomainKey(WALLET)
      await engine.start(USER)
      engine.setDemand('test', ['wallets'])

      await synced(`wallets:${USER}`)
      expect(await db.select().from(schema.walletRotations)).toHaveLength(1)
      expect(await db.select().from(schema.wallets)).toEqual([])
      error.mockRestore()
    })

    it('forgets the flag and retries the wallet once the rotation ends', async () => {
      server.failures.set(`accounts:${WALLET}`, 'unavailable')
      server.initial.set(`wallets:${USER}`, [await walletWire(true)])
      await engine.start(USER)
      engine.setDemand('test', ['wallets', 'accounts'], [WALLET])
      await until(() => engine.status.locked.includes(WALLET))

      server.failures.clear()
      await server.current(`wallets:${USER}`)!.reply({
        rows: [await walletWire(false)],
      })

      await engine.idle()

      expect(await db.select().from(schema.walletRotations)).toEqual([])
      expect(engine.status.locked).not.toContain(WALLET)
    })

    /**
     * A version of SHARED_WALLET as the server serves it, sealed under the domain key held while this runs
     */
    async function sharedWire(
      rotating: boolean,
      overrides: Partial<schema.Wallet> = {},
    ) {
      return {
        ...(await wire(
          syncTables.wallets,
          {
            id: SHARED_WALLET,
            name: 'From Bob',
            currency: 'CHF',
            created: JANUARY,
            opTime: JANUARY,
            deleted: false,
            ...overrides,
          },
          new Date(),
          SHARED_WALLET,
        )),
        rotating,
      }
    }

    const later = (ms: number) => new Date(JANUARY.valueOf() + ms)

    /**
     * Deliver `grant` on the grants stream, as revoking access or granting it again does
     */
    async function deliverGrant(grant: schema.WalletGrant) {
      await server
        .current(`wallet_grants_held:${USER}`)!
        .reply({ rows: [await wire(syncTables.wallet_grants_held, grant)] })
      await engine.idle()
    }

    /**
     * Bring USER to holding PEER's grant on SHARED_WALLET, with its row stored and flagged rotating, and then losing access to it
     *
     * @returns The grant as the revocation left it, to deliver again
     */
    async function revokedWhileFlagged(DOM_KEY_W: Uint8Array) {
      const held = peerGrant(SHARED_WALLET, DOM_KEY_W)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      server.initial.set(`wallets:${USER}`, [await sharedWire(true)])
      loginAgain()
      const store = createLocalStore(db)
      await store.applyRemote(syncTables.known_users, [knownPeer()])
      await store.applyRemote(syncTables.wallet_grants_held, [held])

      await engine.start(USER)
      engine.setDemand('test', ['wallets'])
      await synced(`wallets:${USER}`)
      expect(
        await db
          .select()
          .from(schema.wallets)
          .where(eq(schema.wallets.id, SHARED_WALLET)),
      ).toHaveLength(1)
      expect(await db.select().from(schema.walletRotations)).toHaveLength(1)

      const revoked = { ...held, deleted: true, opTime: later(1) }
      await deliverGrant(revoked)
      expect(getDomainKey(SHARED_WALLET)).toBeUndefined()
      return revoked
    }

    it('clears the flag of a wallet whose access was revoked and granted again', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      const ended = await sharedWire(false)
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      server.wallets = [ended]

      await deliverGrant({ ...revoked, deleted: false, opTime: later(2) })

      expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
      expect(server.walletLookups.at(-1)).toEqual([SHARED_WALLET])
      expect(await db.select().from(schema.walletRotations)).toEqual([])
    })

    it('keeps the flag when the rotation is still running as access comes back', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      const running = await sharedWire(true)
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      server.wallets = [running]

      await deliverGrant({ ...revoked, deleted: false, opTime: later(2) })

      expect(server.walletLookups.at(-1)).toEqual([SHARED_WALLET])
      expect(
        (await db.select().from(schema.walletRotations))[0]?.walletId,
      ).toBe(SHARED_WALLET)
    })

    it('keeps the flag while access is still revoked', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      const ended = await sharedWire(false)
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      server.wallets = [ended]
      // the server serves the row to nobody whose grant on it is deleted, so the flag can't be cleared by asking
      server.invisibleWallets.add(SHARED_WALLET)
      server.walletLookups.length = 0

      await deliverGrant({ ...revoked, opTime: later(2) })

      // the key went with the grant, so the wallet is left out before the request is even made
      expect(server.walletLookups).toEqual([])
      expect(
        (await db.select().from(schema.walletRotations))[0]?.walletId,
      ).toBe(SHARED_WALLET)
    })

    it('applies a wallet row that changed while access was revoked', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      // what rotating the wallet uploaded while we couldn't see it
      const renamed = await sharedWire(false, {
        name: 'Renamed',
        opTime: later(5),
      })
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      server.wallets = [renamed]

      await deliverGrant({ ...revoked, deleted: false, opTime: later(2) })

      const [stored] = await db.select().from(schema.wallets)
      expect(stored!.name).toBe('Renamed')
      expect(stored!.opTime).toEqual(later(5))
    })

    it('leaves the wallets of grants that did not change out of the request', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      const ended = await sharedWire(false)
      // WALLET is held and has no row of its own here, which is exactly what the fetch asks for when nothing names what changed
      await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
        grant(),
      ])
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      expect(server.walletLookups.flat()).toContain(WALLET)
      server.wallets = [ended]
      server.walletLookups.length = 0

      await deliverGrant({ ...revoked, deleted: false, opTime: later(2) })

      expect(server.walletLookups).toEqual([[SHARED_WALLET]])
      expect(await db.select().from(schema.walletRotations)).toEqual([])
    })
  })

  describe('a wallet kept available offline', () => {
    it('opens every one of its streams with no page asking for them', async () => {
      await db.insert(schema.walletGrants).values(grant())
      await db.insert(schema.offlineWallets).values({ walletId: WALLET })

      await engine.start(USER)
      await engine.idle()

      expect(
        [...WALLET_TABLES, 'wallets'].filter(
          (name) =>
            server.current(`${name}:${name === 'wallets' ? USER : WALLET}`) ===
            undefined,
        ),
      ).toEqual([])
    })

    it('closes them again once the wallet is no longer kept offline', async () => {
      await db.insert(schema.walletGrants).values(grant())
      await db.insert(schema.offlineWallets).values({ walletId: WALLET })
      await engine.start(USER)
      await synced(`records:${WALLET}`)

      await db.delete(schema.offlineWallets)

      await server.until(
        () => server.current(`records:${WALLET}`) === undefined,
      )
    })

    it('says a wallet holds rows it could not open, so forking warns about them', async () => {
      const store = createLocalStore(db)
      expect(await store.hasUnopenedRows(WALLET)).toBe(false)

      await store.applyRemote(syncTables.accounts, [], undefined, [
        {
          table: syncTables.accounts.name,
          rowId: crypto.randomUUID(),
          domain: WALLET,
          opTime: JANUARY,
          wire: {},
        },
      ])

      expect(await store.hasUnopenedRows(WALLET)).toBe(true)
      expect(await store.hasUnopenedRows(SHARED_WALLET)).toBe(false)
    })

    it('forgets which wallets are kept offline when the local database is cleared', async () => {
      await db.insert(schema.offlineWallets).values({ walletId: WALLET })
      await engine.start(USER)

      await engine.clear()

      expect(await db.select().from(schema.offlineWallets)).toEqual([])
    })
  })

  describe('a revoked wallet still stored here', () => {
    const shared = () => ({
      id: SHARED_WALLET,
      name: 'Shared',
      currency: 'CHF',
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    })

    it('is reported until it is gone, so leaving warns about it', async () => {
      const store = createLocalStore(db)
      await store.applyRemote(syncTables.wallets, [shared()])
      await store.applyRemote(syncTables.wallet_grants_held, [
        peerGrant(SHARED_WALLET, PRG(32)),
      ])
      await engine.start(USER)
      expect(engine.status.revoked).toEqual([])

      await store.applyRemote(syncTables.wallet_grants_held, [
        {
          ...peerGrant(SHARED_WALLET, PRG(32)),
          opTime: FEBRUARY,
          deleted: true,
        },
      ])
      await until(() => engine.status.revoked.includes(SHARED_WALLET))

      await db
        .delete(schema.wallets)
        .where(eq(schema.wallets.id, SHARED_WALLET))
      await until(() => engine.status.revoked.length === 0)
    })

    it('is not reported for a wallet we own that another session deleted', async () => {
      const store = createLocalStore(db)
      await store.applyRemote(syncTables.wallets, [{ ...shared(), id: WALLET }])
      await store.applyRemote(syncTables.wallet_grants_held, [
        grant({ deleted: true }),
      ])

      await engine.start(USER)
      await engine.idle()

      expect(engine.status.revoked).toEqual([])
    })
  })

  describe('a wallet whose access comes back', () => {
    const K1 = PRG(32)
    const K2 = PRG(32)

    /**
     * The shared wallet stored here under PEER's grant, with one account in it
     */
    async function sharedWithUs() {
      const store = createLocalStore(db)
      const held = peerGrant(SHARED_WALLET, K1)
      await store.applyRemote(syncTables.known_users, [knownPeer()])
      await store.applyRemote(syncTables.wallet_grants_held, [held])
      loginAgain()
      setDomainKey(SHARED_WALLET, K1)
      await store.applyRemote(syncTables.wallets, [
        {
          id: SHARED_WALLET,
          name: 'From Bob',
          currency: 'CHF',
          created: JANUARY,
          opTime: JANUARY,
          deleted: false,
        },
      ])
      const theirs = account({ walletId: SHARED_WALLET, name: 'Theirs' })
      await store.applyRemote(syncTables.accounts, [theirs])
      return { theirs, held }
    }

    /**
     * What the server serves once the owner shared the wallet again under a new key
     */
    function reshared() {
      return {
        ...peerGrant(SHARED_WALLET, K2, { grantedAt: FEBRUARY }),
        opTime: new Date(Date.now() + 1000),
      }
    }

    it('uploads a row edited while the access was gone once it comes back', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const { theirs, held } = await sharedWithUs()
      await engine.start(USER)
      await synced(`wallet_grants_held:${USER}`)

      // the owner revoked us, and we kept the wallet and edited it anyway
      void server.current(`wallet_grants_held:${USER}`)!.reply({
        rows: [
          await wire(syncTables.wallet_grants_held, {
            ...held,
            deleted: true,
            opTime: new Date(Date.now() + 500),
          }),
        ],
      })
      await until(() => getDomainKey(SHARED_WALLET) === undefined)
      await db
        .update(schema.accounts)
        .set({ name: 'Mine' })
        .where(eq(schema.accounts.id, theirs.id))

      // the owner shared the wallet again, under the key its rotation gave it
      setDomainKey(SHARED_WALLET, K2)
      await server.current(`wallet_grants_held:${USER}`)!.reply({
        rows: [await wire(syncTables.wallet_grants_held, reshared())],
      })
      await engine.idle()

      const [stored] = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.id, theirs.id))
      expect(stored?.name).toBe('Mine')
      // the edit is uploaded like any other made offline, and last-write-wins settles it against the server's version
      await server.until(() =>
        server.stored.some((row) => row.id === theirs.id),
      )
      expect(await outbox()).toEqual([])
      error.mockRestore()
    })

    it('keeps what is stored for a wallet whose access was never lost', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const { theirs } = await sharedWithUs()
      await engine.start(USER)
      await synced(`wallet_grants_held:${USER}`)

      engine.setDemand('test', ['accounts'], [SHARED_WALLET])
      await db
        .update(schema.accounts)
        .set({ name: 'Renamed' })
        .where(eq(schema.accounts.id, theirs.id))

      // the owner rotated the wallet without ever revoking us, so the grant is reissued under a new key
      setDomainKey(SHARED_WALLET, K2)
      await server.current(`wallet_grants_held:${USER}`)!.reply({
        rows: [await wire(syncTables.wallet_grants_held, reshared())],
      })
      await engine.idle()

      const [stored] = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.id, theirs.id))
      expect(stored?.name).toBe('Renamed')
      // the edit is uploaded like any other made offline
      await server.until(() =>
        server.stored.some((row) => row.id === theirs.id),
      )
      error.mockRestore()
    })
  })

  it('settles once the requested streams finished their initial sync and uploads', async () => {
    server.ackDelay = 50
    await engine.start(USER)
    await db.insert(schema.accounts).values(account())

    await engine.settle(['accounts'], [WALLET])

    expect(await outbox()).toEqual([])
    expect(server.stored).toHaveLength(1)
  })

  it('downloads the known-users list again, deleted entries included, which a first sync leaves out', async () => {
    const current = knownPeer({ version: 2 })
    const forgotten = knownPeer({ deleted: true })
    server.initial.set(`known_users:${USER}`, [
      await wire(syncTables.known_users, current, new Date(), USER),
      await wire(syncTables.known_users, forgotten, new Date(), USER),
    ])
    await engine.start(USER)
    await synced(`known_users:${USER}`)
    expect(await db.select().from(schema.knownUsers)).toHaveLength(1)

    await engine.resyncKnownUsers()
    await synced(`known_users:${USER}`)

    const stored = await db.select().from(schema.knownUsers)
    expect(stored.map((peer) => peer.id).sort()).toEqual(
      [current.id, forgotten.id].sort(),
    )
  })

  it('settles a table holding a row it could not open, unless the caller needs every row opened', async () => {
    await engine.start(USER)
    await synced(`known_users:${USER}`)
    await createLocalStore(db).applyRemote(
      syncTables.known_users,
      [],
      undefined,
      [
        {
          table: syncTables.known_users.name,
          rowId: crypto.randomUUID(),
          domain: USER,
          opTime: JANUARY,
          wire: {},
        },
      ],
    )

    await engine.settle(['known_users'])

    await expect(
      engine.settle(['known_users'], [], { timeout: 50, everyRowOpened: true }),
    ).rejects.toThrow(/cannot open/)
  })

  it('resumes uploads once another session abandons its rotation', async () => {
    server.failures.set(`accounts:${WALLET}`, 'unavailable')
    const key = getDomainKey(WALLET)
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await until(() => engine.status.locked.includes(WALLET))
    await db.insert(schema.accounts).values(account())
    // the engine has the row and nothing left to do with it but wait out the refusal
    await until(() => engine.status.pending === 1)
    await engine.idle()
    expect(await outbox()).toHaveLength(1)

    // the other session's rotation lock expired, and the key never changed
    server.failures.clear()

    await until(() => engine.status.pending === 0)
    expect(await outbox()).toEqual([])
    expect(engine.status.locked).toEqual([])
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('stops reporting a wallet as rotating elsewhere once its stream is refused for lack of access', async () => {
    server.failures.set(`accounts:${WALLET}`, 'unavailable')
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])
    await until(() => engine.status.locked.includes(WALLET))

    // the rotation the owner started ends with the access revoked, so the stream is refused for good instead of going live
    server.failures.set(`accounts:${WALLET}`, 'permission_denied')

    await until(() => !engine.status.locked.includes(WALLET))
  })

  it('keeps a batch queued whole while another session rotates the wallet', async () => {
    let rotating = true
    server.refuse = () => rotating
    server.refuseCode = 'unavailable'
    await engine.start(USER)
    await db.insert(schema.accounts).values([account(), account()])

    await until(() => engine.status.locked.includes(WALLET))
    await until(() => engine.status.pending === 2)
    await engine.idle()
    expect(await outbox()).toHaveLength(2)
    rotating = false

    await until(() => engine.status.pending === 0)
    expect(await outbox()).toEqual([])
    const batches = server
      .opened(`accounts:${WALLET}`)
      .flatMap((stream) => stream.sent)
    expect(batches.every((batch) => batch.rows.length === 2)).toBe(true)
    expect(engine.status.locked).toEqual([])
  })

  it('deletes the local grant of a wallet the server reports as not found', async () => {
    server.failures.set(`accounts:${WALLET}`, 'not_found')
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    loginAgain()

    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET])

    // dropping the grant is what the engine does with the refusal, and it has nothing left to do afterwards
    await until(() => getDomainKey(WALLET) === undefined)
    await engine.idle()
    expect((await db.select().from(schema.walletGrants))[0]?.deleted).toBe(true)
    expect(await outbox()).toEqual([])
    expect(server.opened(`accounts:${WALLET}`)).toHaveLength(1)
  })

  it("deletes a wallet locally when the user's own grant on it arrives deleted", async () => {
    const store = createLocalStore(db)
    const held = grant()
    await store.applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        currency: 'CHF',
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    await store.applyRemote(syncTables.wallet_grants_held, [held])
    loginAgain()
    await engine.start(USER)
    await synced(`wallet_grants_held:${USER}`)

    // another session deleted the wallet while this device was offline, which deleted every grant on it. the `wallets` stream joins through the user's grant, so it never delivers the deleted wallet row
    await server.current(`wallet_grants_held:${USER}`)!.reply({
      rows: [
        await wire(syncTables.wallet_grants_held, {
          ...held,
          deleted: true,
          opTime: new Date('2026-02-01T00:00:00.000Z'),
        }),
      ],
    })

    expect((await db.select().from(schema.wallets))[0]?.deleted).toBe(true)
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(await outbox()).toEqual([])
  })

  it('stores a wallet row sealed under a new key once the rewrapped grant arrives', async () => {
    const home = {
      id: WALLET,
      name: 'Home',
      currency: 'CHF',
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
    await server.until(() => server.current(`wallets:${USER}`) !== undefined)

    // renamed during a rotation, so sealed under the new key
    const DOM_KEY_W = PRG(32)
    await server.current(`wallets:${USER}`)!.reply({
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
    expect(await db.select().from(schema.syncUndecoded)).toHaveLength(1)
    await server.current(`wallet_grants_held:${USER}`)!.reply({
      rows: [
        await wire(syncTables.wallet_grants_held, rotatedGrant(DOM_KEY_W)),
      ],
    })
    // the key the grant brings is what opens the stashed row, in the work it sets off
    await engine.idle()
    expect((await db.select().from(schema.wallets))[0]?.name).toBe('Renamed')
  })

  describe('a wallet whose owner reissued its grant under keys not verified yet', () => {
    const K1 = PRG(32)
    const K2 = PRG(32)

    // USER holds PEER's wallet under K1, then PEER changes their password and reissues the grant under K2
    async function reissued() {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const first = peerGrant(SHARED_WALLET, K1)
      const store = createLocalStore(db)
      await store.applyRemote(syncTables.known_users, [knownPeer()])
      await store.applyRemote(syncTables.wallet_grants_held, [first])
      await store.applyRemote(syncTables.wallets, [
        {
          id: SHARED_WALLET,
          name: 'From Bob',
          currency: 'CHF',
          created: JANUARY,
          opTime: JANUARY,
          deleted: false,
        },
      ])
      loginAgain()
      await engine.start(USER)
      engine.setDemand('test', ['wallets'])
      await synced(`wallet_grants_held:${USER}`)

      const second = {
        ...peerGrant(SHARED_WALLET, K2, {
          signer: PEER_NEW_KEYS,
          grantedAt: FEBRUARY,
        }),
        id: first.id,
        opTime: FEBRUARY,
      }
      await server.current(`wallet_grants_held:${USER}`)!.reply({
        rows: [await wire(syncTables.wallet_grants_held, second)],
      })
      await until(() => unverifiedIssuer(SHARED_WALLET) === PEER)
      expect(getDomainKey(SHARED_WALLET)).toEqual(K1)
      return second
    }

    it('holds back a rename until the owner is verified again, then uploads it under the new key', async () => {
      await reissued()
      await db
        .update(schema.wallets)
        .set({ name: 'Renamed' })
        .where(eq(schema.wallets.id, SHARED_WALLET))
      // the engine has the rename and nothing left to do with it while the owner is unverified
      await until(() => engine.status.pending === 1)
      await engine.idle()
      expect(await outbox()).toHaveLength(1)
      expect(server.stored.some((row) => row.id === SHARED_WALLET)).toBe(false)

      // what accepting a new greeting link from PEER writes
      await db.insert(schema.knownUsers).values(
        knownPeer({
          signingPublicKey: PEER_NEW_KEYS.sign.publicKey,
          version: 2,
        }),
      )

      await server.until(() =>
        server.stored.some((row) => row.id === SHARED_WALLET),
      )
      expect(getDomainKey(SHARED_WALLET)).toEqual(K2)
      const sent = server.stored.find((row) => row.id === SHARED_WALLET)!
      expect(await decode(syncTables.wallets, sent)).toMatchObject({
        name: 'Renamed',
      })
    })

    it("keeps the wallet's streams open while a rename waits", async () => {
      await reissued()
      await db
        .update(schema.wallets)
        .set({ name: 'Renamed' })
        .where(eq(schema.wallets.id, SHARED_WALLET))

      engine.setDemand('test', ['wallets', 'accounts'], [SHARED_WALLET])
      await engine.idle()

      expect(server.current(`accounts:${SHARED_WALLET}`)).toBeDefined()
    })

    it('still uploads leaving the wallet', async () => {
      const second = await reissued()
      const [held] = await db
        .select()
        .from(schema.walletGrants)
        .where(eq(schema.walletGrants.id, second.id))

      await deleteWallet(SHARED_WALLET, held)
      expect(unverifiedIssuer(SHARED_WALLET)).toBeUndefined()

      await server.until(() =>
        server.stored.some((row) => row.id === second.id && row.deleted),
      )
    })
  })

  it('refuses a row served for a wallet it does not belong to', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const foreign = account({ walletId: SHARED_WALLET, name: 'Private' })
    await createLocalStore(db).applyRemote(syncTables.accounts, [foreign])
    // stored in SHARED_WALLET, then resealed under WALLET's key by someone holding it
    const moved = { ...foreign, walletId: WALLET, opTime: new Date() }
    // names SHARED_WALLET in its own column
    const elsewhere = account({ walletId: SHARED_WALLET })
    // belongs to an account of SHARED_WALLET
    const spent = record({ accountId: foreign.id })
    const kept = account()
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, moved),
      await wire(syncTables.accounts, kept),
      await wire(syncTables.accounts, elsewhere),
    ])
    server.initial.set(`records:${WALLET}`, [
      await wire(syncTables.records, spent),
    ])

    await engine.start(USER)
    engine.setDemand('test', ['accounts', 'records'], [WALLET])
    await synced(`accounts:${WALLET}`)
    await synced(`records:${WALLET}`)

    const accounts = await db.select().from(schema.accounts)
    expect(accounts.map((a) => [a.id, a.walletId]).sort()).toEqual(
      [
        [foreign.id, SHARED_WALLET],
        [kept.id, WALLET],
      ].sort(),
    )
    expect(await db.select().from(schema.records)).toEqual([])
    expect(error).toHaveBeenCalled()
  })

  it.each(['wallet_grants_held', 'known_users'])(
    'uploads no sealed row before %s has caught up',
    async (table) => {
      // either table can bring a newer domain key, so sealing earlier could use a stale one
      server.withheld.add(`${table}:${USER}`)
      await engine.start(USER)
      await db.insert(schema.accounts).values(account())

      // the engine has the row and nothing left to do with it while the table it waits for is silent
      await until(() => engine.status.pending === 1)
      await engine.idle()
      expect(
        server.opened(`accounts:${WALLET}`).flatMap((s) => s.sent),
      ).toEqual([])

      server.release(`${table}:${USER}`)
      await until(() => engine.status.pending === 0)
      expect(await outbox()).toEqual([])
    },
  )

  it('keeps a row the server refuses as dated in the future queued until the server accepts it', async () => {
    let ahead = true
    server.refuse = () => ahead
    server.refuseCode = 'out_of_range'
    await engine.start(USER)
    await db.insert(schema.accounts).values(account())

    await server.until(() => server.log.includes(`send accounts:${WALLET}`))
    await engine.idle()
    expect(await outbox()).toHaveLength(1)
    expect(engine.status.locked).toEqual([])
    ahead = false

    await until(() => engine.status.pending === 0)
    expect(await outbox()).toEqual([])
  })

  it('stops reconnecting once the server says the session ended', async () => {
    for (const table of ['wallet_grants_held', 'known_users']) {
      server.failures.set(`${table}:${USER}`, 'unauthenticated')
    }

    await engine.start(USER)
    await until(() => engine.status.sessionEnded)
    // nothing is scheduled any more, so no stream is opened again
    await engine.idle()
    expect(server.opened(`wallet_grants_held:${USER}`)).toHaveLength(1)

    // the same user logging in again
    server.failures.clear()
    await engine.start(USER)
    await server.until(
      () => server.opened(`wallet_grants_held:${USER}`).length === 2,
    )
    expect(engine.status.sessionEnded).toBe(false)
  })

  it('asks whether the session is still valid when a handshake never opens, and stops reconnecting if it is not', async () => {
    for (const table of ['wallet_grants_held', 'known_users']) {
      server.unreachable.add(`${table}:${USER}`)
    }
    server.sessionValid = false

    await engine.start(USER)
    await engine.idle()

    expect(engine.status.sessionEnded).toBe(true)
    // one question for the streams that failed together, and neither of them opened again
    expect(server.log.filter((entry) => entry === 'probe')).toHaveLength(1)
    expect(
      server.log.filter((entry) => entry.startsWith('unreachable')),
    ).toHaveLength(2)
  })

  it('keeps reconnecting when a handshake never opens while the session is still valid', async () => {
    const key = `known_users:${USER}`
    server.unreachable.add(key)

    await engine.start(USER)
    await server.until(
      () =>
        server.log.filter((entry) => entry === `unreachable ${key}`).length > 1,
    )

    expect(engine.status.sessionEnded).toBe(false)
    expect(server.log).toContain('probe')
  })

  it('reports the keys ready once the stored grants are unwrapped, until stopped', async () => {
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    loginAgain()
    expect(engine.status.complete.domainKeys).toBe(false)

    await engine.start(USER)
    expect(engine.status.complete.domainKeys).toBe(true)
    expect(getDomainKey(WALLET)).toBeDefined()

    await engine.stop()
    expect(engine.status.complete.domainKeys).toBe(false)
  })

  it('clears every synced row, stashed row, cursor and queued change', async () => {
    server.initial.set(`known_users:${USER}`, [
      await wire(syncTables.known_users, knownPeer()),
    ])
    await engine.start(USER)
    await synced(`known_users:${USER}`)
    expect(await db.select().from(schema.knownUsers)).toHaveLength(1)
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

describe('status', () => {
  it('keeps a table caught up while its stream drops and opens again, so its list never reads as loading again', async () => {
    await engine.start(USER)
    const key = `known_users:${USER}`
    await synced(key)
    expect(engine.status.caughtUp).toContain(key)

    // the rows the first initial sync delivered are still stored, whatever the new stream is doing
    server.current(key)!.close()
    await server.until(() => server.opened(key).length === 2)
    expect(engine.catchingUp(['known_users'])).toBe(false)

    await synced(key)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('forgets what was caught up when it starts again, and when the local data is cleared', async () => {
    await engine.start(USER)
    await synced(`known_users:${USER}`)

    await engine.stop()
    // stopping keeps the rows, so the lists they fill are not loading again
    expect(engine.status.caughtUp).toContain(`known_users:${USER}`)

    await engine.start(USER)
    expect(engine.status.caughtUp).toEqual([])

    await synced(`known_users:${USER}`)
    await engine.clear()
    expect(engine.status.caughtUp).toEqual([])
  })

  it('says a table is catching up until its initial sync lands', async () => {
    server.withheld.add(`known_users:${USER}`)
    await engine.start(USER)
    expect(engine.catchingUp(['known_users'])).toBe(true)

    server.release(`known_users:${USER}`)
    await synced(`known_users:${USER}`)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('says a table the server refuses is not catching up, since its stream never opens again', async () => {
    server.refused.add(`accounts:${SHARED_WALLET}`)
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [SHARED_WALLET])

    await until(() =>
      engine.status.refused.includes(`accounts:${SHARED_WALLET}`),
    )
    expect(engine.catchingUp(['accounts'], [SHARED_WALLET])).toBe(false)
  })

  it('says everything is catching up while the app opens the session, before the engine runs', async () => {
    engine.setStarting(true)
    expect(engine.catchingUp(['known_users'])).toBe(true)

    engine.setStarting(false)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('says a wallet table is catching up for the wallets asked for, and not for the others', async () => {
    server.withheld.add(`accounts:${SHARED_WALLET}`)
    await engine.start(USER)
    engine.setDemand('test', ['accounts'], [WALLET, SHARED_WALLET])
    await synced(`accounts:${WALLET}`)

    expect(engine.catchingUp(['accounts'], [WALLET])).toBe(false)
    expect(engine.catchingUp(['accounts'], [SHARED_WALLET])).toBe(true)
  })

  it('says nothing is catching up while no session is syncing, since no row is on its way', async () => {
    expect(engine.catchingUp(['known_users'])).toBe(false)

    await engine.start(USER)
    await synced(`known_users:${USER}`)
    await engine.stop()
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('says nothing is catching up once the server ended the session', async () => {
    server.failures.set(`known_users:${USER}`, 'unauthenticated')
    await engine.start(USER)

    await until(() => engine.status.sessionEnded)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('is busy while a stream has yet to deliver its initial sync, and working meanwhile is false', async () => {
    server.withheld.add(`known_users:${USER}`)
    await engine.start(USER)

    // the engine has nothing left to do itself, and the data on screen is still incomplete
    await engine.idle()
    expect(engine.status.working).toBe(false)
    expect(engine.status.busy).toBe(true)

    server.release(`known_users:${USER}`)
    await synced(`known_users:${USER}`)
    expect(engine.status.busy).toBe(false)
  })

  it('is busy while a stream waits out its backoff, with nothing left of its own to do', async () => {
    await engine.start(USER)
    const key = `known_users:${USER}`
    await synced(key)

    // refused so it closes without going live, which is what puts it on a backoff rather than reopening at once
    server.failures.set(key, 'internal')
    server.current(key)!.close()
    await until(() => !engine.status.working && engine.status.busy)

    server.failures.delete(key)
    await synced(key)
    expect(engine.status.busy).toBe(false)
  })

  it('is busy while the app opens a session, before the engine runs', async () => {
    engine.setStarting(true)
    expect(engine.status.busy).toBe(true)

    engine.setStarting(false)
    expect(engine.status.busy).toBe(false)
  })

  it('is not busy while no session is syncing', async () => {
    expect(engine.status.busy).toBe(false)

    await engine.start(USER)
    await synced(`known_users:${USER}`)
    await engine.stop()
    expect(engine.status.busy).toBe(false)
  })
})

describe('key rotation', () => {
  // a rotation syncs every table of the wallet
  vi.setConfig({ testTimeout: 20 * 1000 })

  const home = {
    id: WALLET,
    name: 'Home',
    currency: 'CHF',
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

  it("re-encrypts every row, deleted ones included, before rewrapping the owner's grant", async () => {
    const { own, kept, closed } = await seed()
    loginAgain()
    await engine.start(USER)
    const old = getDomainKey(WALLET)!
    const log: string[] = []

    await rotationWith(log).rotate(WALLET, [])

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

    // the owner's grant went up rewrapped for the new key, after the rows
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
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: DOM_KEY_W,
      stage: 'reencrypting',
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await createLocalStore(db).requeueWallet(WALLET)
    loginAgain()

    await engine.start(USER)
    expect(getDomainKey(WALLET)).toEqual(DOM_KEY_W)
    const rotation = rotationWith([])
    await rotation.resume()

    await until(() => rotation.status.rotating.length === 0)
    expect(await db.select().from(schema.keyRotations)).toEqual([])
    const sent = server.stored.filter((r) => r.id === kept.id).at(-1)!
    expect(await decode(syncTables.accounts, sent, WALLET)).toMatchObject({
      name: 'Kept',
    })
  })

  it('waits for a takeover when another session holds the rotation lock', async () => {
    await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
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
    // the rotation gives up on its own once the lock is held elsewhere, so nothing else is tried
    await until(() => rotation.status.stuck.includes(WALLET))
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

  it('deletes every grant the owner did not confirm before taking the lock, and uploads it deleted', async () => {
    await seed()
    const toPeer = grant({ userId: PEER, accessLevel: 'read' })
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_issued, [
      toPeer,
    ])
    loginAgain()
    await engine.start(USER)
    let deletedAtLock: boolean | undefined
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      lock: async () => {
        const [stored] = await db
          .select()
          .from(schema.walletGrants)
          .where(eq(schema.walletGrants.id, toPeer.id))
        deletedAtLock = stored!.deleted
        return true
      },
      unlock: async () => {},
      retryDelay: 10,
    })

    await rotation.rotate(WALLET, [])

    expect(deletedAtLock).toBe(true)
    const sent = server.stored.filter((r) => r.id === toPeer.id).at(-1)!
    expect(sent.deleted).toBe(true)
  })

  it('resumes with the confirmed list it started with', async () => {
    await seed()
    const toPeer = grant({ userId: PEER, accessLevel: 'read' })
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_issued, [
      toPeer,
    ])
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await createLocalStore(db).requeueWallet(WALLET)
    loginAgain()
    await engine.start(USER)

    const rotation = rotationWith([])
    await rotation.resume()

    await until(() => rotation.status.rotating.length === 0)
    expect(await db.select().from(schema.keyRotations)).toEqual([])
    const sent = server.stored.filter((r) => r.id === toPeer.id).at(-1)!
    expect(sent.deleted).toBe(true)
  })

  it('leaves alone a rotation prepared under other account keys', async () => {
    await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'locking',
      keep: [],
      signingPublicKey: PEER_KEYS.sign.publicKey,
    })
    loginAgain()
    await engine.start(USER)
    const log: string[] = []

    // a rotation it leaves alone is one `resume` is done with when it returns
    await rotationWith(log).resume()

    expect(log).toEqual([])
    expect(await db.select().from(schema.keyRotations)).toHaveLength(1)
  })

  it('keeps the current key while a rotation has not taken the lock', async () => {
    await seed()
    const key = getDomainKey(WALLET)
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'locking',
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await engine.stop()

    await engine.start(USER)

    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('keeps the new key when the server replays the grant a rotation replaced', async () => {
    const { own } = await seed()
    loginAgain()
    await engine.start(USER)

    await rotationWith([]).rotate(WALLET, [])
    const DOM_KEY_W = getDomainKey(WALLET)!

    const [source] = await db.select().from(schema.keySources)
    expect(source!.grantedAt > own.grantedAt).toBe(true)
    // the server withholds the echo of the rewrapped grant and serves the replaced grant again
    await server.current(`wallet_grants_held:${USER}`)!.reply({
      rows: [
        await wire(syncTables.wallet_grants_held, {
          ...own,
          opTime: new Date(Date.now() + 1000),
        }),
      ],
    })
    await engine.idle()
    expect(getDomainKey(WALLET)).toEqual(DOM_KEY_W)
  })

  it('lets a later revocation replace the confirmed list only before the lock is taken', async () => {
    await seed()
    loginAgain()
    await engine.start(USER)
    const rotation = rotationWith([])
    const first = [
      { id: crypto.randomUUID(), userId: PEER, accessLevel: 'read' },
    ]
    await rotation.prepare(WALLET, first, KEYS.sign.publicKey)

    await rotation.prepare(WALLET, [], KEYS.sign.publicKey)
    const [stored] = await db.select().from(schema.keyRotations)
    expect(stored!.keep).toEqual([])

    await db
      .update(schema.keyRotations)
      .set({ stage: 'reencrypting' })
      .where(eq(schema.keyRotations.walletId, WALLET))
    await expect(
      rotation.prepare(WALLET, first, KEYS.sign.publicKey),
    ).rejects.toThrow(/other people/)
  })

  it('replaces a rotation prepared under other account keys that never took the lock', async () => {
    await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'locking',
      keep: [],
      signingPublicKey: PEER_KEYS.sign.publicKey,
    })
    loginAgain()
    await engine.start(USER)
    const log: string[] = []

    await rotationWith(log).rotate(WALLET, [])

    expect(log).toEqual([`lock ${WALLET}`, `unlock ${WALLET}`])
  })

  it("abandons the rotation once the owner's grant is deleted", async () => {
    const { own } = await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      { ...own, deleted: true, opTime: new Date() },
    ])
    loginAgain()
    await engine.start(USER)
    const log: string[] = []

    const rotation = rotationWith(log)
    await rotation.resume()

    await until(() => rotation.status.rotating.length === 0)
    expect(await db.select().from(schema.keyRotations)).toEqual([])
    expect(log).toEqual([`unlock ${WALLET}`])
  })

  it('keeps an abandoned rotation until the server confirms its flag is clear', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { own } = await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      { ...own, deleted: true, opTime: new Date() },
    ])
    loginAgain()
    await engine.start(USER)
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      lock: async () => true,
      unlock: async () => {
        throw new Error('another session is rotating this wallet')
      },
      retryDelay: 10,
    })

    await rotation.resume()

    await until(() => rotation.status.stuck.includes(WALLET))
    expect(await db.select().from(schema.keyRotations)).toHaveLength(1)
    error.mockRestore()
  })
})

describe('forking', () => {
  it('copies a wallet under new ids and a new key, with references pointing at the copies', async () => {
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        currency: 'EUR',
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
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
    const inCash = (overrides: Partial<schema.Record>) =>
      record({ accountId: cash.id, categoryId: food.id, ...overrides })
    const spent = inCash({ debtId: crypto.randomUUID() })
    const transfer = inCash({ transferId: spent.id })
    await store.applyRemote(syncTables.accounts, [cash])
    await store.applyRemote(syncTables.categories, [food])
    await store.applyRemote(syncTables.records, [
      spent,
      transfer,
      inCash({ deleted: true }),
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
    // the deleted record isn't copied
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

  it('copies a wallet under the currency of the wallet it was copied from', async () => {
    await createLocalStore(db).applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        currency: 'EUR',
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])

    const forkId = await forkWallet(WALLET, 'Copy')

    const [copy] = await db
      .select()
      .from(schema.wallets)
      .where(eq(schema.wallets.id, forkId))
    expect(copy).toMatchObject({ name: 'Copy', currency: 'EUR' })
  })
})

describe('creating a wallet', () => {
  it('records the grant claiming a new wallet as its key source in the same write', async () => {
    const walletId = await createWallet({ name: 'Travel', currency: 'CHF' })

    const [grant] = await db
      .select()
      .from(schema.walletGrants)
      .where(eq(schema.walletGrants.walletId, walletId))
    const [source] = await db
      .select()
      .from(schema.keySources)
      .where(eq(schema.keySources.walletId, walletId))
    expect(source).toMatchObject({ grantId: grant!.id, grantedBy: USER })
  })
})

describe('a wallet created while logged out', () => {
  it('is stored without a grant and claimed by the next session', async () => {
    await db.insert(schema.walletGrants).values(grant())
    await db
      .insert(schema.wallets)
      .values({ id: WALLET, name: 'Home', currency: 'CHF', created: JANUARY })
    await endSession()

    const offline = await createWallet({ name: 'Offline', currency: 'CHF' })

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

  it('is hard deleted, since nobody else knows about it', async () => {
    await endSession()
    const offline = await createWallet({ name: 'Offline', currency: 'CHF' })

    await deleteWallet(offline)

    expect(await db.select().from(schema.wallets)).toEqual([])
  })
})
