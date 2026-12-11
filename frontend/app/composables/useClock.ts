import { onScopeDispose, shallowRef } from 'vue'
import { Duration } from 'luxon'

/**
 * Clock tick in milliseconds
 */
// planned occurrences and deposit due days change at a minute's resolution at best
const TICK = Duration.fromObject({ minutes: 1 }).toMillis()

/**
 * Current time, updated every `TICK`, so what depends on it changes on its own
 */
// VueUse's `useNow` has no interval option, only `requestAnimationFrame`
export default function useClock() {
  const now = shallowRef(new Date())
  const timer = setInterval(() => (now.value = new Date()), TICK)
  onScopeDispose(() => clearInterval(timer))
  return now
}
