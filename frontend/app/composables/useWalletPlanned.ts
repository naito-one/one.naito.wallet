import { and, asc, eq, getTableColumns, isNotNull, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  occurrenceList,
  unsettledOccurrences,
  type Occurrence,
} from '~/lib/planned'
import { Duration } from 'luxon'

/**
 * Planned payment with its computed schedule
 */
export type PlannedWithSchedule = schema.Planned & {
  /**
   * Next future occurrence neither validated nor dismissed. Null if the schedule has none left
   */
  nextDate: Date | null
  /**
   * Due occurrences neither validated nor dismissed, newest first
   */
  pending: Date[]
  labels: schema.Label[]
}

/**
 * Clock tick in milliseconds
 */
// occurrences come due at a minute's resolution at best
const TICK = Duration.fromObject({ minutes: 1 }).toMillis()

/**
 * Current time, updated every `TICK`, so due occurrences show up on their own
 */
// VueUse's `useNow` has no interval option, only `requestAnimationFrame`
function useClock() {
  const now = shallowRef(new Date())
  const timer = setInterval(() => (now.value = new Date()), TICK)
  onScopeDispose(() => clearInterval(timer))
  return now
}

/**
 * Get every planned payment of a wallet with its schedule
 */
export default function useWalletPlanned(walletId: MaybeRefOrGetter<string>) {
  const id = toRef(walletId)

  const { labelsById, query: labelsQuery } = useWalletLabels(walletId)

  // a planned payment belongs to a wallet through its account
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
          and(
            eq(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
            not(schema.planned.deleted),
          ),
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
            eq(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
            not(schema.plannedLabels.deleted),
          ),
        ),
    schema.plannedLabels.id,
  )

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
            eq(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
            not(schema.plannedEntries.deleted),
          ),
        ),
    schema.plannedEntries.id,
  )

  // only records of planned payments, to know which occurrences were validated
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
            eq(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
            isNotNull(schema.records.plannedId),
            not(schema.records.deleted),
          ),
        ),
    schema.records.id,
  )

  /**
   * Current time, updated every `TICK`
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
   * Labels of each planned payment, by planned payment id. Deleted labels are left out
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
   * Get every occurrence of a planned payment, newest first, with its record or dismissal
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
   * Get the occurrences between two dates that are neither validated nor dismissed. Used for projections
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
      // newest first, so the next occurrence is the last future one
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
     * The live queries behind the planned payments, for `useFirstSync`
     */
    queries: { planned, plannedLabels, entries, records, labels: labelsQuery },
  }
}
