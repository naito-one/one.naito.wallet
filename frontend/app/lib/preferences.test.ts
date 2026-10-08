import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Runs the real preferences against an in-memory `localStorage`
 */

// Node has no localStorage, and preferences.ts reads it on import
const storage = vi.hoisted(() => {
  const items = new Map<string, string>()
  let broken = false
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => {
      if (broken) {
        throw new Error('storage is blocked')
      }
      return items.get(key) ?? null
    },
    setItem: (key: string, value: string) => {
      if (broken) {
        throw new Error('storage is blocked')
      }
      items.set(key, value)
    },
    removeItem: (key: string) => items.delete(key),
  })
  return {
    items,
    break: (value: boolean) => {
      broken = value
    },
  }
})

const KEY = 'nt1:wallet:preferences'
const WALLET = '00000000-0000-4000-8000-000000000001'

/**
 * A tab starting up now, which reads whatever is in storage
 */
async function freshTab() {
  vi.resetModules()
  return import('./preferences')
}

beforeEach(() => {
  storage.items.clear()
  storage.break(false)
})

describe('preferences', () => {
  it('starts on the defaults when the device has stored none', async () => {
    const { preferences } = await freshTab()

    expect(preferences.value.hideAmounts).toBe(false)
    expect(preferences.value.accountOrder).toEqual({})
  })

  it('stores what it is given and reads it back in the next tab', async () => {
    const { preferences, setPreferences } = await freshTab()
    setPreferences({ hideAmounts: true })

    expect(preferences.value.hideAmounts).toBe(true)
    expect(storage.items.size).toBe(1)
    expect((await freshTab()).preferences.value.hideAmounts).toBe(true)
  })

  it('leaves the settings it was not given alone', async () => {
    const { preferences, setPreferences } = await freshTab()
    setPreferences({ accountOrder: { [WALLET]: ['a', 'b'] } })
    setPreferences({ hideAmounts: true })

    expect(preferences.value.accountOrder).toEqual({ [WALLET]: ['a', 'b'] })
    expect(preferences.value.hideAmounts).toBe(true)
  })

  it('falls back to the defaults on a stored value that is not settings at all', async () => {
    storage.items.set(KEY, 'not json')

    expect((await freshTab()).preferences.value.hideAmounts).toBe(false)
  })

  it('falls back to the defaults on a setting stored with the wrong type', async () => {
    storage.items.set(
      KEY,
      JSON.stringify({ hideAmounts: 'yes', accountOrder: { [WALLET]: 'a' } }),
    )
    const { preferences } = await freshTab()

    expect(preferences.value.hideAmounts).toBe(false)
    expect(preferences.value.accountOrder).toEqual({})
  })

  it('fills in a setting a stored version did not have', async () => {
    // a device that stored its settings before a later version added one
    storage.items.set(KEY, JSON.stringify({ hideAmounts: true }))
    const { preferences } = await freshTab()

    expect(preferences.value.hideAmounts).toBe(true)
    expect(preferences.value.accountOrder).toEqual({})
  })

  it('starts on the defaults when the device refuses to be read', async () => {
    storage.break(true)

    expect((await freshTab()).preferences.value.hideAmounts).toBe(false)
  })

  it('still follows a setting the device refuses to store', async () => {
    // a private window loses the setting on reload, which is better than the toggle not answering at all
    const { preferences, setPreferences } = await freshTab()
    storage.break(true)
    setPreferences({ hideAmounts: true })

    expect(preferences.value.hideAmounts).toBe(true)
  })
})

describe('onStorage', () => {
  it('follows a setting another tab of the same browser changed', async () => {
    const { preferences, onStorage } = await freshTab()
    storage.items.set(KEY, JSON.stringify({ hideAmounts: true }))
    onStorage({ key: KEY, newValue: storage.items.get(KEY)! })

    expect(preferences.value.hideAmounts).toBe(true)
  })

  it('goes back to the defaults when another tab cleared the settings', async () => {
    const { preferences, setPreferences, onStorage } = await freshTab()
    setPreferences({ hideAmounts: true })
    storage.items.delete(KEY)
    onStorage({ key: KEY, newValue: null })

    expect(preferences.value.hideAmounts).toBe(false)
  })

  it('ignores what another tab wrote under any other key', async () => {
    const { preferences, setPreferences, onStorage } = await freshTab()
    setPreferences({ hideAmounts: true })
    onStorage({ key: 'nt1:wallet:session', newValue: null })

    expect(preferences.value.hideAmounts).toBe(true)
  })
})
