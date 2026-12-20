import { DateTime } from 'luxon'
import * as z from 'zod'
import type * as schema from '~/db/schema'
import { plannedZone, updatePlannedSchedule } from '~/lib/planned'
import {
  deviceZone,
  normaliseRule,
  parseRecurrence,
  type Recurrence,
  recurrenceRule,
} from '~/lib/recurrence'
import { coercedString } from '~/utils'
import type { FormState, RecordFormProps, Refinement } from './state'

/**
 * When the entry happens: its date, whether it is a planned payment, and its recurrence
 */
export function useSchedule(
  props: RecordFormProps,
  state: FormState,
  open: Ref<boolean>,
) {
  const { t } = useI18n()

  /**
   * Planned payment being edited, or the one of the occurrence
   */
  const schedule = computed(
    () => props.planned ?? props.occurrence?.planned ?? null,
  )

  /**
   * Whether the form validates an occurrence into a record
   */
  const validating = computed(() => Boolean(props.occurrence))

  const editingPlanned = computed(() => Boolean(props.planned))

  /**
   * Whether the form can only store a record, which can't be in the future
   */
  const recordOnly = computed(() => validating.value || Boolean(props.record))

  /**
   * Whether the user can't switch between one-time and recurring, because the form edits a planned payment or one of its records
   */
  const lockedRecurring = computed(
    () => editingPlanned.value || Boolean(props.record?.plannedId),
  )

  /**
   * Whether the form edits a record created from a planned payment. The schedule isn't meant to be changed from this form
   */
  const recordOfPlanned = computed(
    () => Boolean(props.record?.plannedId) && !schedule.value,
  )

  /**
   * Whether the form stores a recurrence
   */
  const choosingRecurrence = computed(
    () => state.recurring && !recordOfPlanned.value,
  )

  const future = computed(() => {
    if (!state.datetime) {
      return false
    }
    return DateTime.fromISO(state.datetime).toJSDate() > new Date()
  })

  /**
   * Whether the entry is a planned payment. A future date makes it one, even without recurrence
   */
  const planning = computed(() => {
    if (editingPlanned.value) {
      return true
    }
    if (validating.value) {
      return false
    }
    return state.recurring || future.value
  })

  /**
   * Start date the recurrence rule follows
   */
  const startDate = computed(() => {
    if (props.occurrence) {
      return props.occurrence.planned.startDate
    }
    const chosen = DateTime.fromISO(state.datetime)
    if (chosen.isValid) {
      return chosen.toJSDate()
    }
    return props.planned?.startDate ?? new Date()
  })

  /**
   * Time zone the recurrence rule is expanded in. A new planned payment stores the zone of this device
   */
  const zone = computed(() =>
    schedule.value ? plannedZone(schedule.value) : deviceZone(),
  )

  /**
   * Rule we store for the recurrence, or null if there is none yet
   */
  const rule = computed(() =>
    state.recurrence
      ? recurrenceRule(state.recurrence, startDate.value, zone.value)
      : state.keptRule,
  )

  /**
   * Error shown on the date field after saving refused the start date
   */
  const startDateError = ref<string | undefined>()

  /**
   * Fill the recurrence and auto-validation from a planned payment. A rule the picker can't edit is kept as it is
   */
  function keepRule(planned: schema.Planned) {
    state.recurring = planned.recurrenceRule !== null
    state.autoValidate = planned.autoValidate
    if (!planned.recurrenceRule) {
      return
    }
    state.recurrence = parseRecurrence(
      planned.recurrenceRule,
      planned.startDate,
      plannedZone(planned),
    )
    state.keptRule = state.recurrence ? null : planned.recurrenceRule
  }

  function chooseRecurrence(recurrence: Recurrence) {
    state.recurrence = recurrence
    state.keptRule = null
    state.recurring = true
  }

  function chooseOneTime() {
    state.recurring = false
    state.recurrence = null
    state.keptRule = null
    state.autoValidate = false
  }

  /**
   * Store changes to the recurrence or auto-validation on the record's planned payment
   */
  async function sync() {
    const planned = schedule.value
    if (!planned) {
      return
    }
    const stored = state.recurring ? rule.value : planned.recurrenceRule
    // a rule imported before we normalised rules reads back normalised. That is not a change
    const sameRule =
      stored === planned.recurrenceRule ||
      (stored !== null &&
        planned.recurrenceRule !== null &&
        stored ===
          normaliseRule(
            planned.recurrenceRule,
            planned.startDate,
            plannedZone(planned),
          ))
    if (sameRule && state.autoValidate === planned.autoValidate) {
      return
    }
    await updatePlannedSchedule(planned, {
      recurrenceRule: stored,
      autoValidate: state.autoValidate,
    })
  }

  /**
   * Whether a new entry is meant to be a planned payment, so a past date needs confirming
   */
  const meantPlanned = computed(() => props.warnIfPast || props.planRepayment)

  /**
   * True when the budget the form was opened from doesn't count the entry, because of its date. A repeating entry is only checked against the budget's end, since its later dates may fall inside
   */
  const outsideBudget = computed(() => {
    const budget = props.budget
    if (!budget) {
      return false
    }
    const date = startDate.value
    return (
      (budget.endDate !== null && date >= budget.endDate) ||
      (!state.recurring && date < budget.startDate)
    )
  })

  const fields = computed(() => ({
    // empty keeps the start date of an edited planned payment. A record can't be in the future, only a new entry becomes a planned payment
    datetime: editingPlanned.value
      ? coercedString
      : coercedString.pipe(
          z
            .string()
            .nonempty({ error: t('validation.nonempty') })
            .refine(() => !recordOnly.value || !future.value, {
              error: t('validation.notFuture'),
            }),
        ),
  }))

  const refinements = computed((): Refinement[] => [
    // moving the start date after choosing the recurrence can put it past the last payment
    {
      check: () =>
        !choosingRecurrence.value ||
        state.recurrence?.ending !== 'until' ||
        state.recurrence.until! >=
          DateTime.fromJSDate(startDate.value, {
            zone: zone.value,
          }).toISODate()!,
      error: t('components.recordRecurrenceModal.untilBeforeStart'),
      path: ['recurrence'],
    },
  ])

  useTip(
    'record-auto-validate',
    () => [
      {
        target: 'record-auto-validate',
        title: t('components.recordFormSchedule.autoValidateTip.title'),
        body: t('components.recordFormSchedule.autoValidateTip.body'),
      },
    ],
    () => open.value && state.recurring && !recordOfPlanned.value,
  )

  return reactive({
    schedule,
    validating,
    editingPlanned,
    recordOnly,
    lockedRecurring,
    recordOfPlanned,
    planning,
    startDate,
    zone,
    rule,
    startDateError,
    keepRule,
    chooseRecurrence,
    chooseOneTime,
    sync,
    meantPlanned,
    outsideBudget,
    fields,
    refinements,
  })
}

export type FormSchedule = ReturnType<typeof useSchedule>
