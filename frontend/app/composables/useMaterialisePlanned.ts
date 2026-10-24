import { eq, getTableColumns } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { materialisePlanned, nextDue, validatesItself } from '~/lib/planned'

/**
 * How long before an occurrence comes due we set the exact timer. A long timer drifts, so we wake up early and set a short one
 */
const LEAD = 60_000

/**
 * Longest timer we set, so a timer paused while the device slept is late by at most this much
 */
const LONGEST_SLEEP = 3_600_000

/**
 * Write the records of every due occurrence of the planned payments that validate themselves, again whenever those payments change or one of their occurrences comes due
 *
 * We wait for the first sync, so we see the records other devices already wrote for an occurrence
 *
 * The page has to declare the `accounts`, `planned`, `planned_labels`, `planned_entries` and `records` streams in its route meta
 *
 * @returns True once we wrote the due occurrences of the current wallet
 */
export default function useMaterialisePlanned(
  walletId: MaybeRefOrGetter<string>,
) {
  const id = toRef(walletId)
  const { t } = useI18n()
  const failed = useErrorToast()

  const query = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.planned))
        .from(schema.planned)
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.planned.accountId),
        )
        .where(validatesItself(id.value)),
    schema.planned.id,
  )
  const loading = useFirstSync(
    ['accounts', 'planned', 'planned_labels', 'planned_entries', 'records'],
    query,
  )

  /**
   * Id of the wallet whose due occurrences we wrote at least once
   */
  const doneFor = ref<string | null>(null)
  let running = false
  // true if something asked for a run since the current one started
  let again = false
  let disposed = false
  let timer: ReturnType<typeof setTimeout> | undefined

  async function run() {
    again = true
    if (running) {
      return
    }
    running = true
    clearTimeout(timer)
    // the wallet can change during a run, and the next one has to wait for its first sync
    while (again && !disposed && !loading.value) {
      again = false
      const wallet = id.value
      try {
        await materialisePlanned(wallet, new Date())
      } catch (e) {
        failed(t('general.materialiseFailed'), e)
      }
      doneFor.value = wallet
    }
    running = false
    schedule()
  }

  function trigger() {
    if (!loading.value) {
      void run()
    }
  }

  /**
   * Set a timer for the next occurrence to come due
   */
  function schedule() {
    clearTimeout(timer)
    // the rows may still be the previous wallet's. Their replacement triggers a run, and that run schedules again
    if (disposed || query.pending.value || !query.rows.value) {
      return
    }
    const now = new Date()
    const next = nextDue(query.rows.value, now)
    if (!next) {
      return
    }
    const left = next.getTime() - now.getTime()
    timer = setTimeout(
      trigger,
      left > LEAD ? Math.min(left - LEAD, LONGEST_SLEEP) : left,
    )
  }

  // the rows change when a planned payment arrives from another device or is edited here
  watch([loading, id, query.rows], trigger, { immediate: true })

  onScopeDispose(() => {
    disposed = true
    clearTimeout(timer)
  })

  return computed(() => doneFor.value === id.value)
}
