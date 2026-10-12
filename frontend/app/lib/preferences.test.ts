import { beforeEach, describe, expect, it, vi } from 'vitest'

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

/**
 * Import preferences again, like a new tab reading the storage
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
  })

  it('stores what it is given and reads it back in the next tab', async () => {
    const { preferences, setPreferences } = await freshTab()
    setPreferences({ hideAmounts: true })

    expect(preferences.value.hideAmounts).toBe(true)
    expect(storage.items.size).toBe(1)
    expect((await freshTab()).preferences.value.hideAmounts).toBe(true)
  })

  it('falls back to the defaults when the stored value is not settings', async () => {
    storage.items.set(KEY, 'not json')

    expect((await freshTab()).preferences.value.hideAmounts).toBe(false)
  })

  it('falls back to the default of a setting stored with the wrong type', async () => {
    storage.items.set(KEY, JSON.stringify({ hideAmounts: 'yes' }))

    expect((await freshTab()).preferences.value.hideAmounts).toBe(false)
  })

  it('fills in a setting missing from the stored settings', async () => {
    // settings stored before a new setting was added
    storage.items.set(KEY, JSON.stringify({}))

    expect((await freshTab()).preferences.value.hideAmounts).toBe(false)
  })

  it('starts on the defaults when the storage cannot be read', async () => {
    storage.break(true)

    expect((await freshTab()).preferences.value.hideAmounts).toBe(false)
  })

  it('keeps a setting in memory when the storage refuses to store it', async () => {
    // like a private window. Losing the setting on reload is better than an unresponsive toggle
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
