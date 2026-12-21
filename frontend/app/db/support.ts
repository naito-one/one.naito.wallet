import { shallowRef } from 'vue'

/**
 * Set while a boot of the database on a 32-bit renderer hasn't finished its first write to disk. If it is still set at the next start, the renderer crashed
 */
const BOOTING_KEY = 'nt1:db:booting'

/**
 * Set once a boot on this 32-bit renderer finished its first write to disk, so the next starts don't warn
 */
const PROVEN_KEY = 'nt1:db:proven'

/**
 * Why the database waits for the user before it opens: `warning` before a first try on a 32-bit renderer, `crashed` after a boot that never finished. Undefined while nothing waits
 */
export const unsupported = shallowRef<'warning' | 'crashed'>()

/**
 * Decision of this page load, made at its first open
 */
let allowed: Promise<void> | undefined

/**
 * Resolves `allowed` once the user tries
 */
let allow = () => {}

/**
 * Returns true if the page runs in a 32-bit renderer. PGlite can fill its address space until it crashes
 *
 * 32-bit V8 refuses a resizable ArrayBuffer of 2 GB or more. A browser without resizable ArrayBuffers ignores the option, so the check passes there
 */
function is32BitRenderer(): boolean {
  try {
    new ArrayBuffer(0, { maxByteLength: 2 ** 31 })
    return false
  } catch {
    return true
  }
}

/**
 * Resolves once the database may open. Asks the user at most once per page load
 */
export function allowOpening(): Promise<void> {
  allowed ??= decide()
  return allowed
}

async function decide() {
  if (!is32BitRenderer()) {
    return
  }
  if (localStorage.getItem(BOOTING_KEY) !== null) {
    localStorage.removeItem(PROVEN_KEY)
    await askUser('crashed')
  } else if (localStorage.getItem(PROVEN_KEY) === null) {
    await askUser('warning')
  }
}

function askUser(reason: 'warning' | 'crashed') {
  unsupported.value = reason
  return new Promise<void>((resolve) => {
    allow = resolve
  })
}

/**
 * Open the database despite the warning
 */
export function tryOpening() {
  unsupported.value = undefined
  allow()
}

/**
 * Record that this tab's worker started loading the database. Only the leader tab's worker does, so another tab can't leave a boot unfinished
 */
export function markBooting() {
  if (is32BitRenderer()) {
    localStorage.setItem(BOOTING_KEY, '1')
  }
}

/**
 * Record that the boot finished its first write to disk. Does nothing on a 64-bit renderer, since `markBooting` never sets `BOOTING_KEY` there
 */
export function markBooted() {
  if (localStorage.getItem(BOOTING_KEY) === null) {
    return
  }
  localStorage.removeItem(BOOTING_KEY)
  localStorage.setItem(PROVEN_KEY, '1')
}
