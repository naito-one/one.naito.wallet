import { DateTime, Info } from 'luxon'
import {
  parseRecurrence,
  weekOfMonth,
  WEEKDAYS,
  weekdayOf,
  type Recurrence,
  type WeekdayCode,
} from '~/lib/recurrence'
import { plannedZone } from '~/lib/planned'

/**
 * Translation key of each week that `weekOfMonth` returns
 */
export const WEEK_KEYS = {
  1: 'first',
  2: 'second',
  3: 'third',
  4: 'fourth',
  [-1]: 'last',
} as const

/**
 * Get functions describing recurrences in the user's language
 */
export default function useRecurrenceText() {
  const { t, locale } = useI18n()

  function weekdayName(day: WeekdayCode): string {
    return Info.weekdays('long', { locale: locale.value })[
      WEEKDAYS.indexOf(day)
    ]!
  }

  function schedule(recurrence: Recurrence, start: Date, zone: string) {
    const n = recurrence.interval
    const every = t(`general.recurrences.${recurrence.frequency}`, { n }, n)
    if (recurrence.frequency === 'weekly') {
      const days = new Intl.ListFormat(locale.value, {
        type: 'conjunction',
      }).format(recurrence.weekdays.map(weekdayName))
      return t('general.recurrences.onWeekdays', { every, days })
    }
    if (recurrence.frequency !== 'monthly') {
      return every
    }
    if (recurrence.monthlyBy === 'weekday') {
      const week = WEEK_KEYS[weekOfMonth(start, zone)]
      return t(`general.recurrences.onWeekOfMonth.${week}`, {
        every,
        weekday: weekdayName(weekdayOf(start, zone)),
      })
    }
    const day = DateTime.fromJSDate(start, { zone }).day
    if (day === 31) {
      return t('general.recurrences.onLastDay', { every })
    }
    if (day > 28) {
      return t('general.recurrences.onDayOrLast', { every, day })
    }
    return t('general.recurrences.onDay', { every, day })
  }

  /**
   * Describe a recurrence starting on `start`, like "Every 2 months on the fourth Monday, 5 times"
   */
  function describeRecurrence(
    recurrence: Recurrence,
    start: Date,
    zone: string,
  ): string {
    const text = schedule(recurrence, start, zone)
    if (recurrence.ending === 'until') {
      const date = DateTime.fromISO(recurrence.until!)
        .setLocale(locale.value)
        .toLocaleString(DateTime.DATE_MED)
      return t('general.recurrences.until', { schedule: text, date })
    }
    if (recurrence.ending === 'count') {
      const n = recurrence.count!
      return t('general.recurrences.count', { schedule: text, n }, n)
    }
    return text
  }

  /**
   * Describe a stored recurrence rule. A rule the form can't write is shown as it is
   */
  function describeRule(rule: string, start: Date, zone: string): string {
    const recurrence = parseRecurrence(rule, start, zone)
    return recurrence ? describeRecurrence(recurrence, start, zone) : rule
  }

  /**
   * Describe how often a planned payment repeats, or say that it happens once
   */
  function describePlanned(planned: {
    recurrenceRule: string | null
    startDate: Date
    timezone: string | null
  }): string {
    if (!planned.recurrenceRule) {
      return t('general.recurrences.once')
    }
    return describeRule(
      planned.recurrenceRule,
      planned.startDate,
      plannedZone(planned),
    )
  }

  return { describeRecurrence, describeRule, describePlanned, weekdayName }
}
