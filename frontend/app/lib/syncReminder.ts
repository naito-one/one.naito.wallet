import { DateTime } from 'luxon'
import { ref } from 'vue'

/**
 * When this device first held data without an account, in ms
 */
const FIRST_DATA_KEY = 'nt1:wallet:firstData'

/**
 * When the user last dismissed the reminder, in ms
 */
const SHOWN_KEY = 'nt1:wallet:syncReminderShown'

function read(key: string): number | null {
  // prerendering runs in Node. Reading Node's experimental localStorage prints a warning
  if (import.meta.server) {
    return null
  }
  try {
    return Number(localStorage.getItem(key)) || null
  } catch {
    // a browser may refuse access
    return null
  }
}

function persist(key: string, value: number | null) {
  try {
    if (value === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, String(value))
    }
  } catch {
    // the value still applies until a reload
  }
}

const firstData = ref(read(FIRST_DATA_KEY))
const shown = ref(read(SHOWN_KEY))

/**
 * Remember now as when this device first held data without an account, unless it already did
 */
export function recordFirstData() {
  if (firstData.value === null) {
    firstData.value = Date.now()
    persist(FIRST_DATA_KEY, firstData.value)
  }
}

/**
 * Returns true if we should remind the user that this device holds the only copy of their data
 *
 * Due 3 months after the first data, then every 12 months. After several missed due dates, one dismissal covers them all
 */
export function syncReminderDue(now = Date.now()): boolean {
  if (firstData.value === null) {
    return false
  }
  const first = DateTime.fromMillis(firstData.value)
  const dueDate = (year: number) => first.plus({ months: 3 + 12 * year })
  if (dueDate(0).toMillis() > now) {
    return false
  }
  let year = 0
  while (dueDate(year + 1).toMillis() <= now) {
    year += 1
  }
  return (shown.value ?? 0) < dueDate(year).toMillis()
}

export function dismissSyncReminder() {
  shown.value = Date.now()
  persist(SHOWN_KEY, shown.value)
}

/**
 * Forget both dates, so the device counts again from its next wallet. Called when a session starts, and on a start without an account when no wallet is left
 */
export function forgetSyncReminder() {
  firstData.value = null
  shown.value = null
  persist(FIRST_DATA_KEY, null)
  persist(SHOWN_KEY, null)
}

/**
 * Follow another tab recording data or dismissing the reminder
 */
export function onStorage(event: Pick<StorageEvent, 'key'>) {
  if (event.key === FIRST_DATA_KEY || event.key === null) {
    firstData.value = read(FIRST_DATA_KEY)
  }
  if (event.key === SHOWN_KEY || event.key === null) {
    shown.value = read(SHOWN_KEY)
  }
}
