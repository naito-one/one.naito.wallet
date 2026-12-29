import { shallowRef } from 'vue'

/**
 * Set while a boot of the database on a 32-bit renderer hasn't finished its first write to disk. Still set at the next start, it means the renderer crashed or the user closed the app during the boot
 */
const BOOTING_KEY = 'nt1:db:booting'

/**
 * True while the database waits for the user to try again after a boot that never finished
 */
export const crashed = shallowRef(false)

/**
 * Decision of this page load, made at its first open
 */
let allowed: Promise<void> | undefined

/**
 * Resolves `allowed` once the user tries again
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
  if (localStorage.getItem(BOOTING_KEY) === null) {
    return
  }
  crashed.value = true
  await new Promise<void>((resolve) => {
    allow = resolve
  })
}

/**
 * Open the database after a boot that never finished
 */
export function tryOpening() {
  crashed.value = false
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
 * Record that the boot finished its first write to disk
 */
export function markBooted() {
  localStorage.removeItem(BOOTING_KEY)
}
