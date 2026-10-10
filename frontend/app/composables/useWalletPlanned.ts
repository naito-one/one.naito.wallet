import { and, asc, eq, getTableColumns, isNotNull, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  occurrenceList,
  unsettledOccurrences,
  type Occurrence,
} from '~/lib/planned'

/**
 * A planned payment with what its schedule says, which is computed rather than stored: expanding a recurrence rule is the same answer on every device, so an occurrence nobody has acted on is never a row
 */
export type PlannedWithSchedule = schema.Planned & {
  /**
   * The next occurrence still to come that the user has neither validated nor dismissed, or null once the schedule has none left
   */
  nextDate: Date | null
  /**
   * The occurrences that have come due and have neither a record nor a dismissal, newest first
   */
  pending: Date[]
  labels: schema.Label[]
}

/**
 * How often the clock behind the projection moves, in milliseconds
 *
 * An occurrence comes due at a minute's resolution at best, so a minute is as often as anything on screen can change
 */
const TICK = 60_000

/**
 * The current moment, moving on its own, so an occurrence coming due reaches the screen without the user doing anything
 *
 * Written out rather than taken from VueUse's `useNow`, which drives itself off `requestAnimationFrame` and has no interval of its own since version 15
 */
function useClock() {
  const now = shallowRef(new Date())
  const timer = setInterval(() => (now.value = new Date()), TICK)
  onScopeDispose(() => clearInterval(timer))
  return now
}

/**
 * Every planned payment of a wallet, with the occurrences its schedule produces
 *
 * The caller's page has to declare the `accounts`, `labels`, `planned`, `planned_labels`, `planned_entries` and `records` streams in its route meta
 */
export default function useWalletPlanned(walletId: MaybeRefOrGetter<string>) {
  const id = () => toValue(walletId)

  const { labelsById, query: labelsQuery } = useWalletLabels(walletId)

  // a planned payment belongs to a wallet through its account, the way a record does
  const planned = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.planned))
        .from(schema.planned)
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.planned.accountId),
        )
        .where(
          and(eq(schema.accounts.walletId, id()), not(schema.planned.deleted)),
        )
        .orderBy(asc(schema.planned.startDate)),
    schema.planned.id,
  )

  const plannedLabels = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.plannedLabels))
        .from(schema.plannedLabels)
        .innerJoin(
          schema.planned,
          eq(schema.planned.id, schema.plannedLabels.plannedId),
        )
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.planned.accountId),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id()),
            not(schema.plannedLabels.deleted),
          ),
        ),
    schema.plannedLabels.id,
  )

  // the entries are the dismissals and nothing else: the row's existence is the decision
  const entries = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.plannedEntries))
        .from(schema.plannedEntries)
        .innerJoin(
          schema.planned,
          eq(schema.planned.id, schema.plannedEntries.plannedId),
        )
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.planned.accountId),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id()),
            not(schema.plannedEntries.deleted),
          ),
        ),
    schema.plannedEntries.id,
  )

  // the records of planned payments only, since what they say is which occurrences were validated rather than what the wallet holds
  const records = liveIncrementalQuery(
    () =>
      db
        .select(getTableColumns(schema.records))
        .from(schema.records)
        .innerJoin(
          schema.accounts,
          eq(schema.accounts.id, schema.records.accountId),
        )
        .where(
          and(
            eq(schema.accounts.walletId, id()),
            isNotNull(schema.records.plannedId),
            not(schema.records.deleted),
          ),
        ),
    schema.records.id,
  )

  /**
   * The moment the projection is read against
   */
  const now = useClock()

  const rows = computed(() => planned.rows.value ?? [])

  const recordsByPlanned = computed(() => {
    const byPlanned = new Map<string, schema.Record[]>()
    for (const record of records.rows.value ?? []) {
      const held = byPlanned.get(record.plannedId!)
      if (held) {
        held.push(record)
      } else {
        byPlanned.set(record.plannedId!, [record])
      }
    }
    return byPlanned
  })

  const entriesByPlanned = computed(() => {
    const byPlanned = new Map<string, schema.PlannedEntry[]>()
    for (const entry of entries.rows.value ?? []) {
      const held = byPlanned.get(entry.plannedId)
      if (held) {
        held.push(entry)
      } else {
        byPlanned.set(entry.plannedId, [entry])
      }
    }
    return byPlanned
  })

  /**
   * The labels of each planned payment, by its id. A label that was deleted since is not in it, so nothing has to filter dangling references
   */
  const labelsByPlanned = computed(() => {
    const byPlanned = new Map<string, schema.Label[]>()
    for (const link of plannedLabels.rows.value ?? []) {
      const label = labelsById.value.get(link.labelId)
      if (!label) {
        continue
      }
      const held = byPlanned.get(link.plannedId)
      if (held) {
        held.push(label)
      } else {
        byPlanned.set(link.plannedId, [label])
      }
    }
    return byPlanned
  })

  /**
   * Every occurrence of one planned payment, newest first, with the record or the dismissal that settled it
   */
  function occurrencesOf(plannedId: string): Occurrence[] {
    const row = rows.value.find((one) => one.id === plannedId)
    if (!row) {
      return []
    }
    return occurrenceList(
      row,
      recordsByPlanned.value.get(plannedId) ?? [],
      entriesByPlanned.value.get(plannedId) ?? [],
      now.value,
    )
  }

  /**
   * Every occurrence of the wallet's planned payments falling in a window that nothing has settled, which is what the statistics page projects a period ahead from
   */
  function unsettledBetween(
    from: Date,
    to: Date,
  ): { planned: schema.Planned; date: Date }[] {
    return rows.value.flatMap((row) =>
      unsettledOccurrences(
        row,
        recordsByPlanned.value.get(row.id) ?? [],
        entriesByPlanned.value.get(row.id) ?? [],
        from,
        to,
      ).map((date) => ({ planned: row, date })),
    )
  }

  const withSchedule = computed<PlannedWithSchedule[]>(() =>
    rows.value.map((row) => {
      const occurrences = occurrenceList(
        row,
        recordsByPlanned.value.get(row.id) ?? [],
        entriesByPlanned.value.get(row.id) ?? [],
        now.value,
      )
      const open = occurrences.filter(
        (occurrence) => !occurrence.record && !occurrence.dismissed,
      )
      // the list is newest first, so the soonest occurrence still to come is the last of the ones ahead of now
      const upcoming = open.filter((occurrence) => occurrence.future)
      return {
        ...row,
        nextDate: upcoming[upcoming.length - 1]?.date ?? null,
        pending: open
          .filter((occurrence) => !occurrence.future)
          .map((occurrence) => occurrence.date),
        labels: labelsByPlanned.value.get(row.id) ?? [],
      }
    }),
  )

  return {
    planned: withSchedule,
    labelsByPlanned,
    occurrencesOf,
    unsettledBetween,
    now,
    /**
     * The live queries behind the planned payments, for the caller to pass to `useFirstSync`
     */
    queries: { planned, plannedLabels, entries, records, labels: labelsQuery },
  }
}
