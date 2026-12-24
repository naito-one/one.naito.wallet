import * as z from 'zod'
import { ref, type Ref } from 'vue'

/**
 * Locales the user can pick to format numbers. The `default` option follows the interface language instead
 */
export const NUMBER_LOCALES = ['en-US', 'fr-FR', 'de-CH', 'de-DE'] as const

/**
 * Settings of this device, stored in `localStorage`
 *
 * Never synced and never encrypted, because they hold no wallet data
 */
export interface Preferences {
  /**
   * True if every amount is masked
   */
  hideAmounts: boolean
  /**
   * Locale that formats numbers, or `default` to follow the interface language
   */
  numberLocale: 'default' | (typeof NUMBER_LOCALES)[number]
  /**
   * Codes of the unreviewed locales whose translation notice was already shown
   */
  translationNoticeShown: string[]
  /**
   * True if the share page offers API keys, once the user read what they risk
   */
  apiAccess: boolean
}

const STORAGE_KEY = 'nt1:wallet:preferences'

// stored values may come from an older version, or from anything else writing the key
const schema = z.object({
  hideAmounts: z.boolean().default(false),
  numberLocale: z.enum(['default', ...NUMBER_LOCALES]).default('default'),
  translationNoticeShown: z.array(z.string()).default([]),
  apiAccess: z.boolean().default(false),
})

function defaults(): Preferences {
  return {
    hideAmounts: false,
    numberLocale: 'default',
    translationNoticeShown: [],
    apiAccess: false,
  }
}

function read(): Preferences {
  // prerendering runs in Node. Reading Node's experimental localStorage prints a warning
  if (import.meta.server) {
    return defaults()
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) {
      return defaults()
    }
    const parsed = schema.safeParse(JSON.parse(stored))
    // if any setting is invalid, we fall back to the defaults for all of them
    return parsed.success ? parsed.data : defaults()
  } catch {
    // a browser may refuse access
    return defaults()
  }
}

function persist(value: Preferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // the settings still apply until a reload, even if storing them failed
  }
}

const current = ref<Preferences>(read())

/**
 * Settings of this device. Survive a reload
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
 * Go back to the defaults and forget the stored settings. Called when the session ends, so the next user of the device starts on the defaults
 */
export function resetPreferences() {
  current.value = defaults()
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // the defaults still apply until a reload
  }
}

/**
 * Follow changes another tab made to the stored settings
 */
export function onStorage(event: Pick<StorageEvent, 'key' | 'newValue'>) {
  if (event.key !== STORAGE_KEY) {
    return
  }
  current.value = read()
}
