import { type PGliteWithLive } from '@electric-sql/pglite/live'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { and, eq, not } from 'drizzle-orm'
import { ref, watch, watchEffect } from 'vue'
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
import { CURRENT_ACCOUNT_SUITE, deriveAccountKeys } from '../lib/crypto/account'
import {
  grantMessage,
  grantSuite,
  unwrapDomainKey,
  wrapDomainKey,
  type SignedGrant,
} from '../lib/crypto/grant'
import { AES256GCMSIV, CURRENT_AEAD_SUITE, PRG } from '../lib/crypto/primitives'
import { claimWallet, endSession, startSession } from '../lib/session'
import {
  forgetDomainKey,
  getDomainKey,
  setDomainKey,
  unverifiedIssuer,
} from '../lib/keyring'
import {
  ACCOUNT_SUSPENDED,
  DEFLATE_FROM,
  FINAL_REFUSALS,
  MAX_CLOCK_SKEW,
  SALT_LENGTH,
} from '../lib/shared'
import {
  claimLocalData,
  createDemoWallet,
  createWallet,
  deleteWallet,
  deleteWalletIfEmpty,
  forkWallet,
  detachFromAccount,
} from '../lib/wallet'
import { fromBase64 } from '../utils'
import * as codec from './codec'
import { decode, encode } from './codec'
import type { WireStream } from './connection'
import { SyncEngine, type SyncEngineDeps } from './engine'
import {
  syncTables,
  tablesOf,
  WALLET_TABLES,
  type ClientSyncTable,
  type DomainType,
  type Row,
  type SyncTableName,
} from './registry'
import { KeyRotation, PaymentRequiredError } from './rotation'
import { createWalletRules, type WalletRules } from './walletRules'
import { createLocalStore, flaggedWallets, type LocalDb } from './store'
import { DateTime, Duration } from 'luxon'

// app/lib/wallet.ts writes to the app's database, so we point it at the in-memory one
vi.mock('~/db/database', () => ({
  get db() {
    return db
  },
}))

// scrypt at its real cost takes about 300 ms per call, and these tests call it many times
// crypto.test.ts covers the real parameters
vi.mock('@noble/hashes/scrypt.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@noble/hashes/scrypt.js')>()
  return {
    ...actual,
    scrypt: (...[password, salt, options]: Parameters<typeof actual.scrypt>) =>
      actual.scrypt(password, salt, { ...options, N: 2 ** 10 }),
  }
})

// runs the real engine against an in-memory PGlite with the app's migrations and triggers
// only the server is faked

/**
 * One stream as the server sees it. Records what the client sent and replies to it
 */
class FakeStream implements WireStream {
  // inflated
  readonly sent: sync.SyncInMessage[] = []
  // as the client sent them
  readonly raw: sync.SyncInMessage[] = []
  closed = false
  private queue: { msg: sync.SyncOutMessage; applied: () => void }[] = []
  // settles the message the engine is handling. The engine asks for the next message when done
  private applying?: () => void
  private waiting?: () => void

  /**
   * Settles once the engine stored this stream's initial sync, or closed the stream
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
   * Send the initial sync of every table not withheld, in registry order. `live` settles only if no table was withheld
   *
   * @param rows The rows of each table
   */
  sendInitial(rows: (table: ClientSyncTable) => Row[]) {
    // like the real server, the grants come before the wallets
    const all = tablesOf(this.handshake.domainType as DomainType)
    const tables = all
      .filter((table) => !this.server.withheld.has(`${table.name}:${this.key}`))
      .sort(
        (a, b) =>
          Number(a === syncTables.wallets) - Number(b === syncTables.wallets),
      )
    const replies = tables.map((table) =>
      this.reply({
        table: table.name,
        rows: rows(table),
        initial: true,
        cursor: this.server.cursorOf(table, this.key).toISOString(),
      }),
    )
    if (tables.length === all.length) {
      void Promise.all(replies).then(this.ready)
    }
  }

  get key() {
    return this.handshake.domainId
  }

  async send(msg: sync.SyncInMessage) {
    this.raw.push(msg)
    const inflated: sync.SyncInMessage = msg.deflated
      ? JSON.parse(
          inflateRawSync(Buffer.from(msg.deflated, 'base64')).toString(),
        )
      : msg
    this.sent.push(inflated)
    this.server.received(this, inflated)
  }

  /**
   * Send `msg`
   *
   * @returns A promise settling once the engine stored `msg`. Also settles when the stream ends
   */
  reply(msg: Partial<sync.SyncOutMessage>): Promise<void> {
    if (this.closed) {
      return Promise.resolve()
    }
    const full = { rows: [], ...msg }
    const json = JSON.stringify(full)
    // like the real server
    const sent =
      this.handshake.deflate && json.length >= DEFLATE_FROM
        ? { rows: [], deflated: deflateRawSync(json).toString('base64') }
        : full
    return new Promise<void>((resolve) => {
      this.queue.push({ msg: sent, applied: resolve })
      this.wake()
    })
  }

  // the real server sends an error, then ends the stream
  fail(code: sync.SyncError['code']) {
    void this.reply({ error: this.server.error(code, this.key) })
    this.end()
  }

