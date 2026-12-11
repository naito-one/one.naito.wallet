import { DateTime } from 'luxon'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import * as schema from '~/db/schema'
import type { LocalDb } from '~/db/database'
import { installDebugLog, setOpenBetaEnd } from './debugLog'
import { buildDebugReport } from './debugReport'
import { requestFetch } from './getRequestClient'

vi.hoisted(() => {
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
    key: (index: number) => [...items.keys()][index] ?? null,
    get length() {
      return items.size
    },
  })
})

// stands for anything the user typed: a name, a note, an amount, a username
const CANARY = 'Canary1234'

const WALLET_ID = crypto.randomUUID()
const USER_ID = crypto.randomUUID()

function wallet(id: string) {
  return {
    id,
    name: CANARY,
    currency: CANARY,
    idKey: new Uint8Array(16),
    created: new Date(),
  }
}

/**
 * Stands for any query: every step of it chains, and it never answers
 */
const hanging: unknown = new Proxy(function () {}, {
  get: (_, key) => (key === 'then' ? () => {} : () => hanging),
  apply: () => hanging,
})

let test: TestDatabase
let uninstall: () => void

beforeAll(async () => {
  test = await createTestDatabase()
  uninstall = installDebugLog()
  setOpenBetaEnd(DateTime.utc().plus({ months: 1 }).toISO())
})

afterAll(async () => {
  uninstall()
  await test.close()
})

describe('the debug report', () => {
  it('holds what went wrong and the shape of the data, but nothing the user typed', async () => {
    await test.db.insert(schema.wallets).values(wallet(WALLET_ID))
    // a failed query whose params and Postgres message both carry what the user typed
    const failed = await test.db
      .insert(schema.wallets)
      .values(wallet(CANARY))
      .catch((err: unknown) => err)
    console.error('Failed to save the wallet', failed)
    console.warn('Skipping a row', { name: CANARY })
    // a payload opened with the wrong key: V8 quotes part of the text in the error
    try {
      JSON.parse(`x{"name":"${CANARY}"}`)
    } catch (err) {
      console.warn('Keeping a row until it can be opened', err)
    }
    await requestFetch(`http://localhost:1/api/users/${CANARY}/salt`).catch(
      () => {},
    )

    const report = JSON.stringify(
      await buildDebugReport({
        db: test.db,
        appVersion: '1.2.3',
        userId: USER_ID,
        account: null,
      }),
    )

    expect(report).not.toContain(CANARY)
    expect(report).toContain('Failed to save the wallet')
    // the Postgres code of invalid_text_representation
    expect(report).toContain('22P02')
    expect(report).toContain('/api/users/:username/salt')
    expect(report).toContain(WALLET_ID)
  })

  it('still comes out when the local database never answers', async () => {
    vi.useFakeTimers()
    const hung = hanging as LocalDb

    const pending = buildDebugReport({
      db: hung,
      appVersion: '1.2.3',
      userId: USER_ID,
      account: null,
    })
    await vi.runAllTimersAsync()
    const report = await pending
    vi.useRealTimers()

    expect(report.database).toEqual({ error: expect.any(String) })
    expect(report.log.length).toBeGreaterThan(0)
  })
})
