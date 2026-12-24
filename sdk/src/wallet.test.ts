import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { live } from '@electric-sql/pglite/live'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import {
  createApiKey,
  deriveApiKeySecrets,
  wrapForApiKey,
} from '~/lib/crypto/apiKey'
import { PRG } from '~/lib/crypto/primitives'
import { clearDomainKeys, getDomainKey, setDomainKey } from '~/lib/keyring'
import { toMoney } from '~/lib/money'
import { insertRecord } from '~/lib/records'
import { decode, encode } from '~/sync/codec'
import { syncTables, type Row } from '~/sync/registry'
import { FakeServer, until } from '~/sync/testing'
import { toBase64 } from '~/utils'
import type { apiKeys } from './client'
import { openWalletWith, type Wallet, type WalletOptions } from './wallet'

// runs the SDK against an in-memory PGlite and the app's fake sync server. Only `GET /api/api-keys/current` is faked here

const USER = '11111111-1111-4111-8111-111111111111'
const WALLET = '22222222-2222-4222-8222-222222222222'
const KEY_ID = '33333333-3333-4333-8333-333333333333'
const JANUARY = new Date('2026-01-01T00:00:00.000Z')
const MARCH = new Date('2026-03-01T00:00:00.000Z')

let server: FakeServer
let API_KEY: string
let DOM_KEY_W: Uint8Array
// what `current` answers, read on each call
let reached: string[]
let currentCalls: number
let opened: Wallet[]

