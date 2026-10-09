import * as z from 'zod'
import { ref, type Ref } from 'vue'

/**
 * Settings that belong to the device rather than to the data
 *
 * They are never synchronised and never encrypted, because they hold nothing of the user's wallets. Hiding amounts is a choice about this screen, in this room, so another device has no reason to follow it (docs/decisions.md)
 */
export interface Preferences {
  /**
   * Whether every amount is masked wherever it is shown
   */
  hideAmounts: boolean
}

const STORAGE_KEY = 'nt1:wallet:preferences'

// what a device wrote is not to be trusted: an older version stored fewer settings, and nothing stops anything else writing under the key
const schema = z.object({
  hideAmounts: z.boolean().default(false),
})

function defaults(): Preferences {
  return { hideAmounts: false }
}

function read(): Preferences {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) {
      return defaults()
    }
    const parsed = schema.safeParse(JSON.parse(stored))
    // a setting stored with the wrong type is one we cannot act on, so the whole lot goes back to the defaults rather than being half honoured
    return parsed.success ? parsed.data : defaults()
  } catch {
    // no storage outside a browser, and a browser may refuse it
    return defaults()
  }
}

function persist(value: Preferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // a device that refuses to store them still follows them until it is reloaded, which is better than a control that does not answer
  }
}

const current = ref<Preferences>(read())

/**
 * The device's settings, which survive a reload
 */
export const preferences: Readonly<Ref<Preferences>> = current

/**
 * Change some of the settings and store the result
 */
export function setPreferences(patch: Partial<Preferences>) {
  const next = { ...current.value, ...patch }
  current.value = next
  persist(next)
}

/**
 * Follow what another tab of the same browser did to the stored settings
 *
 * Every tab shares one device, so a setting about this screen is the same question in all of them
 */
export function onStorage(event: Pick<StorageEvent, 'key' | 'newValue'>) {
  if (event.key !== STORAGE_KEY) {
    return
  }
  current.value = read()
}
