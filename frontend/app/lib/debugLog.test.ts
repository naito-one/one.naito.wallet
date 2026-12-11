import { DateTime } from 'luxon'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => {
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
  return items
})

const NEXT_MONTH = DateTime.utc().plus({ months: 1 }).toISO()
const YESTERDAY = DateTime.utc().minus({ days: 1 }).toISO()

const uninstalls: (() => void)[] = []

/**
 * Load the module again and install it, as a new page load does
 */
async function pageLoad() {
  vi.resetModules()
  const log = await import('./debugLog')
  uninstalls.push(log.installDebugLog())
  return log
}

/**
 * Move the clock on, so entries and page loads have an order
 */
function later() {
  vi.setSystemTime(Date.now() + 1000)
}

function stored(): string[] {
  return [...storage.keys()]
}

beforeEach(() => {
  storage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
})

afterEach(() => {
  vi.useRealTimers()
  uninstalls
    .splice(0)
    .reverse()
    .forEach((uninstall) => uninstall())
})

describe('the debug log', () => {
  it('keeps entries from before the server confirms the open beta, and stores them once it does', async () => {
    const log = await pageLoad()
    log.record('boot', 'started')

    log.setOpenBetaEnd(NEXT_MONTH)
    log.flushDebugLog()

    const next = await pageLoad()
    expect(next.openBetaEnd.value).toBe(NEXT_MONTH)
    expect(next.readDebugLog().map((entry) => entry.text)).toEqual(['started'])
  })

  it('records nothing outside the open beta, and deletes what it stored', async () => {
    const log = await pageLoad()
    log.setOpenBetaEnd(NEXT_MONTH)
    log.record('boot', 'started')
    log.flushDebugLog()

    log.setOpenBetaEnd(null)
    log.record('boot', 'after the beta')

    expect(log.readDebugLog()).toEqual([])
    expect(stored()).toEqual([])
  })

  it('deletes the log and the end date once the stored end date passed', async () => {
    const log = await pageLoad()
    log.setOpenBetaEnd(NEXT_MONTH)
    log.record('boot', 'started')
    log.flushDebugLog()
    storage.set('nt1:wallet:openBetaEnd', YESTERDAY)

    const next = await pageLoad()
    next.record('boot', 'after the beta')

    expect(next.openBetaEnd.value).toBeNull()
    expect(next.readDebugLog()).toEqual([])
    expect(stored()).toEqual([])
  })

  it("merges the entries of every page load, without one overwriting another's", async () => {
    const first = await pageLoad()
    first.setOpenBetaEnd(NEXT_MONTH)
    first.record('boot', 'first tab')
    later()
    const second = await pageLoad()
    second.record('boot', 'second tab')
    later()
    first.record('page', 'first tab again')
    first.flushDebugLog()
    second.flushDebugLog()

    expect(second.readDebugLog().map((entry) => entry.text)).toEqual([
      'first tab',
      'second tab',
      'first tab again',
    ])
  })

  it('keeps the last 20 page loads', async () => {
    for (let i = 0; i < 25; i++) {
      later()
      const log = await pageLoad()
      log.setOpenBetaEnd(NEXT_MONTH)
      log.record('boot', `load ${i}`)
      log.flushDebugLog()
    }

    const texts = (await pageLoad()).readDebugLog().map((entry) => entry.text)
    expect(texts).toHaveLength(20)
    expect(texts.at(-1)).toBe('load 24')
  })

  it('forgets the entries another tab recorded, once the user logs out', async () => {
    const other = await pageLoad()
    other.setOpenBetaEnd(NEXT_MONTH)
    other.claimDebugLog('first user')
    other.record('boot', 'first user, other tab')
    const log = await pageLoad()
    log.claimDebugLog('first user')

    log.forgetDebugLog()
    log.claimDebugLog('second user')
    other.record('error', 'first user, other tab again')
    other.flushDebugLog()

    expect(log.readDebugLog()).toEqual([])
  })

  it("forgets the previous user's entries when another user logs in", async () => {
    const log = await pageLoad()
    log.setOpenBetaEnd(NEXT_MONTH)
    log.claimDebugLog('first user')
    log.record('boot', 'first user')
    log.flushDebugLog()

    log.claimDebugLog('second user')
    log.record('page', 'second user')

    expect(log.readDebugLog().map((entry) => entry.text)).toEqual([
      'second user',
    ])
  })

  it('forgets the entries on logout, but keeps recording during the open beta', async () => {
    const log = await pageLoad()
    log.setOpenBetaEnd(NEXT_MONTH)
    log.record('boot', 'first user')
    log.flushDebugLog()

    log.forgetDebugLog()
    log.record('page', 'second user')
    log.flushDebugLog()

    expect(
      (await pageLoad()).readDebugLog().map((entry) => entry.text),
    ).toEqual(['second user'])
  })
})