  /**
   * Called by the engine once it handled everything the stream sent, refusals included
   */
  close() {
    // a refused stream has no initial sync, so `live` settles here instead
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
 * Fake server. By default it answers every handshake with its initial sync and acknowledges every batch
 *
 * Logs every event in order
 */
class FakeServer {
  /**
   * Incremented on every change, so `until` can watch the fake's plain arrays
   */
  readonly changes = ref(0)
  readonly streams: FakeStream[] = []
  readonly log: string[] = []
  readonly stored: Row[] = []
  // initial sync per `table:domainId`, in the server's form
  initial = new Map<string, Row[]>()
  // domains whose handshake is refused
  refused = new Set<string>()
  // domains whose handshake fails with this code, like `unavailable` for a wallet another session is rotating
  failures = new Map<string, sync.SyncError['code']>()
  // domains, or tables as `table:domainId`, whose initial sync waits for `release`
  withheld = new Set<string>()
  // domains whose socket closes before opening, with no reason given. Like a WebSocket refused at the upgrade
  unreachable = new Set<string>()
  // the answer to the engine's session probe
  sessionValid = true
  // in ms
  ackDelay = 0
  // the acknowledgements wait for it, so a test can act while a batch is with the server
  ackGate?: Promise<void>
  acknowledge = true
  // domains whose batches are never acknowledged
  unacknowledged = new Set<string>()
  // the cursor of the last page of each initial sync, and of the message after each acknowledgement. Defaults to the time it is sent
  watermark?: Date
  // the cursor of the initial sync of a `table:domainId`, in place of `watermark`
  cursors = new Map<string, Date>()
  // domains whose batches end the stream with this code, like `unavailable` for a wallet whose rotation started while its stream was open
  batchFailures = new Map<string, sync.SyncError['code']>()
  // wallets whose rotation lock this session doesn't hold. Like the real server, we refuse a row marked `rotating` for one of these wallets
  releasedLocks = new Set<string>()
  // the lease of the rotation lock another session holds, per wallet. Like the real server, an `unavailable` refusal carries it
  leases = new Map<string, string>()
  // the owner of each domain. Like the real server, a `resource_exhausted` refusal names it
  owners = new Map<string, string>()
  // true while the account may not download. A `failed_precondition` refusal then carries the `ACCOUNT_SUSPENDED` detail, like the real server's
  suspended = false
  // the code the server refuses a row with, if any. The acknowledgement lists the refused rows
  refuse?: (row: Row) => sync.SyncError['code'] | undefined
  wallets: Row[] = []
  // wallets `findWallets` never returns. Like the `visible` condition for a caller whose grant is deleted
  invisibleWallets = new Set<string>()
  // the ids of each `findWallets` call, in order
  readonly walletLookups: string[][] = []
  // `findWallets` answers once it settles, so a test can act while a lookup is with the server
  lookupGate?: Promise<void>

  open = async (handshake: sync.SyncHandshake) => {
    const key = handshake.domainId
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
        // like the real server, a first sync leaves deleted rows out unless asked for them
        const cursors = JSON.parse(handshake.cursors ?? '{}')
        stream.sendInitial((table) =>
          this.initialRows(table, stream.key).filter(
            (row) =>
              table.name in cursors ||
              handshake.withDeleted?.includes(table.name) ||
              !row.deleted,
          ),
        )
      }
    })
    return stream
  }

  received(stream: FakeStream, msg: sync.SyncInMessage) {
    this.log.push(`send ${stream.key}`)
    this.changed()
    const failure = this.batchFailures.get(stream.key)
    if (failure) {
      setTimeout(() => stream.fail(failure))
      return
    }
    const refused = msg.segments.flatMap(({ table, rows }) =>
      rows.flatMap((row) => {
        const walletId =
          stream.handshake.domainType === 'wallet'
            ? stream.key
            : ((row.walletId ?? row.id) as string)
        const code =
          row.rotating === true && this.releasedLocks.has(walletId)
            ? 'unavailable'
            : this.refuse?.(row)
        return code
          ? [{ table, id: row.id as string, error: this.error(code, walletId) }]
          : []
      }),
    )
    if (refused.length > 0) {
      this.log.push(`refuse ${stream.key}`)
    }
    if (!this.acknowledge || this.unacknowledged.has(stream.key)) {
      return
    }
    const accepted = msg.segments.flatMap(({ table, rows }) =>
      rows.filter(
        (row) => !refused.some((r) => r.table === table && r.id === row.id),
      ),
    )
    setTimeout(async () => {
      await this.ackGate
      this.stored.push(...accepted)
      this.log.push(`ack ${stream.key}`)
      this.changed()
      // like the real server, we send our version of each row refused for good with the acknowledgement
      const kept: sync.Segment[] = []
      for (const r of refused) {
        const version = FINAL_REFUSALS.includes(r.error.code)
          ? this.version(`${r.table}:${stream.key}`, r.id)
          : undefined
        if (!version) {
          continue
        }
        const segment = kept.find((k) => k.table === r.table)
        if (segment) {
          segment.rows.push(version)
        } else {
          kept.push({ table: r.table, rows: [version] })
        }
      }
      void stream.reply({
        ack: msg.batch,
        ...(refused.length > 0 ? { refused } : {}),
        ...(kept.length > 0 ? { kept } : {}),
      })
      // like the real server, we then send the watermark, which moves the cursors past the stored rows
      void stream.reply({
        cursor: (this.watermark ?? new Date()).toISOString(),
      })
    }, this.ackDelay)
  }

  /**
   * Create the error the server refuses with. An `unavailable` one carries the lease of the lock on `walletId`, if any
   */
  error(code: sync.SyncError['code'], walletId: string): sync.SyncError {
    const detail =
      code === 'unavailable'
        ? this.leases.get(walletId)
        : code === 'resource_exhausted'
          ? this.owners.get(walletId)
          : code === 'failed_precondition' && this.suspended
            ? ACCOUNT_SUSPENDED
            : undefined
    return { code, message: code, ...(detail ? { detail } : {}) }
  }

  /**
   * Get the newest version of row `id` the server holds for `table:domainId`, as a stream delivers it
   */
  private version(key: string, id: string): Row | undefined {
    const stored = this.stored.findLast((row) => row.id === id)
    if (stored) {
      return { ...stored, syncedAt: new Date().toISOString() }
    }
    return this.initial.get(key)?.find((row) => row.id === id)
  }

  /**
   * Send the withheld initial sync of every open stream of `key`, a domain or a table as `table:domainId`
   */
  release(key: string) {
    this.withheld.delete(key)
    const [table, domainId] = key.includes(':') ? key.split(':') : [null, key]
    for (const stream of this.opened(domainId!)) {
      if (table) {
        void stream.reply({
          table,
          rows: this.initialRows(syncTables[table as SyncTableName], domainId!),
          initial: true,
          cursor: this.cursorOf(
            syncTables[table as SyncTableName],
            domainId!,
          ).toISOString(),
        })
      } else {
        stream.sendInitial((t) => this.initialRows(t, domainId!))
      }
    }
  }

  cursorOf(table: ClientSyncTable, domainId: string): Date {
    return (
      this.cursors.get(`${table.name}:${domainId}`) ??
      this.watermark ??
      new Date()
    )
  }

  private initialRows(table: ClientSyncTable, domainId: string): Row[] {
    return this.initial.get(`${table.name}:${domainId}`) ?? []
  }

  changed() {
    this.changes.value++
  }

  /**
   * Wait until `predicate` holds over what the server has seen or sent
   */
  until(predicate: () => boolean): Promise<void> {
    return until(() => {
      // read first, so the effect runs again on every change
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

const USER = '11111111-1111-4111-8111-111111111111'
const WALLET = '22222222-2222-4222-8222-222222222222'
// `idKey` of every wallet row
const ID_KEY = new Uint8Array(32)
const KEYS = deriveAccountKeys(
  new Uint8Array(32),
  'test',
  new Uint8Array(SALT_LENGTH),
)
const PEER = '33333333-3333-4333-8333-333333333333'
const PEER_KEYS = deriveAccountKeys(
  new Uint8Array(32).fill(1),
  'peer',
  new Uint8Array(SALT_LENGTH),
)
// PEER's keys after changing their password
const PEER_NEW_KEYS = deriveAccountKeys(
  new Uint8Array(32).fill(2),
  'peer',
  new Uint8Array(SALT_LENGTH),
)
const SHARED_WALLET = '44444444-4444-4444-8444-444444444444'
const JANUARY = new Date('2026-01-01T00:00:00.000Z')
const FEBRUARY = new Date('2026-02-01T00:00:00.000Z')
const MARCH = new Date('2026-03-01T00:00:00.000Z')
const APRIL = new Date('2026-04-01T00:00:00.000Z')
// the lease of a rotation lock held by another session, and of one held by this session
const OTHER_LEASE = '55555555-5555-4555-8555-555555555555'
const LEASE = '66666666-6666-4666-8666-666666666666'

/**
 * Wait until `predicate` holds, re-running it whenever the reactive state it reads changes
 *
 * The local database is not reactive. Wait for the promise of `reply` or `engine.idle()` instead, then assert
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
 * Wait until a stream of `key` delivered its initial sync and the engine is idle
 *
 * If the engine replaced the stream meanwhile, we wait for the new one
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
 * Convert a local row to the form a stream delivers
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

/**
 * Create WALLET's row as the server sends it, with the server-only `rotationLease` column
 */
async function walletWire(rotationLease: string | null) {
  return {
    ...(await wire(syncTables.wallets, {
      id: WALLET,
      name: 'Home',
      currency: 'CHF',
      idKey: ID_KEY,
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    })),
    rotationLease,
  }
}

/**
 * Have another session rotate WALLET under OTHER_LEASE, as the server reports it on the stream and over REST
 */
async function lockedElsewhere() {
  server.leases.set(WALLET, OTHER_LEASE)
  server.initial.set(`wallets:${USER}`, [await walletWire(OTHER_LEASE)])
  server.wallets = [await walletWire(OTHER_LEASE)]
}

function account(overrides: Partial<schema.Account> = {}): schema.Account {
  return {
    id: crypto.randomUUID(),
    walletId: WALLET,
    name: 'Cash',
    color: 'green',
    currency: 'CHF',
    rate: '1',
    decimals: 2,
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
    ...overrides,
  }
}

/**
 * Create a record. Its account and category are random ids unless given
 */
function record(overrides: Partial<schema.Record> = {}): schema.Record {
  return {
    id: crypto.randomUUID(),
    accountId: crypto.randomUUID(),
    categoryId: crypto.randomUUID(),
    debtId: null,
    transferId: null,
    shareOf: null,
    plannedId: null,
    peerId: null,
    peerWalletId: null,
    value: '12.500000000000000000',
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
 * Create USER's grant claiming WALLET, as a local row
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
 * Simulate logging in again on another device or after a reload, so no domain key is held
 */
function loginAgain() {
  void startSession({ token: 'token', userId: USER }, 'test', KEYS)
}

// USER's entry for PEER, as a local row
function knownPeer(
  overrides: Partial<schema.KnownUser> = {},
): schema.KnownUser {
  return {
    id: crypto.randomUUID(),
    ownerId: USER,
    userId: PEER,
    signingPublicKey: PEER_KEYS.sign.publicKey,
    // only the signing suite is used
    accountSuite: CURRENT_ACCOUNT_SUITE.cipherSuite,
    nickname: 'Bob',
    verifiedAt: JANUARY,
    version: 1,
    opTime: JANUARY,
    deleted: false,
    ...overrides,
  }
}

// USER's grant to themselves on WALLET after a rotation to `DOM_KEY_W`, as a local row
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

// a grant from PEER to USER on `walletId`, as a local row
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

let database: TestDatabase
let pg: PGliteWithLive
let db: LocalDb
let server: FakeServer
let engine: SyncEngine
// the wallet rules of the last engine `engineDeps` built
let rules: WalletRules
let claim: SignedGrant
// while true, every read of the local database fails, like while the PGlite worker reconnects
let databaseDown: boolean

// creating a PGlite takes about 1.5 s, so all tests share one and empty it afterwards
beforeAll(async () => {
  database = await createTestDatabase()
  pg = database.pg
  db = database.db
})

afterAll(async () => {
  await database.close()
})

beforeEach(async () => {
  // catches a write from the previous test's engine landing after stop()
  expect(await database.empty()).toBe(true)

  server = new FakeServer()
  databaseDown = false
  engine = new SyncEngine(engineDeps())
  // codec.ts needs a key to seal and open rows, so we simulate login and creating the wallet
  loginAgain()
  claim = claimWallet(WALLET)
})

/**
 * Dependencies of an engine backed by the test database and the fake server
 */
function engineDeps(): SyncEngineDeps {
  const localDb = () => {
    if (databaseDown) {
      throw new Error('The local database is unreachable')
    }
    return db
  }
  const findWallets = async (ids: string[]) => {
    server.walletLookups.push(ids)
    server.changed()
    // read before waiting, like a server answering with what it held when asked
    const wallets = [...server.wallets]
    await server.lookupGate
    return wallets.filter(
      (w) =>
        ids.includes(w.id as string) &&
        !server.invisibleWallets.has(w.id as string),
    )
  }
  rules = createWalletRules({ db: localDb, pg: () => pg, findWallets })
  return {
    db: localDb,
    pg: () => pg,
    open: server.open,
    codec,
    hooks: rules,
    findWallets,
    probeSession: async () => {
      server.log.push('probe')
      server.changed()
      return server.sessionValid
    },
    keepEveryWallet: () => false,
    retryDelay: 10,
  }
}

afterEach(async () => {
  await engine.stop()
  endSession()
  await database.truncate()
})

const outbox = () => db.select().from(schema.syncOutbox)

/**
 * Get the stored cursor of `stream`. Undefined if there is none
 */
const storedCursor = async (stream: string) =>
  (await createLocalStore(db).getCursors([stream])).get(stream)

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
    const future = DateTime.utc().plus({ hours: 1 }).toJSDate()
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
      idKey: ID_KEY,
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    }
    await store.applyRemote(syncTables.wallets, [row])
    await db
      .update(schema.wallets)
      .set({ name: 'Mine' })
      .where(eq(schema.wallets.id, WALLET))
    // the same row again, like fetching the wallet from the server
    // changing the rotation flag doesn't change `op_time`, so a flag change arrives like this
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
      caughtUp: true,
    })
    await store.applyRemote(syncTables.records, [spent], {
      stream: `accounts:${SHARED_WALLET}`,
      syncedAt: JANUARY,
      caughtUp: true,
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
    expect(await storedCursor(`accounts:${WALLET}`)).toBeUndefined()
    expect(await storedCursor(`accounts:${SHARED_WALLET}`)).toEqual(JANUARY)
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

  it('seals none of the values of a deleted row, so the server never holds what the user deleted', async () => {
    const short = await encode(
      syncTables.accounts,
      account({ name: 'A', deleted: true }),
      WALLET,
    )
    const long = await encode(
      syncTables.accounts,
      account({ name: 'A much longer account name', deleted: true }),
      WALLET,
    )

    expect(fromBase64(long.payload as string).length).toBe(
      fromBase64(short.payload as string).length,
    )
    expect(await decode(syncTables.accounts, long, WALLET)).toMatchObject({
      id: long.id,
      walletId: WALLET,
      deleted: true,
      name: '',
    })
  })

  it.each(
    Object.values(syncTables)
      .filter((table) => table.plaintext && table.name !== 'known_users')
      .map((table) => [table.name, table] as const),
  )('decodes a deleted row of %s', async (_, table) => {
    const row: Record<string, unknown> = {
      id: table.name === 'wallets' ? WALLET : crypto.randomUUID(),
      opTime: JANUARY,
      deleted: true,
    }
    for (const key of table.plaintext!) {
      row[key] = key === 'walletId' ? WALLET : crypto.randomUUID()
    }

    const opened = await decode(table, await encode(table, row, WALLET), WALLET)

    expect(opened).toMatchObject(row)
  })

  it('keeps the values of a deleted known-users entry, which tell a deleted peer from a replayed older entry', async () => {
    const peer = knownPeer({ version: 3, deleted: true })

    expect(
      await decode(
        syncTables.known_users,
        await encode(syncTables.known_users, peer),
      ),
    ).toEqual(peer)
  })

  it('decodes a deleted grant whose key material the server dropped', async () => {
    const sent = await encode(
      syncTables.wallet_grants_held,
      grant({ deleted: true }),
    )

    expect(
      await decode(syncTables.wallet_grants_held, {
        ...sent,
        cipher: '',
        encDomainKey: '',
        signature: '',
      }),
    ).toMatchObject({ deleted: true, cipher: new Uint8Array() })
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
  it("opens the user's stream before its live queries subscribe", async () => {
    const query = pg.live.query.bind(pg.live)
    let release!: () => void
    const released = new Promise<void>((resolve) => (release = resolve))
    const spy = vi.spyOn(pg.live, 'query').mockImplementation((async (
      ...args: Parameters<typeof query>
    ) => {
      await released
      return query(...args)
    }) as typeof query)
    try {
      const starting = engine.start(USER)
      await server.until(() => server.opened(USER).length === 1)
      release()
      await starting
    } finally {
      spy.mockRestore()
    }
  })

  it('leaves no live query subscribed when one of them fails to start', async () => {
    const query = pg.live.query.bind(pg.live)
    // the queries that subscribed, and whether each was unsubscribed since
    const subscribed = new Map<string, boolean>()
    const spy = vi.spyOn(pg.live, 'query').mockImplementation((async (
      sql: string,
      params,
      callback,
    ) => {
      if (sql.includes('sync_outbox')) {
        throw new Error('The live query failed')
      }
      const live = await query(sql, params, callback)
      subscribed.set(sql, false)
      return {
        ...live,
        unsubscribe: async () => {
          subscribed.set(sql, true)
          await live.unsubscribe()
        },
      }
    }) as typeof pg.live.query)
    try {
      await expect(engine.start(USER)).rejects.toThrow(/live query failed/)
    } finally {
      spy.mockRestore()
    }

    expect(subscribed.size).toBeGreaterThan(0)
    expect([...subscribed.values()].every(Boolean)).toBe(true)
  })

  it('stores a record whose account was never delivered', async () => {
    server.initial.set(`records:${WALLET}`, [
      await wire(syncTables.records, record()),
    ])

    await engine.start(USER)
    engine.setDemand('test', [WALLET])

    await synced(WALLET)
    expect(await db.select().from(schema.records)).toHaveLength(1)
    expect(await outbox()).toEqual([])
  })

  it('resumes each table of a stream from the cursor the server gave it, which may be older than its newest row', async () => {
    server.watermark = JANUARY
    server.cursors.set(`records:${WALLET}`, FEBRUARY)
    server.cursors.set(`accounts:${WALLET}`, MARCH)
    server.initial.set(`records:${WALLET}`, [
      await wire(syncTables.records, record(), APRIL),
    ])
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, account(), APRIL),
    ])

    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)

    await engine.stop()
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await server.until(() => server.opened(WALLET).length === 2)

    const [first, second] = server.opened(WALLET)
    expect(first!.handshake.cursors).toBeUndefined()
    expect(JSON.parse(second!.handshake.cursors!)).toEqual(
      Object.fromEntries(
        WALLET_TABLES.map((name) => [
          name,
          (name === 'accounts'
            ? MARCH
            : name === 'records'
              ? FEBRUARY
              : JANUARY
          ).toISOString(),
        ]),
      ),
    )
  })

  it('moves the cursor of every table of a stream to the cursor of a message naming no table', async () => {
    server.watermark = JANUARY
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    const stream = await synced(WALLET)

    await stream.reply({ cursor: FEBRUARY.toISOString() })

    for (const name of WALLET_TABLES) {
      expect(await storedCursor(`${name}:${WALLET}`)).toEqual(FEBRUARY)
    }
  })

  it('leaves the cursors where they are when live rows arrive without one', async () => {
    server.watermark = JANUARY
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    const stream = await synced(WALLET)

    await stream.reply({
      table: 'accounts',
      rows: [await wire(syncTables.accounts, account(), FEBRUARY)],
    })

    expect(await db.select().from(schema.accounts)).toHaveLength(1)
    expect(await storedCursor(`accounts:${WALLET}`)).toEqual(JANUARY)
  })

  it('asks the server for deflated messages, and stores a deflated page', async () => {
    server.initial.set(
      `accounts:${WALLET}`,
      await Promise.all(
        Array.from({ length: 20 }, () => wire(syncTables.accounts, account())),
      ),
    )
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    const stream = await synced(WALLET)

    expect(stream.handshake.deflate).toBe(true)
    expect(await db.select().from(schema.accounts)).toHaveLength(20)
  })

  it('deflates a large batch, and sends a small one as it is', async () => {
    await engine.start(USER)
    await db.insert(schema.accounts).values(account())
    await server.until(() => server.stored.length === 1)
    await engine.idle()
    await db
      .insert(schema.accounts)
      .values(Array.from({ length: 20 }, () => account()))
    await server.until(() => server.stored.length === 21)
    await engine.idle()

    const sent = server.opened(WALLET).flatMap((s) => s.raw)
    expect(sent.map((msg) => msg.deflated !== undefined)).toEqual([false, true])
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
    expect(server.current(WALLET)).toBeUndefined()
  })

  // PGlite runs no autovacuum, so the space of uploaded changes would otherwise stay in the file loaded at every boot
  it('gives the space of the outbox back once every change is uploaded', async () => {
    await engine.start(USER)
    await db.insert(schema.accounts).values(
      Array.from({ length: 300 }, (_, i) => ({
        walletId: WALLET,
        name: `Account ${i}`,
        color: 'blue',
        currency: 'CHF',
        created: new Date(),
      })),
    )

    await server.until(() => server.stored.length === 300)
    await until(() => engine.status.pending === 0)
    await engine.idle()
    const { rows } = await pg.query<{ size: number }>(
      `SELECT pg_relation_size('sync_outbox')::int AS size`,
    )
    expect(rows).toEqual([{ size: 0 }])
  })

  it('never uploads a received row', async () => {
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, account()),
    ])

    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)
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
    engine.setDemand('test', [WALLET])
    await synced(WALLET)

    await db
      .update(schema.accounts)
      .set({ name: 'Local' })
      .where(eq(schema.accounts.id, row.id))
    await server.until(() => server.log.includes(`send ${WALLET}`))

    // settles after the row is stored and the trigger cleared the outbox
    await server.current(WALLET)!.reply({
      table: 'accounts',
      rows: [
        await wire(syncTables.accounts, {
          ...row,
          name: 'Remote',
          opTime: DateTime.utc().plus({ minutes: 1 }).toJSDate(),
        }),
      ],
    })
    expect(await outbox()).toEqual([])
    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Remote')
  })

  it('keeps a newer local edit queued when an older version of the row arrives', async () => {
    const row = account()
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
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
      () => server.log.filter((e) => e === `send ${WALLET}`).length === 2,
    )
    await server.current(WALLET)!.reply({
      table: 'accounts',
      rows: [{ ...uploaded!, syncedAt: new Date().toISOString() }],
    })

    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Newer')
    expect(await outbox()).toHaveLength(1)
  })

  it('seals the next batch while the server holds the previous one, and seals it again if the key changed meanwhile', async () => {
    let encoded = 0
    let prepared!: () => void
    const preparing = new Promise<void>((resolve) => (prepared = resolve))
    engine = new SyncEngine({
      ...engineDeps(),
      codec: {
        ...codec,
        encode: async (table, row, walletId, sealWith) => {
          const wire = await codec.encode(table, row, walletId, sealWith)
          if (table === syncTables.accounts && ++encoded === 201) {
            prepared()
          }
          return wire
        },
      },
    })
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)
    let release!: () => void
    server.ackGate = new Promise((resolve) => (release = resolve))

    const rows = Array.from({ length: 201 }, () =>
      account({ opTime: undefined }),
    )
    await db.insert(schema.accounts).values(rows)
    await preparing
    const key = PRG(32)
    setDomainKey(WALLET, key)
    release()
    await server.until(
      () =>
        server.stored.filter((stored) => rows.some((r) => r.id === stored.id))
          .length === 201,
    )
    await engine.idle()

    const last = server.current(WALLET)!.sent.at(-1)!.segments[0]!.rows
    expect(last).toHaveLength(1)
    await decode(syncTables.accounts, last[0]!, WALLET)
  })

  it('uploads to one wallet while the upload of another waits for its acknowledgement', async () => {
    claimWallet(SHARED_WALLET)
    server.unacknowledged.add(WALLET)
    await engine.start(USER)
    await db.insert(schema.accounts).values(account())
    await server.until(() => server.log.includes(`send ${WALLET}`))

    await db
      .insert(schema.accounts)
      .values(account({ walletId: SHARED_WALLET }))

    await server.until(() => server.log.includes(`ack ${SHARED_WALLET}`))
  })

  it('uploads a parent and its child written together in one batch, parent first', async () => {
    await engine.start(USER)
    const parent = account()
    const child = record({ accountId: parent.id })
    await db.transaction(async (tx) => {
      await tx.insert(schema.records).values(child)
      await tx.insert(schema.accounts).values(parent)
    })

    await server.until(() => server.stored.length === 2)
    await engine.idle()

    const sent = server.opened(WALLET).flatMap((s) => s.sent)
    expect(sent).toHaveLength(1)
    expect(
      sent[0]!.segments.map(({ table, rows }) => [table, rows.length]),
    ).toEqual([
      ['accounts', 1],
      ['records', 1],
    ])
  })

  it("forgets the key of a deleted wallet it owns once the server stores the wallet's deleted grant", async () => {
    const own = grant()
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    await store.applyRemote(syncTables.wallet_grants_held, [own])
    loginAgain()
    await engine.start(USER)
    await synced(USER)
    expect(getDomainKey(WALLET)).toBeDefined()

    await deleteWallet(WALLET, own)
    await until(() => engine.status.pending === 0)
    await engine.idle()

    expect(getDomainKey(WALLET)).toBeUndefined()
  })

  it('uploads the deletion of a wallet it owns that was still waiting to upload when the app reloaded', async () => {
    const own = grant()
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    await store.applyRemote(syncTables.wallet_grants_held, [own])
    await engine.start(USER)
    await synced(USER)
    await engine.stop()

    await deleteWallet(WALLET, own)
    loginAgain()
    await engine.start(USER)
    await synced(USER)

    expect(await outbox()).toEqual([])
    const sent = server
      .opened(USER)
      .flatMap((s) => s.sent)
      .flatMap((batch) => batch.segments)
    expect(sent.map(({ table, rows }) => [table, rows.length])).toEqual([
      ['wallets', 1],
      ['wallet_grants_held', 1],
    ])
  })

  it('uploads leaving a shared wallet once the app reloads, when the device left it offline', async () => {
    const held = peerGrant(SHARED_WALLET, PRG(32))
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.known_users, [knownPeer()])
    await store.applyRemote(syncTables.wallet_grants_held, [held])
    await store.applyRemote(syncTables.wallets, [
      {
        id: SHARED_WALLET,
        name: 'From Bob',
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    loginAgain()
    await engine.start(USER)
    await synced(USER)
    await engine.stop()

    await deleteWallet(SHARED_WALLET, held)
    loginAgain()
    await engine.start(USER)
    await synced(USER)

    expect(await outbox()).toEqual([])
    expect(server.stored).toContainEqual(
      expect.objectContaining({ id: held.id, deleted: true }),
    )
  })

  it('keeps offline edits to a shared wallet whose owner deleted it, and reports the wallet as revoked', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const held = peerGrant(SHARED_WALLET, PRG(32))
    const theirs = account({ walletId: SHARED_WALLET, name: 'Theirs' })
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.known_users, [knownPeer()])
    await store.applyRemote(syncTables.wallet_grants_held, [held])
    await store.applyRemote(syncTables.wallets, [
      {
        id: SHARED_WALLET,
        name: 'From Bob',
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    await store.applyRemote(syncTables.accounts, [theirs])
    await db
      .update(schema.accounts)
      .set({ name: 'Mine' })
      .where(eq(schema.accounts.id, theirs.id))
    // the owner deleted the wallet while this device was offline
    server.failures.set(SHARED_WALLET, 'not_found')
    server.initial.set(`wallet_grants_held:${USER}`, [
      await wire(
        syncTables.wallet_grants_held,
        { ...held, deleted: true, opTime: FEBRUARY },
        new Date(),
        USER,
      ),
    ])
    loginAgain()

    await engine.start(USER)
    engine.setDemand('test', [SHARED_WALLET])
    await synced(USER)
    await server.until(() => server.opened(SHARED_WALLET).length > 0)
    await engine.idle()

    const [kept] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.id, theirs.id))
    expect(kept?.name).toBe('Mine')
    expect(rules.revoked.value).toEqual([SHARED_WALLET])
    error.mockRestore()
  })

  it('uploads a new wallet before its grant, and its grant before its contents', async () => {
    server.ackDelay = 20
    await engine.start(USER)

    await db.transaction(async (tx) => {
      await tx.insert(schema.wallets).values({
        id: WALLET,
        name: 'Home',
        currency: 'CHF',
        idKey: ID_KEY,
        created: new Date(),
      })
      await tx
        .insert(schema.walletGrants)
        .values({ ...grant(), opTime: undefined })
      await tx
        .insert(schema.categories)
        .values({ walletId: WALLET, name: 'Food', color: 'red', icon: 'food' })
    })

    await server.until(() => server.log.includes(`ack ${WALLET}`))
    await engine.idle()
    expect(await outbox()).toEqual([])
    const at = (event: string) => {
      const index = server.log.indexOf(event)
      expect(index, event).toBeGreaterThanOrEqual(0)
      return index
    }
    // the wallet's own stream is refused until the server holds the grant
    expect(at(`ack ${USER}`)).toBeLessThan(at(`open ${WALLET}`))
    // the grant is uploaded once, after the wallet, on the stream that can claim the wallet
    const [batch, ...others] = server.opened(USER).flatMap((s) => s.sent)
    expect(others).toEqual([])
    expect(
      batch!.segments.map(({ table, rows }) => [table, rows.length]),
    ).toEqual([
      ['wallets', 1],
      ['wallet_grants_held', 1],
    ])
  })

  it('does not reopen a stream the server refused until a grant arrives', async () => {
    server.refused.add(WALLET)
    await engine.start(USER)
    engine.setDemand('test', [WALLET])

    // the engine handled the refusal and is idle, so nothing reopens the stream
    await server.until(() => server.opened(WALLET).length === 1)
    await server.opened(WALLET)[0]!.live
    await engine.idle()
    expect(server.opened(WALLET)).toHaveLength(1)

    server.refused.clear()
    await synced(USER)
    await server.current(USER)!.reply({
      table: 'wallet_grants_held',
      rows: [await wire(syncTables.wallet_grants_held, grant())],
    })
    await engine.idle()

    expect(server.opened(WALLET)).toHaveLength(2)
  })

  it('keeps the streams the old and new demands share, and closes the others', async () => {
    claimWallet(SHARED_WALLET)
    await engine.start(USER)
    engine.setDemand('test', [WALLET, SHARED_WALLET])
    await server.until(
      () =>
        server.current(WALLET) !== undefined &&
        server.current(SHARED_WALLET) !== undefined,
    )

    engine.setDemand('test', [SHARED_WALLET])
    await server.until(() => server.current(WALLET) === undefined)
    expect(server.opened(SHARED_WALLET)).toHaveLength(1)
  })

  it.each(['permission_denied', 'invalid_argument'] as const)(
    'removes a new row the server refuses as %s, reports it, and keeps the stream open for the rest of its batch',
    async (code) => {
      // hide the expected warning from the test output
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const good = account({ name: 'Good' })
      const bad = account({ name: 'Bad' })
      server.refuse = (row) => (row.id === bad.id ? code : undefined)

      await engine.start(USER)
      await db.insert(schema.accounts).values([good, bad])

      await until(() => engine.status.dropped.length > 0)
      await engine.idle()
      expect(engine.status.dropped).toEqual([{ table: 'accounts', id: bad.id }])
      expect(
        (await db.select().from(schema.accounts)).map((a) => a.id),
      ).toEqual([good.id])
      expect(await outbox()).toEqual([])
      expect(server.stored.map((r) => r.id)).toEqual([good.id])
      expect(server.opened(WALLET)).toHaveLength(1)
      warn.mockRestore()
    },
  )

  it("puts an edit the server refuses for good back to the server's version, such as a read-only user's rename", async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const row = account({ name: 'Cash' })
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, row),
    ])
    server.refuse = () => 'permission_denied'
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)

    await db
      .update(schema.accounts)
      .set({ name: 'Renamed' })
      .where(eq(schema.accounts.id, row.id))
    await until(() => engine.status.dropped.length > 0)
    await engine.idle()

    expect(await db.select().from(schema.accounts)).toEqual([row])
    expect(await outbox()).toEqual([])
    expect(engine.status.dropped).toEqual([{ table: 'accounts', id: row.id }])
    warn.mockRestore()
  })

  it("keeps and uploads an edit made while the server refused the previous version of its row, over the server's version, and reports nothing", async () => {
    const row = account({ name: 'Cash' })
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, row),
    ])
    let refusals = 0
    server.refuse = (wire) =>
      wire.id === row.id && refusals++ === 0 ? 'invalid_argument' : undefined
    let sent!: () => void
    server.ackGate = new Promise((resolve) => (sent = resolve))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)

    await db
      .update(schema.accounts)
      .set({ name: 'Refused' })
      .where(eq(schema.accounts.id, row.id))
    await server.until(() => server.log.includes(`refuse ${WALLET}`))
    await db
      .update(schema.accounts)
      .set({ name: 'Edited' })
      .where(eq(schema.accounts.id, row.id))
    sent()

    await server.until(() => server.stored.length === 1)
    await engine.idle()
    const [stored] = await db.select().from(schema.accounts)
    expect(stored!.name).toBe('Edited')
    expect(
      await decode(syncTables.accounts, server.stored[0]!, WALLET),
    ).toMatchObject({ name: 'Edited' })
    expect(await outbox()).toEqual([])
    expect(engine.status.dropped).toEqual([])
    warn.mockRestore()
  })

  it('forgets the key of a wallet once the server refuses its only held grant for good', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const own = grant()
    server.refuse = (row) =>
      row.id === own.id ? 'permission_denied' : undefined
    await engine.start(USER)
    expect(getDomainKey(WALLET)).toBeDefined()

    await db.insert(schema.walletGrants).values({ ...own, opTime: undefined })
    await until(() => engine.status.dropped.length > 0)
    await engine.idle()

    expect(await db.select().from(schema.walletGrants)).toEqual([])
    expect(getDomainKey(WALLET)).toBeUndefined()
    warn.mockRestore()
  })

  it('does not reopen a stream whose access ended while it was open until a grant arrives', async () => {
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)
    server.batchFailures.set(WALLET, 'permission_denied')

    await db.insert(schema.accounts).values(account())
    await server.until(() => server.opened(WALLET)[0]!.closed)
    await engine.idle()
    expect(server.opened(WALLET)).toHaveLength(1)

    server.batchFailures.clear()
    await synced(USER)
    await server.current(USER)!.reply({
      table: 'wallet_grants_held',
      rows: [await wire(syncTables.wallet_grants_held, grant())],
    })

    await until(() => engine.status.pending === 0)
    expect(server.opened(WALLET)).toHaveLength(2)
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
    server.watermark = FEBRUARY
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, account()),
    ])
    const held = await wire(syncTables.wallet_grants_held, grant())
    loginAgain()

    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)
    expect(await db.select().from(schema.accounts)).toEqual([])
    expect(await storedCursor(`accounts:${WALLET}`)).toEqual(FEBRUARY)

    await server
      .current(USER)!
      .reply({ table: 'wallet_grants_held', rows: [held] })
    // the row is stashed until the grant brings its key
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
    engine.setDemand('test', [WALLET])
    await server.until(() => server.current(WALLET) !== undefined)
    const stream = server.current(WALLET)!

    void stream.reply({ table: 'accounts', rows: [await version(1, unheld)] })
    void stream.reply({ table: 'accounts', rows: [await version(3, unheld)] })
    void stream.reply({ table: 'accounts', rows: [await version(2, unheld)] })
    // decryptable, but older than the stashed version
    await stream.reply({ table: 'accounts', rows: [await version(0)] })
    expect(await db.select().from(schema.accounts)).toHaveLength(1)
    expect((await stash()).map((e) => e.opTime)).toEqual([at(3)])

    await stream.reply({ table: 'accounts', rows: [await version(4)] })
    expect(await stash()).toEqual([])
  })

  it('does not stash a row it cannot decrypt when it stores a newer version', async () => {
    const row = account()
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await server.until(() => server.current(WALLET) !== undefined)
    const stream = server.current(WALLET)!

    await stream.reply({
      table: 'accounts',
      rows: [await wire(syncTables.accounts, { ...row, opTime: FEBRUARY })],
    })
    // an older version, sealed under a key we don't hold. Like a row sealed before a rotation
    await stream.reply({
      table: 'accounts',
      rows: [
        {
          ...(await encode(syncTables.accounts, row, WALLET, PRG(32))),
          syncedAt: new Date().toISOString(),
        },
      ],
    })

    expect(await db.select().from(schema.syncUndecoded)).toEqual([])
    expect(await db.select().from(schema.accounts)).toEqual([
      { ...row, opTime: FEBRUARY },
    ])
  })

  it('stores a row whose key is unwrapped while the row is being opened', async () => {
    // hide the expected errors from the test output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DOM_KEY_W = PRG(32)
    setDomainKey(SHARED_WALLET, DOM_KEY_W)
    const shared = account({ walletId: SHARED_WALLET })
    server.initial.set(`accounts:${SHARED_WALLET}`, [
      await wire(syncTables.accounts, shared, new Date(), SHARED_WALLET),
    ])
    // the grant opens once its issuer is a known user
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      peerGrant(SHARED_WALLET, DOM_KEY_W),
    ])
    loginAgain()
    let failed!: () => void
    const opening = new Promise<void>((resolve) => (failed = resolve))
    let resume!: () => void
    const resumed = new Promise<void>((resolve) => (resume = resolve))
    engine = new SyncEngine({
      ...engineDeps(),
      codec: {
        ...codec,
        // pauses between failing to open the account and storing it unopened
        decodeAll: async (table, rows, domain) => {
          const result = await codec.decodeAll(table, rows, domain)
          if (table === syncTables.accounts) {
            failed()
            await resumed
          }
          return result
        },
      },
    })
    await engine.start(USER)
    await synced(USER)
    engine.setDemand('test', [SHARED_WALLET])
    await opening

    await db.insert(schema.knownUsers).values(knownPeer())
    // the new key looks its wallet up
    await server.until(() => server.walletLookups.length > 0)
    resume()

    await synced(SHARED_WALLET)
    expect(await db.select().from(schema.accounts)).toEqual([shared])
    error.mockRestore()
  })

  it('fetches the wallet of a grant claimed on another device', async () => {
    server.wallets = [
      await wire(syncTables.wallets, {
        id: WALLET,
        name: 'Shared',
        currency: 'CHF',
        idKey: ID_KEY,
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

    await synced(USER)
    const [stored] = await db.select().from(schema.wallets)
    expect(stored!.name).toBe('Shared')
    expect(await outbox()).toEqual([])
  })

  it("opens a peer's grant and fetches its wallet only once the peer's known-users entry arrives", async () => {
    // hide the expected errors from the test output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DOM_KEY_W = PRG(32)
    setDomainKey(SHARED_WALLET, DOM_KEY_W)
    server.wallets = [
      await wire(syncTables.wallets, {
        id: SHARED_WALLET,
        name: 'From Bob',
        currency: 'CHF',
        idKey: ID_KEY,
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
    await synced(USER)
    expect(getDomainKey(SHARED_WALLET)).toBeUndefined()
    expect(await db.select().from(schema.wallets)).toEqual([])

    await server.current(USER)!.reply({
      table: 'known_users',
      rows: [await wire(syncTables.known_users, knownPeer())],
    })
    // the entry lets the grant open, and its key opens the wallet
    await until(() => getDomainKey(SHARED_WALLET) !== undefined)
    await engine.idle()
    expect(await db.select().from(schema.wallets)).toHaveLength(1)
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
    error.mockRestore()
  })

  it("opens a peer's grant as soon as the peer's known-users entry is written locally", async () => {
    // hide the expected errors from the test output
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
    await synced(USER)
    expect(getDomainKey(SHARED_WALLET)).toBeUndefined()

    // accepting a greeting link writes this entry
    await db.insert(schema.knownUsers).values(knownPeer())

    await until(() => getDomainKey(SHARED_WALLET) !== undefined)
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
    error.mockRestore()
  })

  it("forgets a wallet's key as soon as the user deletes the known-users entry vouching for its grant", async () => {
    // hide the expected errors from the test output
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const DOM_KEY_W = PRG(32)
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.known_users, [knownPeer()])
    await store.applyRemote(syncTables.wallet_grants_held, [
      peerGrant(SHARED_WALLET, DOM_KEY_W),
    ])
    loginAgain()

    await engine.start(USER)
    await synced(USER)
    expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)

    await db.update(schema.knownUsers).set({ deleted: true })

    await until(() => getDomainKey(SHARED_WALLET) === undefined)
    expect(unverifiedIssuer(SHARED_WALLET)).toBe(PEER)
    error.mockRestore()
  })

  describe('the rotation flag the server publishes', () => {
    it('records the lease of a wallet the server reports another session is rotating', async () => {
      server.initial.set(`wallets:${USER}`, [await walletWire(OTHER_LEASE)])
      await engine.start(USER)

      await synced(USER)
      expect(await flaggedWallets(db)).toEqual([{ walletId: WALLET }])
      expect(engine.status.rotations).toEqual({ [WALLET]: OTHER_LEASE })
    })

    it('stays as the stream pushed it when a lookup brings back an older one', async () => {
      // read by the lookup while the rotation still ran
      server.wallets = [
        { ...(await walletWire(OTHER_LEASE)), syncedAt: JANUARY.toISOString() },
      ]
      let answer!: () => void
      server.lookupGate = new Promise((resolve) => (answer = resolve))
      // the wallet isn't stored, so the user's stream going live looks it up
      await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
        grant(),
      ])
      await engine.start(USER)
      await server.until(() => server.walletLookups.length > 0)

      // the rotation ends while the lookup is on its way back
      await server
        .current(USER)!
        .reply({ table: 'wallets', rows: [await walletWire(null)] })
      answer()
      await engine.idle()

      expect(await flaggedWallets(db)).toEqual([])
    })

    it('records the flag of a wallet row it cannot open', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      // sealed with the key, then the key is forgotten. Like a wallet shared by an unverified user
      server.initial.set(`wallets:${USER}`, [await walletWire(OTHER_LEASE)])
      forgetDomainKey(WALLET)
      await engine.start(USER)

      await synced(USER)
      expect(await flaggedWallets(db)).toHaveLength(1)
      expect(await db.select().from(schema.wallets)).toEqual([])
      error.mockRestore()
    })

    /**
     * Have the other session end its rotation of WALLET, and push the cleared flag
     */
    async function rotationEnded() {
      server.leases.clear()
      server.failures.clear()
      server.batchFailures.clear()
      server.wallets = [await walletWire(null)]
      await server
        .current(USER)!
        .reply({ table: 'wallets', rows: [await walletWire(null)] })
    }

    it('keeps a refused wallet stream closed, with its rows queued, until the flag no longer carries the lease it was refused for', async () => {
      server.failures.set(WALLET, 'unavailable')
      await lockedElsewhere()
      const key = getDomainKey(WALLET)
      await engine.start(USER)
      engine.setDemand('test', [WALLET])
      await synced(USER)
      await server.until(() => server.opened(WALLET).some((s) => s.closed))
      await db.insert(schema.accounts).values(account())
      // the row waits in the outbox until the stream is accepted
      await until(() => engine.status.pending === 1)
      await engine.idle()
      expect(await outbox()).toHaveLength(1)
      expect(server.opened(WALLET)).toHaveLength(1)

      // the other session abandoned its rotation, so the key never changed
      await rotationEnded()

      await until(() => engine.status.pending === 0)
      expect(await outbox()).toEqual([])
      expect(await flaggedWallets(db)).toEqual([])
      expect(getDomainKey(WALLET)).toEqual(key)
    })

    it('opens a wallet stream again once the server shows its refusal is older than the end of the rotation', async () => {
      const key = WALLET
      server.withheld.add(key)
      await lockedElsewhere()
      await engine.start(USER)
      engine.setDemand('test', [WALLET])
      await synced(USER)
      await server.until(() => server.current(key) !== undefined)

      // the rotation ends, then the refusal it caused arrives
      server.wallets = [await walletWire(null)]
      await server
        .current(USER)!
        .reply({ table: 'wallets', rows: [await walletWire(null)] })
      await until(() => engine.status.rotations[WALLET] === undefined)
      server.withheld.delete(key)
      server.current(key)!.fail('unavailable')
      server.leases.clear()

      await synced(key)
      expect(server.opened(key)).toHaveLength(2)
      expect(await flaggedWallets(db)).toEqual([])
    })

    it('opens a wallet stream again once another session takes the rotation over, and holds it for the new lease', async () => {
      server.failures.set(WALLET, 'unavailable')
      await lockedElsewhere()
      await engine.start(USER)
      engine.setDemand('test', [WALLET])
      await synced(USER)
      await server.until(() => server.opened(WALLET).some((s) => s.closed))
      await engine.idle()

      server.leases.set(WALLET, LEASE)
      server.wallets = [await walletWire(LEASE)]
      await server
        .current(USER)!
        .reply({ table: 'wallets', rows: [await walletWire(LEASE)] })

      await server.until(() => server.opened(WALLET).length === 2)
      // held again, so its tables no longer wait for an initial sync
      await until(() => !engine.catchingUp(['accounts'], [WALLET]))
      await engine.idle()
      expect(server.opened(WALLET)).toHaveLength(2)
      expect(engine.catchingUp(['accounts'], [WALLET])).toBe(false)
    })

    it('keeps a batch queued whole while another session rotates the wallet', async () => {
      server.batchFailures.set(WALLET, 'unavailable')
      await lockedElsewhere()
      await engine.start(USER)
      await synced(USER)
      await db.insert(schema.accounts).values([account(), account()])

      await server.until(() => server.opened(WALLET).some((s) => s.closed))
      await until(() => engine.status.pending === 2)
      await engine.idle()
      expect(await outbox()).toHaveLength(2)
      expect(server.opened(WALLET)).toHaveLength(1)
      await rotationEnded()

      await until(() => engine.status.pending === 0)
      expect(await outbox()).toEqual([])
      const batches = server.opened(WALLET).flatMap((stream) => stream.sent)
      expect(
        batches.every((batch) => batch.segments[0]!.rows.length === 2),
      ).toBe(true)
    })

    it("keeps a wallet row the server refuses during another session's rotation queued, and uploads it once the rotation ends", async () => {
      // a backoff longer than the test, so only the end of the rotation sends the row again
      engine = new SyncEngine({
        ...engineDeps(),
        retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
      })
      server.refuse = (row) =>
        server.leases.has(WALLET) && row.id === WALLET
          ? 'unavailable'
          : undefined
      await lockedElsewhere()
      await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
        grant(),
      ])
      await engine.start(USER)
      await synced(USER)

      await db
        .update(schema.wallets)
        .set({ name: 'Renamed' })
        .where(eq(schema.wallets.id, WALLET))
      await server.until(() => server.log.includes(`refuse ${USER}`))
      await engine.idle()
      expect(await outbox()).toHaveLength(1)
      expect(engine.status.offline).toBe(false)
      await rotationEnded()

      await until(() => engine.status.pending === 0)
      expect(server.opened(USER)).toHaveLength(1)
    })

    it("uploads the user's other rows while another session rotates one wallet", async () => {
      // a backoff longer than the test, so a row held back with the refused one would wait it out
      engine = new SyncEngine({
        ...engineDeps(),
        retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
      })
      server.refuse = (row) => (row.id === WALLET ? 'unavailable' : undefined)
      await lockedElsewhere()
      await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
        grant(),
      ])
      await engine.start(USER)
      await synced(USER)
      await db
        .update(schema.wallets)
        .set({ name: 'Renamed' })
        .where(eq(schema.wallets.id, WALLET))
      await server.until(() => server.log.includes(`refuse ${USER}`))

      const peer = knownPeer()
      await db.insert(schema.knownUsers).values(peer)

      await server.until(() => server.stored.some((row) => row.id === peer.id))
      await engine.idle()
      expect(await outbox()).toHaveLength(1)
      expect(server.stored.filter((row) => row.id === WALLET)).toEqual([])
    })

    // the server lets the owner delete a wallet another session is rotating
    it('uploads the deletion of a wallet another session is rotating', async () => {
      engine = new SyncEngine({
        ...engineDeps(),
        retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
      })
      server.refuse = (row) =>
        row.id === WALLET && !row.deleted ? 'unavailable' : undefined
      await lockedElsewhere()
      await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
        grant(),
      ])
      await engine.start(USER)
      await synced(USER)
      await db
        .update(schema.wallets)
        .set({ name: 'Renamed' })
        .where(eq(schema.wallets.id, WALLET))
      await server.until(() => server.log.includes(`refuse ${USER}`))

      await db
        .update(schema.wallets)
        .set({ deleted: true })
        .where(eq(schema.wallets.id, WALLET))

      await server.until(() =>
        server.stored.some((row) => row.id === WALLET && row.deleted),
      )
      await engine.idle()
      expect(await outbox()).toEqual([])
    })

    /**
     * Create SHARED_WALLET as the server sends it, sealed under the current domain key
     */
    async function sharedWire(
      rotationLease: string | null,
      overrides: Partial<schema.Wallet> = {},
      syncedAt = new Date(),
    ) {
      return {
        ...(await wire(
          syncTables.wallets,
          {
            id: SHARED_WALLET,
            name: 'From Bob',
            currency: 'CHF',
            idKey: ID_KEY,
            created: JANUARY,
            opTime: JANUARY,
            deleted: false,
            ...overrides,
          },
          syncedAt,
          SHARED_WALLET,
        )),
        rotationLease,
      }
    }

    const later = (ms: number) => new Date(JANUARY.valueOf() + ms)

    /**
     * Deliver `grant` on the grants stream, like a revocation or a new share
     */
    async function deliverGrant(grant: schema.WalletGrant) {
      await server.current(USER)!.reply({
        table: 'wallet_grants_held',
        rows: [await wire(syncTables.wallet_grants_held, grant)],
      })
      await engine.idle()
    }

    /**
     * Store PEER's grant to USER on SHARED_WALLET with the wallet flagged rotating, then revoke it
     *
     * @returns The revoked grant
     */
    async function revokedWhileFlagged(DOM_KEY_W: Uint8Array) {
      const held = peerGrant(SHARED_WALLET, DOM_KEY_W)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      // flagged before any change the test makes on the server
      server.initial.set(`wallets:${USER}`, [
        await sharedWire(OTHER_LEASE, {}, JANUARY),
      ])
      loginAgain()
      const store = createLocalStore(db)
      await store.applyRemote(syncTables.known_users, [knownPeer()])
      await store.applyRemote(syncTables.wallet_grants_held, [held])

      await engine.start(USER)
      await synced(USER)
      expect(
        await db
          .select()
          .from(schema.wallets)
          .where(eq(schema.wallets.id, SHARED_WALLET)),
      ).toHaveLength(1)
      expect(await flaggedWallets(db)).toHaveLength(1)

      const revoked = { ...held, deleted: true, opTime: later(1) }
      await deliverGrant(revoked)
      expect(getDomainKey(SHARED_WALLET)).toBeUndefined()
      return revoked
    }

    it('clears the flag of a wallet whose access was revoked and granted again', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      const ended = await sharedWire(null)
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      server.wallets = [ended]

      await deliverGrant({ ...revoked, deleted: false, opTime: later(2) })

      expect(getDomainKey(SHARED_WALLET)).toEqual(DOM_KEY_W)
      expect(server.walletLookups.at(-1)).toEqual([SHARED_WALLET])
      expect(await flaggedWallets(db)).toEqual([])
    })

    it('keeps the flag when the rotation is still running as access comes back', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      const running = await sharedWire(OTHER_LEASE)
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      server.wallets = [running]

      await deliverGrant({ ...revoked, deleted: false, opTime: later(2) })

      expect(server.walletLookups.at(-1)).toEqual([SHARED_WALLET])
      expect(await flaggedWallets(db)).toEqual([{ walletId: SHARED_WALLET }])
    })

    it('keeps the flag while access is still revoked', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      const ended = await sharedWire(null)
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      server.wallets = [ended]
      // the server hides the wallet from a user whose grant is deleted
      server.invisibleWallets.add(SHARED_WALLET)
      server.walletLookups.length = 0

      await deliverGrant({ ...revoked, opTime: later(2) })

      // the revocation removed the key, so we don't even ask for the wallet
      expect(server.walletLookups).toEqual([])
      expect(await flaggedWallets(db)).toEqual([{ walletId: SHARED_WALLET }])
    })

    it('applies a wallet row that changed while access was revoked', async () => {
      const DOM_KEY_W = PRG(32)
      setDomainKey(SHARED_WALLET, DOM_KEY_W)
      // uploaded by the rotation while we had no access
      const renamed = await sharedWire(null, {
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
      const ended = await sharedWire(null)
      // USER holds WALLET without a stored wallet row. A fetch without changed grants would ask for it
      await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
        grant(),
      ])
      const revoked = await revokedWhileFlagged(DOM_KEY_W)
      expect(server.walletLookups.flat()).toContain(WALLET)
      server.wallets = [ended]
      server.walletLookups.length = 0

      await deliverGrant({ ...revoked, deleted: false, opTime: later(2) })

      expect(server.walletLookups).toEqual([[SHARED_WALLET]])
      expect(await flaggedWallets(db)).toEqual([])
    })
  })

  describe('a wallet no page asks for', () => {
    it('has its stream open when the engine keeps every wallet', async () => {
      engine = new SyncEngine({ ...engineDeps(), keepEveryWallet: () => true })
      await db.insert(schema.walletGrants).values(grant())

      await engine.start(USER)
      await engine.idle()

      expect(server.current(WALLET)).toBeDefined()
    })

    it('has no stream open when the engine keeps no wallet', async () => {
      await db.insert(schema.walletGrants).values(grant())

      await engine.start(USER)
      await engine.idle()

      expect(server.current(WALLET)).toBeUndefined()
    })
  })

  it('reports whether a wallet holds rows it could not open', async () => {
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

  describe('a revoked wallet still stored here', () => {
    const shared = () => ({
      id: SHARED_WALLET,
      name: 'Shared',
      currency: 'CHF',
      idKey: ID_KEY,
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
      expect(rules.revoked.value).toEqual([])

      await store.applyRemote(syncTables.wallet_grants_held, [
        {
          ...peerGrant(SHARED_WALLET, PRG(32)),
          opTime: FEBRUARY,
          deleted: true,
        },
      ])
      await until(() => rules.revoked.value.includes(SHARED_WALLET))

      await db
        .delete(schema.wallets)
        .where(eq(schema.wallets.id, SHARED_WALLET))
      await until(() => rules.revoked.value.length === 0)
    })

    it('is no longer reported once syncing stops', async () => {
      const store = createLocalStore(db)
      await store.applyRemote(syncTables.wallets, [shared()])
      await store.applyRemote(syncTables.wallet_grants_held, [
        {
          ...peerGrant(SHARED_WALLET, PRG(32)),
          deleted: true,
        },
      ])
      await engine.start(USER)
      await until(() => rules.revoked.value.includes(SHARED_WALLET))

      await engine.stop()

      expect(rules.revoked.value).toEqual([])
    })

    it('is not reported for a wallet we own that another session deleted', async () => {
      const store = createLocalStore(db)
      await store.applyRemote(syncTables.wallets, [{ ...shared(), id: WALLET }])
      await store.applyRemote(syncTables.wallet_grants_held, [
        grant({ deleted: true }),
      ])

      await engine.start(USER)
      await engine.idle()

      expect(rules.revoked.value).toEqual([])
    })
  })

  describe('a wallet whose access comes back', () => {
    const K1 = PRG(32)
    const K2 = PRG(32)

    /**
     * Store SHARED_WALLET under PEER's grant, with one account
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
          idKey: ID_KEY,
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
     * Create the grant the server sends once the owner shared the wallet again under a new key
     */
    function reshared() {
      return {
        ...peerGrant(SHARED_WALLET, K2, { grantedAt: FEBRUARY }),
        opTime: DateTime.utc().plus({ seconds: 1 }).toJSDate(),
      }
    }

    it('uploads a row edited while the access was gone once it comes back', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const { theirs, held } = await sharedWithUs()
      await engine.start(USER)
      await synced(USER)

      // the owner revoked us, and we edited the wallet anyway
      void server.current(USER)!.reply({
        table: 'wallet_grants_held',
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

      // the owner shared the wallet again, under the key from the rotation
      setDomainKey(SHARED_WALLET, K2)
      await server.current(USER)!.reply({
        table: 'wallet_grants_held',
        rows: [await wire(syncTables.wallet_grants_held, reshared())],
      })
      await engine.idle()

      const [stored] = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.id, theirs.id))
      expect(stored?.name).toBe('Mine')
      // the edit is uploaded like any offline edit. Last-write-wins decides against the server's version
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
      await synced(USER)

      engine.setDemand('test', [SHARED_WALLET])
      await db
        .update(schema.accounts)
        .set({ name: 'Renamed' })
        .where(eq(schema.accounts.id, theirs.id))

      // the owner rotated the wallet without revoking us, so the grant is reissued under a new key
      setDomainKey(SHARED_WALLET, K2)
      await server.current(USER)!.reply({
        table: 'wallet_grants_held',
        rows: [await wire(syncTables.wallet_grants_held, reshared())],
      })
      await engine.idle()

      const [stored] = await db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.id, theirs.id))
      expect(stored?.name).toBe('Renamed')
      // the edit is uploaded like any offline edit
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

  it('downloads the rows sealed under the user key again, deleted rows included', async () => {
    const current = knownPeer({ version: 2 })
    const forgotten = knownPeer({ deleted: true })
    server.initial.set(`known_users:${USER}`, [
      await wire(syncTables.known_users, current, new Date(), USER),
      await wire(syncTables.known_users, forgotten, new Date(), USER),
    ])
    await engine.start(USER)
    await synced(USER)
    expect(await db.select().from(schema.knownUsers)).toHaveLength(1)

    await engine.resyncUserRows()
    const stream = await synced(USER)

    const stored = await db.select().from(schema.knownUsers)
    expect(stored.map((peer) => peer.id).sort()).toEqual(
      [current.id, forgotten.id].sort(),
    )
    // the other tables of the user's stream resume from their cursors
    expect(stream.handshake.withDeleted).toEqual([
      'known_users',
      'import_templates',
      'seen_tips',
    ])
  })

  it('downloads the user rows again while a wallet waits for an upload to be acknowledged', async () => {
    await engine.start(USER)
    await synced(USER)
    server.unacknowledged.add(WALLET)
    await db.insert(schema.accounts).values(account())
    await server.until(() => server.log.includes(`send ${WALLET}`))

    await engine.resyncUserRows()

    await engine.settle(['known_users'])
  })

  it('downloads a wallet again from where its stream left off, asking for its deleted rows', async () => {
    server.watermark = FEBRUARY
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)

    await engine.resync(WALLET)
    const stream = await synced(WALLET)

    expect(stream.handshake.withDeleted).toEqual(WALLET_TABLES)
    expect(JSON.parse(stream.handshake.cursors!)).toEqual(
      Object.fromEntries(
        WALLET_TABLES.map((name) => [name, FEBRUARY.toISOString()]),
      ),
    )
  })

  it('settles a table holding a row it could not open, unless the caller needs every row opened', async () => {
    await engine.start(USER)
    await synced(USER)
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

  it('keeps the stream of a wallet another session rotates closed when it is asked for again', async () => {
    server.failures.set(WALLET, 'unavailable')
    await lockedElsewhere()
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await server.until(() => server.opened(WALLET).some((s) => s.closed))
    engine.setDemand('test', [])
    await engine.idle()

    engine.setDemand('test', [WALLET])

    await engine.idle()
    expect(server.opened(WALLET)).toHaveLength(1)
  })

  it('deletes the local grant of a wallet the server reports as not found', async () => {
    server.failures.set(WALLET, 'not_found')
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    loginAgain()

    await engine.start(USER)
    engine.setDemand('test', [WALLET])

    // the engine drops the grant after the refusal
    await until(() => getDomainKey(WALLET) === undefined)
    await engine.idle()
    expect((await db.select().from(schema.walletGrants))[0]?.deleted).toBe(true)
    expect(await outbox()).toEqual([])
    expect(server.opened(WALLET)).toHaveLength(1)
  })

  it("deletes a wallet locally when the user's own grant on it arrives deleted", async () => {
    const store = createLocalStore(db)
    const held = grant()
    await store.applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    await store.applyRemote(syncTables.wallet_grants_held, [held])
    loginAgain()
    await engine.start(USER)
    await synced(USER)

    // another session deleted the wallet and its grants while this device was offline
    // the `wallets` stream joins through the user's grant, so it never delivers the deleted wallet row
    await server.current(USER)!.reply({
      table: 'wallet_grants_held',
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
      idKey: ID_KEY,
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
    await server.until(() => server.current(USER) !== undefined)

    // renamed during a rotation, so sealed under the new key
    const DOM_KEY_W = PRG(32)
    await server.current(USER)!.reply({
      table: 'wallets',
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
    await server.current(USER)!.reply({
      table: 'wallet_grants_held',
      rows: [
        await wire(syncTables.wallet_grants_held, rotatedGrant(DOM_KEY_W)),
      ],
    })
    // the grant's key opens the stashed row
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
          idKey: ID_KEY,
          created: JANUARY,
          opTime: JANUARY,
          deleted: false,
        },
      ])
      loginAgain()
      await engine.start(USER)
      await synced(USER)

      const second = {
        ...peerGrant(SHARED_WALLET, K2, {
          signer: PEER_NEW_KEYS,
          grantedAt: FEBRUARY,
        }),
        id: first.id,
        opTime: FEBRUARY,
      }
      await server.current(USER)!.reply({
        table: 'wallet_grants_held',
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
      // the rename waits while the owner is unverified
      await until(() => engine.status.pending === 1)
      await engine.idle()
      expect(await outbox()).toHaveLength(1)
      expect(server.stored.some((row) => row.id === SHARED_WALLET)).toBe(false)

      // accepting a new greeting link from PEER writes this entry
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

    it("keeps the wallet's stream open while a rename waits", async () => {
      await reissued()
      await db
        .update(schema.wallets)
        .set({ name: 'Renamed' })
        .where(eq(schema.wallets.id, SHARED_WALLET))

      engine.setDemand('test', [SHARED_WALLET])
      await engine.idle()

      expect(server.current(SHARED_WALLET)).toBeDefined()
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
    // stored in SHARED_WALLET, then sealed again under WALLET's key by someone holding it
    const moved = { ...foreign, walletId: WALLET, opTime: new Date() }
    // references SHARED_WALLET in its `walletId` column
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
    engine.setDemand('test', [WALLET])
    await synced(WALLET)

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
      // either table can bring a newer domain key. Sealing before both synced could use an old key
      server.withheld.add(`${table}:${USER}`)
      await engine.start(USER)
      await db.insert(schema.accounts).values(account())

      // the row waits while the table it depends on hasn't synced
      await until(() => engine.status.pending === 1)
      await engine.idle()
      expect(server.opened(WALLET).flatMap((s) => s.sent)).toEqual([])

      server.release(`${table}:${USER}`)
      await until(() => engine.status.pending === 0)
      expect(await outbox()).toEqual([])
    },
  )

  describe('a row the server refuses as dated ahead of its clock', () => {
    // the real server's rule, with its clock matching ours
    const datedAhead = (wire: Row) =>
      [wire.opTime, wire.grantedAt].some(
        (date) =>
          date !== undefined &&
          new Date(date as string).valueOf() > Date.now() + MAX_CLOCK_SKEW,
      )
        ? 'out_of_range'
        : undefined

    it("warns that the device's clock is ahead while the row is dated by the current clock, fails settle at once, and stops warning once the server accepts the row", async () => {
      // hide the expected warning from the test output
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      // a server clock behind ours
      let ahead = true
      server.refuse = () => (ahead ? 'out_of_range' : undefined)
      await engine.start(USER)
      await db.insert(schema.accounts).values(account())

      await until(() => engine.status.clockAhead)
      await expect(
        engine.settle(['accounts'], [WALLET], {
          timeout: Duration.fromObject({ seconds: 1 }).toMillis(),
        }),
      ).rejects.toThrow(/clock is ahead/)
      // a retry may end the wait, but not the warning
      engine.retryWallet(WALLET)
      expect(engine.status.clockAhead).toBe(true)
      expect(await outbox()).toHaveLength(1)
      expect(engine.status.offline).toBe(false)
      ahead = false

      await until(
        () => engine.status.pending === 0 && !engine.status.clockAhead,
      )
      expect(await outbox()).toEqual([])
      expect(server.opened(WALLET)).toHaveLength(1)
      warn.mockRestore()
    })

    it('dates the row again when it was stamped while the clock was ahead, and uploads it at once without warning', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      // a backoff longer than the test, so only dating the row again uploads it in time
      engine = new SyncEngine({
        ...engineDeps(),
        retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
      })
      server.refuse = datedAhead
      // a local edit is dated after the version it replaces, so it inherits the clock that stamped that version
      const row = account({
        opTime: DateTime.utc().plus({ hours: 1 }).toJSDate(),
      })
      await createLocalStore(db).applyRemote(syncTables.accounts, [row])
      await db
        .update(schema.accounts)
        .set({ name: 'Edited' })
        .where(eq(schema.accounts.id, row.id))
      const warnings: boolean[] = []
      const stop = watch(
        () => engine.status.clockAhead,
        (ahead) => warnings.push(ahead),
        { flush: 'sync' },
      )

      await engine.start(USER)
      await server.until(() => server.stored.length === 1)
      await engine.idle()
      stop()

      const [stored] = await db.select().from(schema.accounts)
      expect(stored!.name).toBe('Edited')
      expect(stored!.opTime.valueOf()).toBeLessThanOrEqual(Date.now())
      expect(await outbox()).toEqual([])
      expect(warnings).toEqual([])
      warn.mockRestore()
    })

    it('uploads a child refused because of its parent again together with the parent once the parent is dated again, without reporting the clock as ahead', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      // a backoff longer than the test, so only dating the parent again uploads both in time
      engine = new SyncEngine({
        ...engineDeps(),
        retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
      })
      const parent = account({
        opTime: DateTime.utc().plus({ hours: 1 }).toJSDate(),
      })
      const child = record({ accountId: parent.id })
      // like the real server, a child whose parent is refused earlier in the batch is refused as aborted
      let parentRefused = false
      server.refuse = (row) => {
        if (row.id === parent.id) {
          parentRefused = datedAhead(row) !== undefined
          return datedAhead(row)
        }
        return row.id === child.id && parentRefused ? 'aborted' : undefined
      }
      await createLocalStore(db).applyRemote(syncTables.accounts, [parent])
      await db
        .update(schema.accounts)
        .set({ name: 'Edited' })
        .where(eq(schema.accounts.id, parent.id))
      await db.insert(schema.records).values(child)

      await engine.start(USER)
      await server.until(() => server.stored.length === 2)
      await engine.idle()

      expect(await outbox()).toEqual([])
      expect(engine.status.clockAhead).toBe(false)
      warn.mockRestore()
    })

    it('keeps a grant signed while the clock was ahead queued, without warning or failing settle', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      server.refuse = datedAhead
      const unsigned: Omit<SignedGrant, 'signature'> = {
        ...claim,
        grantedAt: new Date(Date.now() + 2 * MAX_CLOCK_SKEW),
      }
      const signed = grant({
        ...unsigned,
        signature: KEYS.suite.sign.Sign(
          grantMessage(unsigned, KEYS.sign.publicKey),
          KEYS.sign.secretKey,
        ),
      })
      await engine.start(USER)

      await db
        .insert(schema.walletGrants)
        .values({ ...signed, opTime: undefined })
      await server.until(() => server.log.includes(`refuse ${USER}`))
      await engine.idle()

      expect(await outbox()).toHaveLength(1)
      expect(engine.status.clockAhead).toBe(false)
      await expect(
        engine.settle(['wallet_grants_held'], [], { timeout: 50 }),
      ).rejects.toThrow(/Timed out/)
      warn.mockRestore()
    })
  })

  it('stops reconnecting once the server says the session ended', async () => {
    server.failures.set(USER, 'unauthenticated')

    await engine.start(USER)
    await until(() => engine.status.sessionEnded)
    // nothing is scheduled, so no stream opens again
    await engine.idle()
    expect(server.opened(USER)).toHaveLength(1)

    // the same user logging in again
    server.failures.clear()
    await engine.start(USER)
    await server.until(() => server.opened(USER).length === 2)
    expect(engine.status.sessionEnded).toBe(false)
  })

  it('keeps downloading while the account may not upload, and uploads what waited once it may again', async () => {
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)
    server.batchFailures.set(WALLET, 'failed_precondition')

    await db.insert(schema.accounts).values(account())
    await until(() => engine.status.accountInactive)
    await server.until(() => server.opened(WALLET).length === 2)
    await synced(WALLET)
    await engine.idle()
    // the reopened stream stays open to download, and the row waits in the outbox
    expect(server.current(WALLET)).toBeDefined()
    expect(
      server.log.filter((entry) => entry === `send ${WALLET}`),
    ).toHaveLength(1)
    expect(await outbox()).toHaveLength(1)

    server.batchFailures.clear()
    engine.resumeAccount()
    await server.until(() => server.stored.length === 1)
    await engine.idle()
    expect(await outbox()).toEqual([])
    expect(engine.status.accountInactive).toBe(false)
  })

  it('closes every stream while the account is suspended, and downloads again once it may read', async () => {
    server.suspended = true
    server.failures.set(USER, 'failed_precondition')
    engine.setDemand('test', [WALLET])

    await engine.start(USER)
    await until(() => engine.status.accountSuspended)
    await engine.idle()
    // nothing reconnects, and the wallet's stream closes even though the server never refused it
    expect(server.opened(USER)).toHaveLength(1)
    expect(server.current(WALLET)).toBeUndefined()
    expect(engine.status.busy).toBe(false)
    expect(engine.status.offline).toBe(false)
    await expect(engine.settle(['wallet_grants_held'])).rejects.toThrow(
      /suspended/,
    )

    // support lets the account read
    server.suspended = false
    server.failures.clear()
    engine.resumeDownloads()
    await synced(USER)
    await synced(WALLET)
    expect(engine.status.accountSuspended).toBe(false)
    // uploads still wait for a payment
    expect(engine.status.accountInactive).toBe(true)
  })

  it("keeps downloading while a domain's owner has no storage left, and uploads the waiting rows once the engine starts again", async () => {
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await synced(WALLET)
    server.batchFailures.set(WALLET, 'resource_exhausted')
    server.owners.set(WALLET, PEER)

    await db.insert(schema.accounts).values(account())
    await until(() => WALLET in engine.status.storageFull)
    await server.until(() => server.opened(WALLET).length === 2)
    await synced(WALLET)
    await engine.idle()
    // the reopened stream stays open to download, and the row waits in the outbox
    expect(engine.status.storageFull).toEqual({ [WALLET]: PEER })
    expect(server.current(WALLET)).toBeDefined()
    expect(
      server.log.filter((entry) => entry === `send ${WALLET}`),
    ).toHaveLength(1)
    expect(await outbox()).toHaveLength(1)

    // such as after support raised the owner's limit, and the app was opened again
    server.batchFailures.clear()
    await engine.stop()
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await server.until(() => server.stored.length === 1)
    await engine.idle()
    expect(await outbox()).toEqual([])
    expect(engine.status.storageFull).toEqual({})
  })

  it('asks whether the session is still valid when a handshake never opens, and stops reconnecting if it is not', async () => {
    server.unreachable.add(USER)
    server.unreachable.add(WALLET)
    server.sessionValid = false
    // demanded first, so both streams open together
    engine.setDemand('test', [WALLET])

    await engine.start(USER)
    await server.until(
      () => server.log.filter((e) => e.startsWith('unreachable')).length === 2,
    )
    await engine.idle()

    expect(engine.status.sessionEnded).toBe(true)
    // one probe for both failed streams, and neither opened again
    expect(server.log.filter((entry) => entry === 'probe')).toHaveLength(1)
    expect(
      server.log.filter((entry) => entry.startsWith('unreachable')),
    ).toHaveLength(2)
  })

  it('keeps reconnecting when a handshake never opens while the session is still valid', async () => {
    const key = USER
    server.unreachable.add(key)

    await engine.start(USER)
    await server.until(
      () =>
        server.log.filter((entry) => entry === `unreachable ${key}`).length > 1,
    )

    expect(engine.status.sessionEnded).toBe(false)
    expect(server.log).toContain('probe')
  })

  it('clears every synced row, stashed row, cursor and queued change', async () => {
    server.initial.set(`known_users:${USER}`, [
      await wire(syncTables.known_users, knownPeer()),
    ])
    await engine.start(USER)
    await synced(USER)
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
    await synced(USER)
    expect(engine.status.caughtUp).toContain(`known_users:${USER}`)

    // the rows of the first initial sync stay stored while the new stream syncs
    server.current(USER)!.close()
    await server.until(() => server.opened(USER).length === 2)
    expect(engine.catchingUp(['known_users'])).toBe(false)

    await synced(USER)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('reports a row it cannot seal as a failure until it starts again', async () => {
    await createLocalStore(db).applyRemote(syncTables.wallets, [
      {
        id: WALLET,
        name: 'Home',
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
        opTime: JANUARY,
        deleted: false,
      },
    ])
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    await engine.start(USER)
    await synced(USER)
    expect(engine.status.failed).toBe(false)

    forgetDomainKey(WALLET)
    await db
      .update(schema.wallets)
      .set({ name: 'Work' })
      .where(eq(schema.wallets.id, WALLET))
    await until(() => engine.status.failed)

    await engine.stop()
    await engine.start(USER)
    expect(engine.status.failed).toBe(false)
  })

  it('counts a table whose first download was interrupted as catching up when it starts again', async () => {
    server.withheld.add(USER)
    await engine.start(USER)
    await server.until(() => server.current(USER) !== undefined)
    // a page before the last
    await server
      .current(USER)!
      .reply({ table: 'known_users', rows: [], cursor: JANUARY.toISOString() })

    await engine.stop()
    await engine.start(USER)
    expect(engine.catchingUp(['known_users'])).toBe(true)
  })

  it('counts a table whose first download finished as caught up when it starts, before its stream delivers, and none once the local data is cleared', async () => {
    await engine.start(USER)
    await synced(USER)

    await engine.stop()
    // stopping keeps the rows, so the lists don't show as loading again
    expect(engine.status.caughtUp).toContain(`known_users:${USER}`)

    server.withheld.add(USER)
    await engine.start(USER)
    expect(engine.catchingUp(['known_users'])).toBe(false)

    server.release(USER)
    await synced(USER)
    await engine.clear()
    expect(engine.status.caughtUp).toEqual([])
  })

  it('says a table is catching up until its own initial sync lands, while the other tables of its stream are caught up', async () => {
    server.withheld.add(WALLET)
    await engine.start(USER)
    engine.setDemand('test', [WALLET])
    await server.until(() => server.current(WALLET) !== undefined)

    await server
      .current(WALLET)!
      .reply({ table: 'accounts', rows: [], initial: true })

    expect(engine.catchingUp(['accounts'], [WALLET])).toBe(false)
    expect(engine.catchingUp(['records'], [WALLET])).toBe(true)
  })

  it('says a table is catching up until its initial sync lands', async () => {
    server.withheld.add(USER)
    await engine.start(USER)
    expect(engine.catchingUp(['known_users'])).toBe(true)

    server.release(USER)
    await synced(USER)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('says a table the server refuses is not catching up', async () => {
    server.refused.add(SHARED_WALLET)
    await engine.start(USER)
    engine.setDemand('test', [SHARED_WALLET])

    await until(() => engine.status.refused.includes(SHARED_WALLET))
    expect(engine.catchingUp(['accounts'], [SHARED_WALLET])).toBe(false)
  })

  it('says a wallet another session rotates is neither offline nor catching up', async () => {
    // a backoff longer than the test, so a stream waiting out its backoff would read as offline
    engine = new SyncEngine({
      ...engineDeps(),
      retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
    })
    server.failures.set(WALLET, 'unavailable')
    await lockedElsewhere()
    await engine.start(USER)
    engine.setDemand('test', [WALLET])

    // the engine reads the wallet's flag once it handled the refusal
    await server.until(() => server.walletLookups.length > 0)
    await engine.idle()
    expect(engine.status.offline).toBe(false)
    expect(engine.catchingUp(['accounts'], [WALLET])).toBe(false)
  })

  it('says the app is not offline while a wallet row waits for another session to end its rotation', async () => {
    // a backoff longer than the test, so a stream waiting out its backoff would read as offline
    engine = new SyncEngine({
      ...engineDeps(),
      retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
    })
    server.refuse = () => 'unavailable'
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
    ])
    await engine.start(USER)
    await synced(USER)

    await db.insert(schema.wallets).values({
      id: WALLET,
      name: 'Home',
      currency: 'CHF',
      idKey: ID_KEY,
      created: JANUARY,
      opTime: JANUARY,
      deleted: false,
    })
    await server.until(() => server.log.includes(`refuse ${USER}`))
    await engine.idle()
    expect(engine.status.offline).toBe(false)
  })

  it('says everything is catching up while the app opens the session, before the engine runs', async () => {
    engine.setStarting(true)
    expect(engine.catchingUp(['known_users'])).toBe(true)

    engine.setStarting(false)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('says a wallet table is catching up for the wallets asked for, and not for the others', async () => {
    server.withheld.add(SHARED_WALLET)
    await engine.start(USER)
    engine.setDemand('test', [WALLET, SHARED_WALLET])
    await synced(WALLET)

    expect(engine.catchingUp(['accounts'], [WALLET])).toBe(false)
    expect(engine.catchingUp(['accounts'], [SHARED_WALLET])).toBe(true)
  })

  it('says nothing is catching up while no session is syncing', async () => {
    expect(engine.catchingUp(['known_users'])).toBe(false)

    await engine.start(USER)
    await synced(USER)
    await engine.stop()
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('says nothing is catching up once the server ended the session', async () => {
    server.failures.set(USER, 'unauthenticated')
    await engine.start(USER)

    await until(() => engine.status.sessionEnded)
    expect(engine.catchingUp(['known_users'])).toBe(false)
  })

  it('says a table is not catching up while its stream waits to reconnect to a server it cannot reach', async () => {
    engine = new SyncEngine({
      ...engineDeps(),
      retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
    })
    server.unreachable.add(USER)
    await engine.start(USER)

    await until(() => engine.status.offline)
    await until(() => !engine.catchingUp(['known_users']))
  })

  it('says a new wallet is catching up while its grant uploads', async () => {
    server.unacknowledged.add(USER)
    await engine.start(USER)
    await synced(USER)

    const walletId = await createWallet(
      {
        name: 'Travel',
        currency: 'CHF',
        decimals: 2,
      },
      'personal',
    )
    engine.setDemand('test', [walletId])
    // the upload waits for its acknowledgement, so the engine never goes idle
    await server.until(() => server.log.includes(`send ${USER}`))
    expect(engine.catchingUp(['accounts'], [walletId])).toBe(true)
  })

  it('says a new wallet is not catching up while the account may not upload its grant, but a wallet already on the server still is', async () => {
    server.batchFailures.set(USER, 'failed_precondition')
    server.withheld.add(WALLET)
    await engine.start(USER)
    await synced(USER)

    const walletId = await createWallet(
      {
        name: 'Travel',
        currency: 'CHF',
        decimals: 2,
      },
      'personal',
    )
    engine.setDemand('test', [walletId, WALLET])
    await until(() => engine.status.accountInactive)
    await server.until(() => server.opened(USER).length === 2)
    await synced(USER)
    await until(() => !engine.catchingUp(['accounts'], [walletId]))
    expect(engine.catchingUp(['accounts'], [WALLET])).toBe(true)

    engine.resumeAccount()
    expect(engine.catchingUp(['accounts'], [walletId])).toBe(true)
  })

  it('says a new wallet is not catching up while the server refuses its grant as dated by a clock ahead of its own', async () => {
    // hide the expected warning from the test output
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    // a backoff longer than the test, so the grant stays refused
    engine = new SyncEngine({
      ...engineDeps(),
      retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
    })
    server.refuse = () => 'out_of_range'
    await engine.start(USER)
    await synced(USER)

    const walletId = await createWallet(
      {
        name: 'Travel',
        currency: 'CHF',
        decimals: 2,
      },
      'personal',
    )
    engine.setDemand('test', [walletId])
    await until(() => engine.status.clockAhead)
    await engine.idle()
    expect(engine.catchingUp(['accounts'], [walletId])).toBe(false)
    warn.mockRestore()
  })

  it('says a new wallet is not catching up while its grant waits for a server the device cannot reach', async () => {
    engine = new SyncEngine({
      ...engineDeps(),
      retryDelay: Duration.fromObject({ minutes: 1 }).toMillis(),
    })
    server.unreachable.add(USER)
    await engine.start(USER)

    const walletId = await createWallet(
      {
        name: 'Travel',
        currency: 'CHF',
        decimals: 2,
      },
      'personal',
    )
    engine.setDemand('test', [walletId])
    await until(() => engine.status.offline)
    await engine.idle()
    expect(engine.catchingUp(['accounts'], [walletId])).toBe(false)
  })

  it('is busy but not working while a stream has yet to deliver its initial sync', async () => {
    server.withheld.add(USER)
    await engine.start(USER)

    // the engine is idle, but the data on screen is still incomplete
    await engine.idle()
    expect(engine.status.working).toBe(false)
    expect(engine.status.busy).toBe(true)

    server.release(USER)
    await synced(USER)
    expect(engine.status.busy).toBe(false)
  })

  it('is offline and not busy while a stream waits out its backoff, with nothing left of its own to do', async () => {
    await engine.start(USER)
    const key = USER
    await synced(key)
    expect(engine.status.offline).toBe(false)

    // a refused stream closes without going live, so it waits out a backoff before reopening
    server.failures.set(key, 'internal')
    server.current(key)!.close()
    await until(() => !engine.status.working && engine.status.offline)
    expect(engine.status.busy).toBe(false)

    server.failures.delete(key)
    await synced(key)
    expect(engine.status.offline).toBe(false)
  })

  it('opens the streams it needs once a failed pass can read the local database again', async () => {
    await engine.start(USER)
    await synced(USER)
    let onFailed!: () => void
    const failed = new Promise<void>((resolve) => (onFailed = resolve))
    const error = vi.spyOn(console, 'error').mockImplementation((message) => {
      if (message === 'Sync failed') {
        onFailed()
      }
    })

    databaseDown = true
    engine.setDemand('test', [WALLET])
    await failed
    databaseDown = false

    await synced(WALLET)
    error.mockRestore()
  })

  it('is busy while the app opens a session, before the engine runs', async () => {
    engine.setStarting(true)
    expect(engine.status.busy).toBe(true)

    engine.setStarting(false)
    expect(engine.status.busy).toBe(false)
  })

  it('is neither busy nor offline while no session is syncing', async () => {
    expect(engine.status.busy).toBe(false)
    expect(engine.status.offline).toBe(false)

    await engine.start(USER)
    await synced(USER)
    await engine.stop()
    expect(engine.status.busy).toBe(false)
    expect(engine.status.offline).toBe(false)
  })
})

describe('key rotation', () => {
  // a rotation syncs every table of the wallet
  vi.setConfig({ testTimeout: Duration.fromObject({ seconds: 20 }).toMillis() })

  const home = {
    id: WALLET,
    name: 'Home',
    currency: 'CHF',
    idKey: ID_KEY,
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
  }

  // WALLET's rows on the server, sealed under the key wrapped by `claim`
  async function seed() {
    const own = grant()
    const kept = account({ name: 'Kept' })
    const closed = account({ name: 'Closed', deleted: true })
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.wallets, [home])
    await store.applyRemote(syncTables.wallet_grants_held, [own])
    // this device synced after the account was deleted, so never received it
    await store.applyRemote(syncTables.accounts, [kept])
    server.initial.set(`accounts:${WALLET}`, [
      await wire(syncTables.accounts, kept),
      await wire(syncTables.accounts, closed),
    ])
    return { own, kept, closed }
  }

  function rotationWith(log: string[], database: LocalDb = db) {
    return new KeyRotation({
      db: () => database,
      engine,
      whenPaid: async () => {},
      lock: async (walletId) => {
        log.push(`lock ${walletId}`)
        return LEASE
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
      checkLock: async (walletId) => {
        log.push(`check ${walletId}`)
        return 'held'
      },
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

    // every sealed row was uploaded again under the new key, one millisecond later so last-write-wins keeps it
    const sent = (id: string) =>
      server.stored.filter((r) => r.id === id).at(-1)!
    expect(await decode(syncTables.accounts, sent(kept.id), WALLET)).toEqual({
      ...kept,
      opTime: new Date(JANUARY.valueOf() + 1),
    })
    expect(
      await decode(syncTables.accounts, sent(closed.id), WALLET),
    ).toMatchObject({
      id: closed.id,
      deleted: true,
      opTime: new Date(JANUARY.valueOf() + 1),
    })
    expect((await decode(syncTables.wallets, sent(WALLET))).opTime).toEqual(
      new Date(JANUARY.valueOf() + 1),
    )

    // the owner's grant was rewrapped for the new key and uploaded after the rows
    const rewrapped = await decode(syncTables.wallet_grants_held, sent(own.id))
    expect(
      unwrapDomainKey(rewrapped as schema.WalletGrant, KEYS.crypt.secretKey),
    ).toEqual(DOM_KEY_W)
    expect(server.log.lastIndexOf(`ack ${WALLET}`)).toBeLessThan(
      server.log.lastIndexOf(`send ${USER}`),
    )
  })

  it("keeps the wallet's stream open through every stage of the rotation", async () => {
    await seed()
    loginAgain()
    await engine.start(USER)
    // like the browser's database worker, where the engine's next pass runs before a transaction starts
    const worker = new Proxy(db, {
      get: (target, key, receiver) =>
        key === 'transaction'
          ? async (...args: Parameters<LocalDb['transaction']>) => {
              await engine.idle()
              return target.transaction(...args)
            }
          : Reflect.get(target, key, receiver),
    })

    await rotationWith([], worker).rotate(WALLET, [])

    expect(server.opened(WALLET).map((s) => s.handshake.withDeleted)).toEqual([
      WALLET_TABLES,
    ])
  })

  it('opens the rows a reconnection sends again under the old key while it rotates', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await seed()
    loginAgain()
    await engine.start(USER)
    let release!: () => void
    server.ackGate = new Promise((resolve) => (release = resolve))

    const rotating = rotationWith([]).rotate(WALLET, [])
    await server.until(() => server.log.includes(`send ${WALLET}`))
    // the server sends its old-key rows again on reconnection, like the real one does for every row stored since the cursor it gave
    const dropped = server.current(WALLET)!
    dropped.fail('aborted')
    await server.until(
      () => ![undefined, dropped].includes(server.current(WALLET)),
    )
    await server.current(WALLET)!.live
    release()
    await rotating

    expect(warn).not.toHaveBeenCalled()
  })

  it("completes while a rename of another wallet waits for another session's rotation", async () => {
    await seed()
    const away = { ...home, id: SHARED_WALLET, name: 'Away' }
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.wallets, [away])
    await store.applyRemote(syncTables.wallet_grants_held, [
      grant({ ...claimWallet(SHARED_WALLET) }),
    ])
    server.leases.set(SHARED_WALLET, OTHER_LEASE)
    server.wallets = [
      {
        ...(await wire(syncTables.wallets, away, new Date(), SHARED_WALLET)),
        rotationLease: OTHER_LEASE,
      },
    ]
    server.refuse = (row) =>
      row.id === SHARED_WALLET ? 'unavailable' : undefined
    loginAgain()
    await engine.start(USER)
    await synced(USER)
    await db
      .update(schema.wallets)
      .set({ name: 'Renamed' })
      .where(eq(schema.wallets.id, SHARED_WALLET))
    await server.until(() => server.log.includes(`refuse ${USER}`))
    await engine.idle()

    await rotationWith([]).rotate(WALLET, [])

    expect(await db.select().from(schema.keyRotations)).toEqual([])
    expect(await outbox()).toHaveLength(1)
  })

  it('reports the rotations resumed once they are listed, until the account keys change', async () => {
    await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      leaseId: LEASE,
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await createLocalStore(db).requeueWallet(WALLET)
    loginAgain()
    await engine.start(USER)
    const rotation = rotationWith([])

    const resuming = rotation.resume()
    expect(rotation.status.resumed).toBe(false)
    await resuming
    expect(rotation.status.resumed).toBe(true)
    expect(rotation.status.rotating).toEqual([WALLET])

    loginAgain()
    expect(rotation.status.resumed).toBe(false)
    await until(() => rotation.status.rotating.length === 0)
  })

  it('resumes after a restart, sealing what it queued under the new key', async () => {
    const { kept } = await seed()
    const DOM_KEY_W = PRG(32)
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: DOM_KEY_W,
      stage: 'reencrypting',
      leaseId: LEASE,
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

  it('uploads the deletion of a wallet once the app restarts, when the user deleted it during its rotation', async () => {
    const { own } = await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      leaseId: LEASE,
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await createLocalStore(db).requeueWallet(WALLET)
    await deleteWallet(WALLET, own)
    loginAgain()

    await engine.start(USER)
    const rotation = rotationWith([])
    await rotation.resume()
    await until(() => rotation.status.rotating.length === 0)
    await synced(USER)

    expect(await outbox()).toEqual([])
    expect(server.stored).toContainEqual(
      expect.objectContaining({ id: WALLET, deleted: true }),
    )
  })

  it('waits when another session holds the rotation lock, until a takeover replaces the rotation', async () => {
    await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      leaseId: LEASE,
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    loginAgain()
    await engine.start(USER)
    const log: string[] = []
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      whenPaid: async () => {},
      lock: async (walletId, takeOver) => {
        log.push(`lock ${walletId}${takeOver ? ' taking over' : ''}`)
        return takeOver ? LEASE : null
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
      checkLock: async (walletId) => {
        log.push(`check ${walletId}`)
        return 'held_elsewhere'
      },
    })

    await rotation.resume()
    // the rotation gives up once another session holds the lock
    await until(() => rotation.status.stuck.includes(WALLET))
    expect(log).toEqual([`check ${WALLET}`])
    expect(await db.select().from(schema.keyRotations)).toHaveLength(1)

    await rotation.takeOver(WALLET, [])

    expect(log).toEqual([
      `check ${WALLET}`,
      `lock ${WALLET} taking over`,
      `unlock ${WALLET}`,
    ])
    expect(rotation.status).toMatchObject({ rotating: [], stuck: [] })
    expect(await db.select().from(schema.keyRotations)).toEqual([])
  })

  describe('while the account has no time paid', () => {
    function unpaidRotation(log: string[], whenPaid: () => Promise<void>) {
      let paid = false
      return {
        pay: () => (paid = true),
        rotation: new KeyRotation({
          db: () => db,
          engine,
          whenPaid,
          lock: async (walletId) => {
            log.push(`lock ${walletId}`)
            if (!paid) {
              throw new PaymentRequiredError('no time paid')
            }
            return LEASE
          },
          unlock: async (walletId) => {
            log.push(`unlock ${walletId}`)
          },
          retryDelay: 10,
          checkLock: async () => 'held',
        }),
      }
    }

    it('starts no rotation, and keeps nothing of it', async () => {
      await seed()
      loginAgain()
      await engine.start(USER)
      const old = getDomainKey(WALLET)
      const { rotation } = unpaidRotation([], async () => {})

      await expect(rotation.rotate(WALLET, [])).rejects.toThrow(
        PaymentRequiredError,
      )

      expect(getDomainKey(WALLET)).toEqual(old)
      expect(await db.select().from(schema.keyRotations)).toEqual([])
      expect(rotation.status).toMatchObject({ rotating: [], stuck: [] })
    })

    it('resumes a stored rotation once the account is paid again', async () => {
      await seed()
      await db.insert(schema.keyRotations).values({
        walletId: WALLET,
        domainKey: PRG(32),
        stage: 'locking',
        leaseId: null,
        keep: [],
        signingPublicKey: KEYS.sign.publicKey,
      })
      loginAgain()
      await engine.start(USER)
      const log: string[] = []
      let paidAgain!: () => void
      let waiting!: () => void
      const asked = new Promise<void>((resolve) => (waiting = resolve))
      const { rotation, pay } = unpaidRotation(log, () => {
        waiting()
        return new Promise((resolve) => (paidAgain = resolve))
      })

      await rotation.resume()
      await asked
      expect(log).toEqual([`lock ${WALLET}`])
      expect(await db.select().from(schema.keyRotations)).toHaveLength(1)

      pay()
      paidAgain()
      await until(() => rotation.status.rotating.length === 0)
      expect(log).toEqual([
        `lock ${WALLET}`,
        `lock ${WALLET}`,
        `unlock ${WALLET}`,
      ])
      expect(await db.select().from(schema.keyRotations)).toEqual([])
    })
  })

  describe('taken over from a lost device', () => {
    // the key the lost device rotated to. Nobody else holds it
    const LOST_KEY = PRG(32)

    async function sealedLost(table: ClientSyncTable, row: Row) {
      return {
        ...(await encode(table, row, WALLET, LOST_KEY)),
        syncedAt: new Date().toISOString(),
      }
    }

    // the server after the lost device re-encrypted part of WALLET, on top of `seed`
    async function seedLost() {
      const { kept } = await seed()
      // edited and re-encrypted by the lost device, so only its key opens this version
      const editedElsewhere = { ...kept, name: 'Edited', opTime: FEBRUARY }
      const lostOnly = account({ name: 'Lost', opTime: FEBRUARY })
      const inLost = record({ accountId: lostOnly.id, opTime: FEBRUARY })
      // not re-encrypted yet, and this device never downloaded it
      const oldOnly = account({ name: 'Old' })
      server.initial.set(`accounts:${WALLET}`, [
        await sealedLost(syncTables.accounts, editedElsewhere),
        await sealedLost(syncTables.accounts, lostOnly),
        await wire(syncTables.accounts, oldOnly),
      ])
      server.initial.set(`records:${WALLET}`, [
        await sealedLost(syncTables.records, inLost),
      ])
      server.initial.set(`wallets:${USER}`, [
        await sealedLost(syncTables.wallets, { ...home, opTime: FEBRUARY }),
      ])
      return { kept, lostOnly, inLost, oldOnly }
    }

    const sent = (id: string) =>
      server.stored.filter((r) => r.id === id).at(-1)!

    it('uploads what this device holds over every version the lost device stored, and deletes what only it could open', async () => {
      const { kept, lostOnly, inLost, oldOnly } = await seedLost()
      loginAgain()
      await engine.start(USER)
      const old = getDomainKey(WALLET)!
      const log: string[] = []
      const rotation = new KeyRotation({
        db: () => db,
        engine,
        whenPaid: async () => {},
        lock: async (walletId, takeOver) => {
          log.push(`lock ${walletId}${takeOver ? ' taking over' : ''}`)
          return LEASE
        },
        unlock: async (walletId) => {
          log.push(`unlock ${walletId}`)
        },
        retryDelay: 10,
        checkLock: async (walletId) => {
          log.push(`check ${walletId}`)
          return 'held'
        },
      })

      await rotation.takeOver(WALLET, [])

      const DOM_KEY_W = getDomainKey(WALLET)!
      expect(DOM_KEY_W).not.toEqual(old)
      expect(log).toEqual([`lock ${WALLET} taking over`, `unlock ${WALLET}`])
      const later = new Date(FEBRUARY.valueOf() + 1)
      expect(await decode(syncTables.accounts, sent(kept.id), WALLET)).toEqual({
        ...kept,
        opTime: later,
      })
      expect(await decode(syncTables.wallets, sent(WALLET))).toMatchObject({
        name: 'Home',
        opTime: later,
      })
      // a holder of the new key can open the deletions
      for (const [table, row] of [
        [syncTables.accounts, lostOnly],
        [syncTables.records, inLost],
      ] as const) {
        expect(await decode(table, sent(row.id), WALLET)).toMatchObject({
          id: row.id,
          deleted: true,
          opTime: later,
        })
      }
      expect(
        await decode(syncTables.accounts, sent(oldOnly.id), WALLET),
      ).toMatchObject({ name: 'Old', deleted: false })
      expect(await db.select().from(schema.syncUndecoded)).toEqual([])
    })

    it('resumes as a takeover after a restart', async () => {
      const { lostOnly } = await seedLost()
      await db.insert(schema.keyRotations).values({
        walletId: WALLET,
        domainKey: PRG(32),
        stage: 'locking',
        fromLocalCopy: true,
        keep: [],
        signingPublicKey: KEYS.sign.publicKey,
      })
      loginAgain()
      await engine.start(USER)
      const log: string[] = []
      const rotation = new KeyRotation({
        db: () => db,
        engine,
        whenPaid: async () => {},
        lock: async (walletId, takeOver) => {
          log.push(`lock ${walletId}${takeOver ? ' taking over' : ''}`)
          return LEASE
        },
        unlock: async (walletId) => {
          log.push(`unlock ${walletId}`)
        },
        retryDelay: 10,
        checkLock: async (walletId) => {
          log.push(`check ${walletId}`)
          return 'held'
        },
      })

      await rotation.resume()

      await until(() => rotation.status.rotating.length === 0)
      expect(log).toEqual([`lock ${WALLET} taking over`, `unlock ${WALLET}`])
      expect(sent(lostOnly.id).deleted).toBe(true)
    })

    it('starts over a takeover that another session took over in turn', async () => {
      await seed()
      await db.insert(schema.keyRotations).values({
        walletId: WALLET,
        domainKey: PRG(32),
        stage: 'reencrypting',
        leaseId: LEASE,
        fromLocalCopy: true,
        keep: [],
        signingPublicKey: KEYS.sign.publicKey,
      })
      loginAgain()
      await engine.start(USER)
      const log: string[] = []
      const rotation = new KeyRotation({
        db: () => db,
        engine,
        whenPaid: async () => {},
        lock: async (walletId, takeOver) => {
          log.push(`lock ${walletId}${takeOver ? ' taking over' : ''}`)
          return takeOver ? LEASE : null
        },
        unlock: async (walletId) => {
          log.push(`unlock ${walletId}`)
        },
        retryDelay: 10,
        checkLock: async (walletId) => {
          log.push(`check ${walletId}`)
          return 'held_elsewhere'
        },
      })
      await rotation.resume()
      await until(() => rotation.status.stuck.includes(WALLET))

      await rotation.takeOver(WALLET, [])

      expect(log).toEqual([
        `check ${WALLET}`,
        `lock ${WALLET} taking over`,
        `unlock ${WALLET}`,
      ])
      expect(await db.select().from(schema.keyRotations)).toEqual([])
    })
  })

  it('stops a running rotation once the flag shows another session took its lock over', async () => {
    await seed()
    // the rotation waits on this stream when another session takes the lock
    server.withheld.add(WALLET)
    loginAgain()
    await engine.start(USER)
    const log: string[] = []
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      whenPaid: async () => {},
      lock: async (walletId) => {
        log.push(`lock ${walletId}`)
        return LEASE
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
      checkLock: async (walletId) => {
        log.push(`check ${walletId}`)
        return 'held_elsewhere'
      },
    })

    const rotating = rotation.rotate(WALLET, [])
    await server.until(() =>
      server.opened(WALLET).some((s) => s.handshake.withDeleted && !s.closed),
    )
    // nothing of ours is refused, so the pushed flag is the only sign
    await server
      .current(USER)!
      .reply({ table: 'wallets', rows: [await walletWire(OTHER_LEASE)] })

    await expect(rotating).rejects.toThrow(/took over/)
    expect(log).toEqual([`lock ${WALLET}`, `check ${WALLET}`])
    expect(rotation.status).toMatchObject({ rotating: [], stuck: [] })
    expect(await db.select().from(schema.keyRotations)).toEqual([])
  })

  it('abandons a resumed rotation whose lock was released by another session', async () => {
    await seed()
    const key = getDomainKey(WALLET)
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'reencrypting',
      leaseId: LEASE,
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    loginAgain()
    await engine.start(USER)
    const log: string[] = []
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      whenPaid: async () => {},
      lock: async (walletId) => {
        log.push(`lock ${walletId}`)
        return LEASE
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
      checkLock: async (walletId) => {
        log.push(`check ${walletId}`)
        return 'free'
      },
    })

    await rotation.resume()

    await until(() => rotation.status.rotating.length === 0)
    expect(log).toEqual([`check ${WALLET}`])
    expect(await db.select().from(schema.keyRotations)).toEqual([])
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('abandons a rotation that took the lock before stopping, once another session took it over and released it', async () => {
    await seed()
    const key = getDomainKey(WALLET)
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      domainKey: PRG(32),
      stage: 'locking',
      leaseId: LEASE,
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    loginAgain()
    await engine.start(USER)
    const log: string[] = []
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      whenPaid: async () => {},
      lock: async (walletId) => {
        log.push(`lock ${walletId}`)
        return LEASE
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
      checkLock: async (walletId) => {
        log.push(`check ${walletId}`)
        return 'free'
      },
    })

    await rotation.resume()

    await until(() => rotation.status.rotating.length === 0)
    expect(log).toEqual([`check ${WALLET}`])
    expect(await db.select().from(schema.keyRotations)).toEqual([])
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('uploads what a rotation queued under the key of its grants, once another session took it over and released its lock', async () => {
    const { kept } = await seed()
    await db.insert(schema.keyRotations).values({
      walletId: WALLET,
      // only this device ever held it
      domainKey: PRG(32),
      stage: 'reencrypting',
      leaseId: LEASE,
      keep: [],
      signingPublicKey: KEYS.sign.publicKey,
    })
    await createLocalStore(db).requeueWallet(WALLET)
    // edited after the requeue, so last-write-wins keeps it over what the other session uploaded
    await db
      .update(schema.accounts)
      .set({ name: 'Edited' })
      .where(eq(schema.accounts.id, kept.id))
    server.releasedLocks.add(WALLET)
    loginAgain()
    await engine.start(USER)
    const log: string[] = []
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      whenPaid: async () => {},
      lock: async (walletId) => {
        log.push(`lock ${walletId}`)
        return LEASE
      },
      checkLock: async (walletId) => {
        log.push(`check ${walletId}`)
        return 'free'
      },
      unlock: async (walletId) => {
        log.push(`unlock ${walletId}`)
      },
      retryDelay: 10,
    })
    // the engine resumes sealing under the rotation's key before the rotation checks its lock
    await server.until(() =>
      server.log.some((entry) => entry.startsWith('refuse ')),
    )

    await rotation.resume()

    await server.until(() => server.stored.some((r) => r.id === kept.id))
    const sent = server.stored.filter((r) => r.id === kept.id).at(-1)!
    expect(await decode(syncTables.accounts, sent, WALLET)).toMatchObject({
      name: 'Edited',
    })
    expect(log).toEqual([`check ${WALLET}`])
  })

  it('leaves the rotating mark off a row sealed under the new key while the lock is released', async () => {
    const { kept } = await seed()
    loginAgain()
    await engine.start(USER)
    const storedKept = () => server.stored.filter((r) => r.id === kept.id)
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      whenPaid: async () => {},
      lock: async () => LEASE,
      checkLock: async () => 'held',
      unlock: async () => {
        server.releasedLocks.add(WALLET)
        const before = storedKept().length
        await db
          .update(schema.accounts)
          .set({ name: 'While unlocking' })
          .where(eq(schema.accounts.id, kept.id))
        await server.until(() => storedKept().length > before)
      },
      retryDelay: 10,
    })

    await rotation.rotate(WALLET, [])

    expect(
      await decode(syncTables.accounts, storedKept().at(-1)!, WALLET),
    ).toMatchObject({ name: 'While unlocking' })
  })

  it('keeps the rotating mark on the rows it seals after clearing its flag failed', async () => {
    const { kept } = await seed()
    loginAgain()
    await engine.start(USER)
    const rotation = new KeyRotation({
      db: () => db,
      engine,
      whenPaid: async () => {},
      lock: async () => LEASE,
      checkLock: async () => 'held',
      unlock: async () => {
        // the flag stays ours, until another session takes the rotation over and releases it
        server.releasedLocks.add(WALLET)
        throw new Error('offline')
      },
      retryDelay: 10,
    })
    await expect(rotation.rotate(WALLET, [])).rejects.toThrow('offline')
    const sends = () =>
      server.log.filter((entry) => entry === `send ${WALLET}`).length
    const before = sends()

    await db
      .update(schema.accounts)
      .set({ name: 'After unlocking failed' })
      .where(eq(schema.accounts.id, kept.id))

    await server.until(() => sends() > before)
    expect(server.log.at(-1)).toBe(`refuse ${WALLET}`)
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
      whenPaid: async () => {},
      lock: async () => {
        const [stored] = await db
          .select()
          .from(schema.walletGrants)
          .where(eq(schema.walletGrants.id, toPeer.id))
        deletedAtLock = stored!.deleted
        return LEASE
      },
      unlock: async () => {},
      retryDelay: 10,
      checkLock: async () => 'held',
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
      leaseId: LEASE,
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

    // `resume` returns without touching the rotation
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
    // the server sends the grant the rotation replaced, as a delayed replay would
    await server.current(USER)!.reply({
      table: 'wallet_grants_held',
      rows: [
        await wire(syncTables.wallet_grants_held, {
          ...own,
          opTime: DateTime.utc().plus({ seconds: 1 }).toJSDate(),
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
      leaseId: LEASE,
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
      leaseId: LEASE,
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
      whenPaid: async () => {},
      lock: async () => LEASE,
      unlock: async () => {
        throw new Error('another session is rotating this wallet')
      },
      retryDelay: 10,
      checkLock: async () => 'held',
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
        idKey: ID_KEY,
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
        idKey: ID_KEY,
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

describe('keeping the wallets once the account is gone', () => {
  /**
   * Store a wallet as received, with an account, a category and a record in it
   */
  async function receivedWallet(id: string, name: string, deleted = false) {
    const store = createLocalStore(db)
    await store.applyRemote(syncTables.wallets, [
      {
        id,
        name,
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
        opTime: JANUARY,
        deleted,
      },
    ])
    const cash = account({ walletId: id })
    const food: schema.Category = {
      id: crypto.randomUUID(),
      walletId: id,
      categoryId: null,
      name: 'Food',
      color: 'red',
      icon: 'food',
      key: null,
      opTime: JANUARY,
      deleted: false,
    }
    await store.applyRemote(syncTables.accounts, [cash])
    await store.applyRemote(syncTables.categories, [food])
    await store.applyRemote(syncTables.records, [
      record({ accountId: cash.id, categoryId: food.id }),
    ])
  }

  it('copies each wallet, import template and seen tip into ones of this device only, and forgets everything else the account synced', async () => {
    const SHARED = crypto.randomUUID()
    const DELETED = crypto.randomUUID()
    const UNOPENED = crypto.randomUUID()
    await receivedWallet(WALLET, 'Home')
    await receivedWallet(SHARED, 'Shared')
    await receivedWallet(DELETED, 'Gone', true)
    await createLocalStore(db).applyRemote(syncTables.wallet_grants_held, [
      grant(),
      peerGrant(SHARED, PRG(32)),
      grant({ walletId: DELETED }),
      peerGrant(UNOPENED, PRG(32)),
    ])
    await createLocalStore(db).applyRemote(syncTables.known_users, [
      knownPeer(),
    ])
    // a wallet created on this device and never claimed, or one whose grant hadn't arrived yet
    const local = await db
      .insert(schema.wallets)
      .values({
        id: crypto.randomUUID(),
        name: 'Local',
        currency: 'CHF',
        idKey: ID_KEY,
        created: JANUARY,
      })
      .returning()
    const [template] = await db
      .insert(schema.importTemplates)
      .values({
        ownerId: USER,
        signature: 'date|amount',
        mapping: {} as schema.ImportTemplate['mapping'],
        usedAt: JANUARY,
      })
      .returning()
    const [tip] = await db
      .insert(schema.seenTips)
      .values({ ownerId: USER, tip: 'statistics' })
      .returning()

    await detachFromAccount()

    const wallets = await db.select().from(schema.wallets)
    expect(wallets.map((w) => w.name).sort()).toEqual([
      'Home',
      'Local',
      'Shared',
    ])
    // a server id could clash with the claim of a later signup
    expect(wallets.map((w) => w.id)).not.toContain(WALLET)
    expect(wallets.map((w) => w.id)).not.toContain(SHARED)
    expect(wallets.map((w) => w.id)).not.toContain(local[0]!.id)
    const home = wallets.find((w) => w.name === 'Home')!
    const [copy] = await db
      .select()
      .from(schema.accounts)
      .where(eq(schema.accounts.walletId, home.id))
    expect(
      await db
        .select()
        .from(schema.records)
        .where(eq(schema.records.accountId, copy!.id)),
    ).toHaveLength(1)
    expect(await db.select().from(schema.walletGrants)).toEqual([])
    expect(await db.select().from(schema.knownUsers)).toEqual([])
    expect(await db.select().from(schema.keySources)).toEqual([])
    const [kept] = await db.select().from(schema.importTemplates)
    expect(kept).toMatchObject({ signature: 'date|amount', ownerId: null })
    expect(kept!.id).not.toBe(template!.id)
    const [keptTip] = await db.select().from(schema.seenTips)
    expect(keptTip).toMatchObject({ tip: 'statistics', ownerId: null })
    expect(keptTip!.id).not.toBe(tip!.id)
    // the copies wait for a new account to upload them
    expect(
      (await outbox()).filter(
        (row) => row.tableName === 'wallets' && row.rowId === home.id,
      ),
    ).toHaveLength(1)

    // another tab doing the same adds nothing
    await detachFromAccount()

    expect(await db.select().from(schema.wallets)).toHaveLength(3)

    loginAgain()
    await claimLocalData(USER)

    expect(await db.select().from(schema.walletGrants)).toHaveLength(3)
    expect(await db.select().from(schema.importTemplates)).toMatchObject([
      { signature: 'date|amount', ownerId: USER },
    ])
    expect(await db.select().from(schema.seenTips)).toMatchObject([
      { tip: 'statistics', ownerId: USER },
    ])
  })
})

describe('creating a wallet', () => {
  it('records the grant claiming a new wallet as its key source in the same write', async () => {
    const walletId = await createWallet(
      {
        name: 'Travel',
        currency: 'CHF',
        decimals: 2,
      },
      'personal',
    )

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
  describe('for a spreadsheet the user then cancels', () => {
    const create = async () => {
      const walletId = await createWallet(
        {
          name: 'Travel',
          currency: 'CHF',
          decimals: 2,
        },
        'personal',
      )
      const [held] = await db
        .select()
        .from(schema.walletGrants)
        .where(eq(schema.walletGrants.walletId, walletId))
      return { walletId, held }
    }
    const live = (walletId: string) =>
      db
        .select()
        .from(schema.wallets)
        .where(
          and(eq(schema.wallets.id, walletId), not(schema.wallets.deleted)),
        )

    it('deletes the wallet while it is still empty', async () => {
      const { walletId, held } = await create()

      expect(await deleteWalletIfEmpty(walletId, held)).toBe(true)
      expect(await live(walletId)).toEqual([])
    })

    it('keeps the wallet once another device added to it', async () => {
      const { walletId, held } = await create()
      await db.insert(schema.accounts).values({
        walletId,
        name: 'Cash',
        color: 'red',
        currency: 'CHF',
        rate: '1',
        created: JANUARY,
      })

      expect(await deleteWalletIfEmpty(walletId, held)).toBe(false)
      expect(await live(walletId)).toHaveLength(1)
    })
  })
})

describe('a wallet created while logged out', () => {
  it('is stored without a grant and claimed by the next session', async () => {
    await db.insert(schema.walletGrants).values(grant())
    await db.insert(schema.wallets).values({
      id: WALLET,
      name: 'Home',
      currency: 'CHF',
      idKey: ID_KEY,
      created: JANUARY,
    })
    await endSession()

    const offline = await createWallet(
      {
        name: 'Offline',
        currency: 'CHF',
        decimals: 2,
      },
      'personal',
    )

    expect(
      await db
        .select()
        .from(schema.walletGrants)
        .where(eq(schema.walletGrants.walletId, offline)),
    ).toEqual([])

    loginAgain()
    await claimLocalData(USER)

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

  it('is hard deleted', async () => {
    await endSession()
    const offline = await createWallet(
      {
        name: 'Offline',
        currency: 'CHF',
        decimals: 2,
      },
      'personal',
    )

    await deleteWallet(offline)

    expect(await db.select().from(schema.wallets)).toEqual([])
  })
})

describe('a demo wallet', () => {
  const demoRecords = (walletId: string) =>
    db
      .select({ id: schema.records.id })
      .from(schema.records)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.records.accountId),
      )
      .where(eq(schema.accounts.walletId, walletId))

  it('stays on this device, whatever the user writes in it', async () => {
    const demo = await createDemoWallet('personal', 'Demo')
    const [first] = await demoRecords(demo)
    await db
      .update(schema.records)
      .set({ description: 'Edited' })
      .where(eq(schema.records.id, first!.id))

    await engine.start(USER)
    engine.setDemand('test', [demo])
    await engine.idle()

    expect(await outbox()).toEqual([])
    expect(await db.select().from(schema.walletGrants)).toEqual([])
    expect(server.current(demo)).toBeUndefined()
    expect(engine.catchingUp(['records'], [demo])).toBe(false)
  })

  it('is not claimed by the session that opens after it was created', async () => {
    await endSession()
    await createDemoWallet('business', 'Demo')

    loginAgain()
    await claimLocalData(USER)

    expect(await db.select().from(schema.walletGrants)).toEqual([])
    expect(await outbox()).toEqual([])
  })

  it('exists once of each kind on a device', async () => {
    await createDemoWallet('personal', 'Demo')

    await expect(createDemoWallet('personal', 'Demo')).rejects.toThrow()
    await createDemoWallet('business', 'Demo')
  })

  it('leaves nothing behind once deleted, so it can be created again', async () => {
    const demo = await createDemoWallet('personal', 'Demo')

    await deleteWallet(demo)

    expect(await demoRecords(demo)).toEqual([])
    expect(await db.select().from(schema.demoWallets)).toEqual([])
    await createDemoWallet('personal', 'Demo')
  })

  it('is forgotten with everything else at logout', async () => {
    await createDemoWallet('personal', 'Demo')

    await engine.clear()

    expect(await db.select().from(schema.demoWallets)).toEqual([])
  })

  it('is not kept once the account is deleted', async () => {
    await createDemoWallet('personal', 'Demo')

    await detachFromAccount()

    expect(await db.select().from(schema.wallets)).toEqual([])
    expect(await db.select().from(schema.demoWallets)).toEqual([])
  })
})
