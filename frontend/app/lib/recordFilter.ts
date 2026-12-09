import { and, gte, ilike, lt, or, type SQL } from 'drizzle-orm'
import { tryOnScopeDispose } from '@vueuse/core'
import { computed, shallowRef, watch, type ComputedRef } from 'vue'
import type { LocationQuery } from 'vue-router'
import * as schema from '~/db/schema'
import { moneySign } from './money'
import { DateTime } from 'luxon'
import {
  ALL_TIME,
  CUSTOM,
  customRange,
  DEFAULT_SPAN,
  FIRST_DAY,
  LAST_DAY,
  rangeDates,
  SPANS,
  spanIndexFromKey,
  spanKey,
  spanRange,
  type Range,
  type Span,
} from './spans'

/**
 * Sign of a record
 */
export type RecordSign = 'income' | 'expense'

/**
 * Control of the filter bar. A page can show only some of them
 */
export type RecordFilterControl =
  'text' | 'accounts' | 'categories' | 'labels' | 'sign'

/**
 * Every control of the filter bar
 */
export const EVERY_RECORD_FILTER_CONTROL: RecordFilterControl[] = [
  'text',
  'accounts',
  'categories',
  'labels',
  'sign',
]

/**
 * Filters of a record list
 */
export interface RecordFilter {
  /**
   * Accounts to show. Empty means every account
   */
  accountIds: string[]
  /**
   * Categories to show, with their children. Empty means every category
   */
  categoryIds: string[]
  /**
   * Labels to show. A record needs any one of them. Empty means every label
   */
  labelIds: string[]
  /**
   * Sign of the records to show. Null means both, and also shows records of zero
   */
  sign: RecordSign | null
  /**
   * Text to find in a record's payee or description
   */
  text: string
  /**
   * Index of the span in `SPANS`
   */
  spanIndex: number
  /**
   * How many periods back from the current one. Only for a period span
   */
  page: number
  /**
   * First day of a custom span, as an ISO date. Empty for other spans
   */
  from: string
  /**
   * Last day of a custom span, included, as an ISO date. Empty for other spans
   */
  to: string
}

/**
 * Get the default filters
 */
export function defaultRecordFilter(): RecordFilter {
  return {
    accountIds: [],
    categoryIds: [],
    labelIds: [],
    sign: null,
    text: '',
    spanIndex: DEFAULT_SPAN,
    page: 0,
    from: '',
    to: '',
  }
}

/**
 * Get the first value of `key`, because a URL may repeat a key
 */
function single(query: LocationQuery, key: string): string {
  const value = query[key]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}

/**
 * Parse a comma-separated list of ids, without duplicates
 *
 * Unknown ids are kept, so a broken link shows nothing instead of everything
 */
function ids(value: string): string[] {
  return [
    ...new Set(
      value
        .split(',')
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  ]
}

/**
 * Parse a page number. Anything but a non-negative integer becomes 0, because luxon throws on invalid values
 */
function page(value: string): number {
  if (!/^\d+$/.test(value)) {
    return 0
  }
  const count = Number(value)
  return Number.isSafeInteger(count) ? count : 0
}

/**
 * Parse a span key into an index into `SPANS`. All time becomes the default span, because only the export offers it
 */
function spanIndexOf(key: string): number {
  const index = spanIndexFromKey(key)
  if (index === null || SPANS[index]!.type === 'all') {
    return DEFAULT_SPAN
  }
  return index
}

/**
 * Parse an ISO date between `FIRST_DAY` and `LAST_DAY`. Null for anything else, such as February 31st or a six-digit year
 */
function day(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !DateTime.fromISO(value).isValid) {
    return null
  }
  return value >= FIRST_DAY && value <= LAST_DAY ? value : null
}

/**
 * Get the days of a custom range in order. A start picked after the end swaps with it
 */
export function chooseDates(
  from: string,
  to: string,
): Pick<RecordFilter, 'from' | 'to'> {
  return from <= to ? { from, to } : { from: to, to: from }
}

/**
 * Parsed filters from the route's query params. Invalid values fall back to their default
 */
export function parseRecordFilter(query: LocationQuery): RecordFilter {
  let spanIndex = spanIndexOf(single(query, 'span'))
  let dates = { from: '', to: '' }
  if (spanIndex === CUSTOM) {
    const from = day(single(query, 'from'))
    const to = day(single(query, 'to'))
    if (from && to) {
      dates = chooseDates(from, to)
    } else {
      spanIndex = DEFAULT_SPAN
    }
  }
  const sign = single(query, 'sign')
  return {
    accountIds: ids(single(query, 'accounts')),
    categoryIds: ids(single(query, 'categories')),
    labelIds: ids(single(query, 'labels')),
    sign: sign === 'income' || sign === 'expense' ? sign : null,
    text: single(query, 'q').trim(),
    spanIndex,
    // a duration always ends now, so it has no pages
    page: SPANS[spanIndex]?.type === 'period' ? page(single(query, 'page')) : 0,
    ...dates,
  }
}

/**
 * Return the given filters as query params. Default values are not included, and the order is deterministic
 */
export function recordFilterQuery(filter: RecordFilter): LocationQuery {
  const query: LocationQuery = {}
  if (filter.accountIds.length > 0) {
    query.accounts = filter.accountIds.join(',')
  }
  if (filter.categoryIds.length > 0) {
    query.categories = filter.categoryIds.join(',')
  }
  if (filter.labelIds.length > 0) {
    query.labels = filter.labelIds.join(',')
  }
  if (filter.sign) {
    query.sign = filter.sign
  }
  if (filter.text) {
    query.q = filter.text
  }
  const span = SPANS[filter.spanIndex]
  if (span && filter.spanIndex !== DEFAULT_SPAN) {
    query.span = spanKey(span)
  }
  if (span?.type === 'period' && filter.page > 0) {
    query.page = String(filter.page)
  }
  if (span?.type === 'custom') {
    query.from = filter.from
    query.to = filter.to
  }
  return query
}