function walletRow(): schema.Wallet {
  return {
    id: WALLET,
    name: 'Household',
    currency: 'CHF',
    rate: '1',
    decimals: 2,
    idKey: new Uint8Array(32),
    created: JANUARY,
    opTime: JANUARY,
    deleted: false,
  }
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
 * Seal `rows` of a wallet table under the wallet's domain key, as the owner's app uploaded them
 */
async function sealed(
  table: (typeof syncTables)[keyof typeof syncTables],
  rows: Row[],
): Promise<Row[]> {
  setDomainKey(WALLET, DOM_KEY_W)
  try {
    return await Promise.all(rows.map((row) => encode(table, row, WALLET)))
  } finally {
    clearDomainKeys()
  }
}

async function current(): Promise<apiKeys.CurrentResponse> {
  currentCalls++
  const { K_wrap } = deriveApiKeySecrets(API_KEY)
  const [wallet] = await sealed(syncTables.wallets, [walletRow()])
  return {
    userId: USER,
    keyId: KEY_ID,
    wallets: reached.map((walletId) => ({
      walletId,
      encDomainKey: toBase64(
        wrapForApiKey(K_wrap, DOM_KEY_W, walletId, KEY_ID),
      ),
      accessLevel: 'write',
      wallet: wallet!,
    })),
  }
}

async function open(options: Partial<WalletOptions> = {}): Promise<Wallet> {
  const wallet = await openWalletWith(
    { apiKey: API_KEY, ...options },
    { current, open: server.open, retryDelay: 10 },
  )
  opened.push(wallet)
  return wallet
}

beforeEach(() => {
  server = new FakeServer()
  API_KEY = createApiKey()
  DOM_KEY_W = PRG(32)
  reached = [WALLET]
  currentCalls = 0
  opened = []
})

afterEach(async () => {
  await Promise.all(opened.map((wallet) => wallet.close()))
})

describe('openWallet', () => {
  it('downloads every row of the wallets the key reaches, in plaintext', async () => {
    const cash = account()
    server.initial.set(
      `accounts:${WALLET}`,
      await sealed(syncTables.accounts, [cash]),
    )

    const w = await open()
    await w.synced()

    const accounts = await w.db.select().from(w.schema.accounts)
    expect(accounts.map((a) => a.name)).toEqual(['Cash'])
    const [wallet] = await w.db.select().from(w.schema.wallets)
    expect(wallet?.name).toBe('Household')
  })

  it("uploads a row written through the app's functions, sealed under the wallet's key", async () => {
    const cash = account()
    server.initial.set(
      `accounts:${WALLET}`,
      await sealed(syncTables.accounts, [cash]),
    )
    const w = await open()
    await w.synced()

    const id = await w.db.transaction((tx) =>
      insertRecord(tx, {
        accountId: cash.id,
        categoryId: crypto.randomUUID(),
        labelIds: [],
        value: toMoney('-12.5'),
        payee: 'Bakery',
        description: null,
        datetime: MARCH,
      }),
    )
    await server.until(() => server.stored.some((row) => row.id === id))

    const wire = server.stored.find((row) => row.id === id)!
    expect(JSON.stringify(wire)).not.toContain('Bakery')
    setDomainKey(WALLET, DOM_KEY_W)
    const record = await decode(syncTables.records, wire, WALLET)
    clearDomainKeys()
    expect(record.payee).toBe('Bakery')
    await w.idle()
    expect(w.status.pending).toBe(0)
  })

  it('reports a wallet the key no longer reaches as lost, and stops waiting for it', async () => {
    server.refused.add(WALLET)
    const w = await open()
    reached = []

    await until(() => w.status.lost.includes(WALLET))
    await w.synced()
  })

  it('resumes from the cursors of an earlier run', async () => {
    server.watermark = MARCH
    const first = await open()
    await first.synced()
    const cursors = await first.cursors()
    expect(cursors[`accounts:${WALLET}`]).toBe(MARCH.toISOString())
    await first.close()

    const second = await open({ mode: { since: cursors } })
    await second.synced()

    const stream = server.streams.at(-1)!
    expect(JSON.parse(stream.handshake.cursors!).accounts).toBe(
      MARCH.toISOString(),
    )
  })

  it("keeps its tables in the wallet schema of a database the program hands it, and leaves the program's tables alone", async () => {
    const pg = await PGlite.create({ extensions: { live } })
    await pg.exec(
      "CREATE TABLE notes (id int PRIMARY KEY, text text); INSERT INTO notes VALUES (1, 'kept')",
    )
    server.initial.set(
      `accounts:${WALLET}`,
      await sealed(syncTables.accounts, [account()]),
    )

    const w = await open({ pg })
    await w.synced()
    await w.close()

    const { rows } = await pg.query<{ count: number }>(
      'SELECT count(*)::int AS count FROM wallet.accounts',
    )
    expect(rows[0]?.count).toBe(1)
    const notes = await pg.query<{ text: string }>('SELECT text FROM notes')
    expect(notes.rows).toEqual([{ text: 'kept' }])
    await pg.close()
  })

  it('opens one wallet at a time per process, and forgets its keys once closed', async () => {
    const w = await open()
    await expect(open()).rejects.toThrow(/already open/)
    await w.synced()
    expect(getDomainKey(WALLET)).toBeDefined()

    await w.close()

    expect(getDomainKey(WALLET)).toBeUndefined()
    await (await open()).close()
  })

  it('refuses a string that is not an API key before calling the server', async () => {
    await expect(open({ apiKey: 'nt1_short' })).rejects.toThrow(
      /Not an API key/,
    )
    expect(currentCalls).toBe(0)
  })

  it('refuses to resume from cursors into a database that keeps its own', async () => {
    const pg = await PGlite.create({ extensions: { live } })
    await expect(open({ pg, mode: { since: {} } })).rejects.toThrow(
      /can't be combined with `pg`/,
    )
    expect(currentCalls).toBe(0)
    await pg.close()
  })
})

describe('package', () => {
  const read = (path: string) =>
    readFileSync(new URL(path, import.meta.url), 'utf8')

  /**
   * Get the version of `name` the app's lockfile installs
   */
  function appVersion(name: string): string | undefined {
    const escaped = name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
    return read('../../frontend/pnpm-lock.yaml').match(
      new RegExp(
        `\\n {6}'?${escaped}'?:\\n {8}specifier: .*\\n {8}version: ([^(\\n]+)`,
      ),
    )?.[1]
  }

  // a program installing the SDK gets no lockfile, so a range would install versions the app never ran
  it('pins every dependency it ships to the version the app runs', () => {
    const { dependencies } = JSON.parse(read('../package.json'))
    for (const [name, version] of Object.entries(dependencies)) {
      expect(`${name}@${version}`).toBe(`${name}@${appVersion(name)}`)
    }
  })

  it('builds and tests with the same tools as the app', () => {
    const { devDependencies } = JSON.parse(read('../package.json'))
    const app = JSON.parse(read('../../frontend/package.json'))
    const appVersions = { ...app.devDependencies, ...app.dependencies }
    for (const [name, version] of Object.entries(devDependencies)) {
      if (name in appVersions) {
        expect(`${name}@${version}`).toBe(`${name}@${appVersions[name]}`)
      }
    }
  })
})
