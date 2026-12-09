import type { WalletItem } from '~/lib/walletItem'
import { fromBase64, toBase64 } from '~/utils'

/**
 * Wallet of the home list, with what its row shows besides the item
 */
export interface HomeRow {
  item: WalletItem
  /**
   * Nickname of the user who shared the wallet. Undefined if not shared or unknown
   */
  issuerName: string | undefined
  /**
   * Whether the unverified issuer is a known user whose keys changed
   */
  unverifiedIssuerKnown: boolean
  /**
   * Whether this device keeps the wallet fully downloaded
   */
  keptOffline: boolean
}

const STORAGE_KEY = 'nt1:wallet:home'

interface Stored {
  build: string
  userId: string | null
  rows: HomeRow[]
}

/**
 * Store the rows of the home list, so the next boot shows them before the local database is ready
 *
 * We store each row as a fresh boot shows it before sync runs: without the placeholders of unopened wallets, and not stuck
 *
 * @param build Id of the app's build. A snapshot of another build is never read, because its rows may have another shape
 * @param userId User whose list it is. Null without an account
 */
export function saveHomeSnapshot(
  build: string,
  userId: string | null,
  rows: HomeRow[],
) {
  const stored: Stored = {
    build,
    userId,
    rows: rows
      .filter((row) => !row.item.unopened)
      .map((row) => ({ ...row, item: { ...row.item, stuck: false } })),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored, encode))
  } catch {
    // an older snapshot would show rows the list no longer has
    forgetHomeSnapshot()
  }
}

/**
 * Get the rows of the home list stored by `saveHomeSnapshot`
 *
 * @returns Undefined if there is none for this build and user
 */
export function readHomeSnapshot(
  build: string,
  userId: string | null,
): HomeRow[] | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const stored = raw ? (JSON.parse(raw, decode) as Stored) : undefined
    return stored?.build === build && stored.userId === userId
      ? stored.rows
      : undefined
  } catch {
    // a browser may refuse access
    return undefined
  }
}

/**
 * Delete the stored rows of the home list
 */
export function forgetHomeSnapshot() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // a browser may refuse access, and then nothing was stored
  }
}

// `this[key]` is the value before `toJSON`, which turns a date into a plain string
function encode(this: Record<string, unknown>, key: string, value: unknown) {
  const original = this[key]
  if (original instanceof Date) {
    return { $date: original.toISOString() }
  }
  if (original instanceof Uint8Array) {
    return { $bytes: toBase64(original) }
  }
  return value
}

function decode(_key: string, value: unknown) {
  if (value && typeof value === 'object') {
    if ('$date' in value) {
      return new Date(value.$date as string)
    }
    if ('$bytes' in value) {
      return fromBase64(value.$bytes as string)
    }
  }
  return value
}