/**
 * Returns true if any filter the clear control resets is set. The span has its own control
 */
export function recordFilterActive(filter: RecordFilter): boolean {
  return (
    filter.accountIds.length > 0 ||
    filter.categoryIds.length > 0 ||
    filter.labelIds.length > 0 ||
    filter.sign !== null ||
    filter.text.length > 0
  )
}

/**
 * Get the filters reset by the clear control, without the span
 */
export function clearedRecordFilter(): Partial<RecordFilter> {
  const { spanIndex, page, from, to, ...cleared } = defaultRecordFilter()
  return cleared
}

/**
 * Get the range of the span the filters select
 */
export function filterRange(
  filter: Pick<RecordFilter, 'spanIndex' | 'page' | 'from' | 'to'>,
): Range {
  // `parseRecordFilter` always returns a valid index
  const span = SPANS[filter.spanIndex]!
  return span.type === 'custom'
    ? customRange(filter.from, filter.to)
    : spanRange(span, filter.page)
}

/**
 * Get the filters to change when the user chooses the span at `spanIndex`
 *
 * A custom span starts on the days shown, or on the default span when coming from all time. Other spans start on their current period
 */
export function chooseSpan(
  filter: RecordFilter,
  spanIndex: number,
): Partial<RecordFilter> {
  if (spanIndex !== CUSTOM) {
    return { spanIndex, page: 0, from: '', to: '' }
  }
  const shown =
    filter.spanIndex === ALL_TIME
      ? filterRange({ ...filter, spanIndex: DEFAULT_SPAN, page: 0 })
      : filterRange(filter)
  return { spanIndex, page: 0, ...rangeDates(shown) }
}

// escape \, % and _ in one pass, so a search for "50%" finds that text. separate passes would escape the escapes
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&')
}

/**
 * Get the SQL conditions of the span and text filters, for a `records` query
 *
 * Only these filters run in SQL, so the live query only restarts when they change. The caller adds the wallet condition
 */
export function recordFilterConditions(
  range: { from: Date; to: Date },
  text: string,
): SQL | undefined {
  // `and` skips undefined values, like an empty `or`
  const conditions: (SQL | undefined)[] = [
    gte(schema.records.datetime, range.from),
    lt(schema.records.datetime, range.to),
  ]
  const search = text.trim()
  if (search.length > 0) {
    const pattern = `%${escapeLike(search)}%`
    conditions.push(
      or(
        ilike(schema.records.payee, pattern),
        ilike(schema.records.description, pattern),
      ),
    )
  }
  return and(...conditions)
}

/**
 * Delay in ms after a span change during which further span changes wait. Stepping quickly through periods then skips the ones in between
 */
const SPAN_DEBOUNCE = 250

/**
 * Get what the queries read from the filters: the span, its range and the text
 *
 * Each one only changes with its own value, because the filter object changes on every route change and would restart the live query
 *
 * A span change after a quiet moment applies at once. Further span changes within `SPAN_DEBOUNCE` ms apply once the span stops changing
 */
export function recordQueryInputs(filter: () => RecordFilter): {
  span: ComputedRef<Span>
  range: ComputedRef<Range>
  text: ComputedRef<string>
} {
  const spanIndex = computed(() => filter().spanIndex)
  const page = computed(() => filter().page)
  const from = computed(() => filter().from)
  const to = computed(() => filter().to)
  const chosen = computed(() => ({
    spanIndex: spanIndex.value,
    page: page.value,
    from: from.value,
    to: to.value,
  }))
  const settled = shallowRef(chosen.value)
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(chosen, (next) => {
    if (timer === undefined) {
      settled.value = next
    }
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      settled.value = chosen.value
    }, SPAN_DEBOUNCE)
  })
  tryOnScopeDispose(() => clearTimeout(timer))
  return {
    // `parseRecordFilter` always returns a valid index
    span: computed(() => SPANS[settled.value.spanIndex]!),
    range: computed(() => filterRange(settled.value)),
    text: computed(() => filter().text),
  }
}

/**
 * Empty label set, for records missing from a labels map
 */
export const NO_LABELS: ReadonlySet<string> = new Set()

/**
 * Returns true if a record matches the filters not handled in SQL
 *
 * @param categoryIds Filtered categories with their children, from `categorySubtree`. Empty means every category
 * @param labelIds Labels of the record
 */
export function matchesRecordFilter(
  record: Pick<schema.Record, 'accountId' | 'categoryId' | 'value'>,
  filter: RecordFilter,
  categoryIds: ReadonlySet<string>,
  labelIds: ReadonlySet<string>,
): boolean {
  if (
    filter.accountIds.length > 0 &&
    !filter.accountIds.includes(record.accountId)
  ) {
    return false
  }
  if (categoryIds.size > 0 && !categoryIds.has(record.categoryId)) {
    return false
  }
  if (
    filter.labelIds.length > 0 &&
    !filter.labelIds.some((id) => labelIds.has(id))
  ) {
    return false
  }
  if (filter.sign === 'income') {
    return moneySign(record.value) > 0
  }
  if (filter.sign === 'expense') {
    return moneySign(record.value) < 0
  }
  return true
}
