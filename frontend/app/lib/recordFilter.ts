import { and, gte, ilike, lt, or, type SQL } from 'drizzle-orm'
import { tryOnScopeDispose } from '@vueuse/core'
import { computed, shallowRef, watch, type ComputedRef } from 'vue'
import type { LocationQuery } from 'vue-router'
import * as schema from '~/db/schema'
import type { BudgetWithRules } from './budgets'
import { categorySubtree, TRANSFERS } from './categories'
import { moneySign } from './money'
import { DateTime } from 'luxon'
import useClock from '~/composables/useClock'
import {
  ALL_TIME,
  CUSTOM,
  customRange,
  cycleStartEndingToday,
  cycleStarts,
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
 * Kind of items a list shows
 */
export type FilterKind = 'all' | 'income' | 'expense' | 'transfer'

const KINDS: FilterKind[] = ['all', 'income', 'expense', 'transfer']

/**
 * Icon of each kind, in the kind tabs
 */
export const KIND_ICONS: Record<FilterKind, string> = {
  all: 'material-symbols:filter-alt-off-outline-rounded',
  income: 'material-symbols:add-rounded',
  expense: 'material-symbols:remove-rounded',
  transfer: 'material-symbols:sync-alt-rounded',
}

/**
 * Colour of each kind's icon while its tab isn't chosen, the same as `Money`'s
 */
export const KIND_ICON_COLORS: Record<FilterKind, string> = {
  all: '',
  income: 'text-green-700 dark:text-green-400',
  expense: 'text-red-700 dark:text-red-400',
  transfer: '',
}

/**
 * Fake account id in the account filter, standing for anywhere outside the wallet. It matches the transfers to or from outside
 */
export const OUTSIDE = 'outside'

/**
 * Filter a page can offer. The text is searched in the filter bar, the others are chosen in its drawer
 */
export type RecordFilterControl =
  'text' | 'accounts' | 'categories' | 'labels' | 'kind'

/**
 * Filters of a list of records, planned payments or budgets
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
   * Labels to show. An entry needs any one of them. Empty means every label
   */
  labelIds: string[]
  /**
   * Kind of entries to show. Income and expenses leave out transfers and entries of zero
   */
  kind: FilterKind
  /**
   * Text to find, in the fields each page chooses
   */
  text: string
  /**
   * Index of the span in `SPANS`
   */
  spanIndex: number
  /**
   * How many periods or cycles back from the current one. Only for a period or cycle span
   */
  page: number
  /**
   * Where a cycle starts, from `cycleStarts`. 0 for other spans
   */
  start: number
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
    kind: 'all',
    text: '',
    spanIndex: DEFAULT_SPAN,
    page: 0,
    start: 0,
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
 * Parse a page number or the start of a cycle. Anything but a non-negative integer becomes 0, because luxon throws on invalid values
 */
function wholeNumber(value: string): number {
  if (!/^\d+$/.test(value)) {
    return 0
  }
  const count = Number(value)
  return Number.isSafeInteger(count) ? count : 0
}

/**
 * Returns true if the span picker shows fields beside its select: the days of a custom span or the start of a cycle
 */
export function spanShowsFields(filter: RecordFilter): boolean {
  const type = SPANS[filter.spanIndex]!.type
  return type === 'custom' || type === 'cycle'
}

/**
 * Returns true if the span has pages going back in time: periods and cycles
 */
export function pageable(span: Span): boolean {
  return span.type === 'period' || span.type === 'cycle'
}

/**
 * Parse a span key into an index into `SPANS`. All time becomes the default span unless `allTime` allows it
 */
function spanIndexOf(key: string, allTime: boolean): number {
  const index = spanIndexFromKey(key)
  if (index === null || (!allTime && SPANS[index]!.type === 'all')) {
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
 *
 * @param allTime Accept the all-time span. Only for a page that can load every record of the wallet
 */
export function parseRecordFilter(
  query: LocationQuery,
  allTime = false,
): RecordFilter {
  let spanIndex = spanIndexOf(single(query, 'span'), allTime)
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
  const span = SPANS[spanIndex]!
  let start = 0
  if (span.type === 'cycle') {
    const value = wholeNumber(single(query, 'start'))
    start = cycleStarts(span.unit).includes(value)
      ? value
      : cycleStartEndingToday(span.unit)
  }
  const kind = single(query, 'kind') as FilterKind
  return {
    accountIds: ids(single(query, 'accounts')),
    categoryIds: ids(single(query, 'categories')),
    labelIds: ids(single(query, 'labels')),
    kind: KINDS.includes(kind) ? kind : 'all',
    text: single(query, 'q').trim(),
    spanIndex,
    page: pageable(span) ? wholeNumber(single(query, 'page')) : 0,
    start,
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
  if (filter.kind !== 'all') {
    query.kind = filter.kind
  }
  if (filter.text) {
    query.q = filter.text
  }
  const span = SPANS[filter.spanIndex]
  if (span && filter.spanIndex !== DEFAULT_SPAN) {
    query.span = spanKey(span)
  }
  if (span && pageable(span) && filter.page > 0) {
    query.page = String(filter.page)
  }
  // a missing start follows today, so the link would show other days tomorrow
  if (span?.type === 'cycle') {
    query.start = String(filter.start)
  }
  if (span?.type === 'custom') {
    query.from = filter.from
    query.to = filter.to
  }
  return query
}

/**
 * Parsed filters of a list without a span, such as budgets, from the route's query params
 *
 * The page can't show or clear the accounts and the span, so we ignore them. A kind not in `kinds` reads as every kind
 */
export function parseListFilter(
  query: LocationQuery,
  kinds: readonly FilterKind[],
): RecordFilter {
  const { kind, text, categoryIds, labelIds } = parseRecordFilter(query)
  return {
    ...defaultRecordFilter(),
    kind: kinds.includes(kind) ? kind : 'all',
    text,
    categoryIds,
    labelIds,
  }
}

/**
 * Return `query` with the filters of a list without a span replaced by the given ones. Its other params, such as the tab and the sort, are kept
 */
export function listFilterQuery(
  query: LocationQuery,
  filter: RecordFilter,
): LocationQuery {
  const { kind, q, categories, labels, ...others } = query
  return { ...others, ...recordFilterQuery(filter) }
}

/**
 * Returns true if any filter the clear control resets is set. The span has its own control
 */
export function recordFilterActive(filter: RecordFilter): boolean {
  return (
    filter.accountIds.length > 0 ||
    filter.categoryIds.length > 0 ||
    filter.labelIds.length > 0 ||
    filter.kind !== 'all' ||
    filter.text.length > 0
  )
}

/**
 * Get the filters reset by the clear control, without the span
 */
export function clearedRecordFilter(): Partial<RecordFilter> {
  const { spanIndex, page, start, from, to, ...cleared } = defaultRecordFilter()
  return cleared
}

/**
 * Get the range of the span the filters select
 */
export function filterRange(
  filter: Pick<RecordFilter, 'spanIndex' | 'page' | 'start' | 'from' | 'to'>,
  now: DateTime = DateTime.now(),
): Range {
  // `parseRecordFilter` always returns a valid index
  const span = SPANS[filter.spanIndex]!
  return span.type === 'custom'
    ? customRange(filter.from, filter.to)
    : spanRange(span, filter.page, filter.start, now)
}

/**
 * Get the filters to change when the user chooses the span at `spanIndex`
 *
 * A custom span starts on the days shown, or on the default span when coming from all time. A cycle starts so that its current cycle ends today. Other spans start on their current period
 */
export function chooseSpan(
  filter: RecordFilter,
  spanIndex: number,
): Partial<RecordFilter> {
  const span = SPANS[spanIndex]!
  if (span.type === 'cycle') {
    const start = cycleStartEndingToday(span.unit)
    return { spanIndex, page: 0, start, from: '', to: '' }
  }
  if (spanIndex !== CUSTOM) {
    return { spanIndex, page: 0, start: 0, from: '', to: '' }
  }
  const shown =
    filter.spanIndex === ALL_TIME
      ? filterRange({ ...filter, spanIndex: DEFAULT_SPAN, page: 0 })
      : filterRange(filter)
  return { spanIndex, page: 0, start: 0, ...rangeDates(shown) }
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
  start: ComputedRef<number>
  text: ComputedRef<string>
} {
  const spanIndex = computed(() => filter().spanIndex)
  const page = computed(() => filter().page)
  const start = computed(() => filter().start)
  const from = computed(() => filter().from)
  const to = computed(() => filter().to)
  const chosen = computed(() => ({
    spanIndex: spanIndex.value,
    page: page.value,
    start: start.value,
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
  // the current period ends at the next full hour, so the range moves on with the hour
  const clock = useClock()
  const hour = computed(() =>
    DateTime.fromJSDate(clock.value).startOf('hour').toMillis(),
  )
  return {
    // `parseRecordFilter` always returns a valid index
    span: computed(() => SPANS[settled.value.spanIndex]!),
    range: computed(() =>
      filterRange(settled.value, DateTime.fromMillis(hour.value)),
    ),
    start: computed(() => settled.value.start),
    text: computed(() => filter().text),
  }
}

/**
 * Empty label set, for records missing from a labels map
 */
export const NO_LABELS: ReadonlySet<string> = new Set()

/**
 * What `matchesRecordFilter` needs to know about the wallet, the same for every record
 */
export interface RecordFilterContext {
  /**
   * Filtered categories with their children, from `categorySubtree`. Empty means every category
   */
  categoryIds: ReadonlySet<string>
  /**
   * Ids of the categories with the `transfers` key. A wallet can have several
   */
  transferIds: ReadonlySet<string>
}

/**
 * Get the context to filter the records of a wallet
 *
 * @param categories Every category of the wallet
 * @param categoryIds Categories the filter names
 */
export function recordFilterContext(
  categories: schema.Category[],
  categoryIds: string[],
): RecordFilterContext {
  return {
    categoryIds: categorySubtree(categories, categoryIds),
    transferIds: new Set(
      categories
        .filter((category) => category.key === TRANSFERS)
        .map((category) => category.id),
    ),
  }
}

/**
 * Returns true if a record matches the filters not handled in SQL
 *
 * @param record A record. A planned payment passes its `toAccountId` as `transferId`, since that is its other side
 * @param labelIds Labels of the record
 */
export function matchesRecordFilter(
  record: Pick<
    schema.Record,
    'accountId' | 'categoryId' | 'value' | 'transferId'
  >,
  filter: RecordFilter,
  context: RecordFilterContext,
  labelIds: ReadonlySet<string>,
): boolean {
  // the same rule as `isTransfer`
  const transfer =
    context.transferIds.has(record.categoryId) || record.transferId !== null
  const outside = transfer && record.transferId === null
  if (
    filter.accountIds.length > 0 &&
    !filter.accountIds.includes(record.accountId) &&
    !(outside && filter.accountIds.includes(OUTSIDE))
  ) {
    return false
  }
  if (
    context.categoryIds.size > 0 &&
    !context.categoryIds.has(record.categoryId)
  ) {
    return false
  }
  if (
    filter.labelIds.length > 0 &&
    !filter.labelIds.some((id) => labelIds.has(id))
  ) {
    return false
  }
  if (filter.kind === 'transfer') {
    return transfer
  }
  if (filter.kind === 'income') {
    return !transfer && moneySign(record.value) > 0
  }
  if (filter.kind === 'expense') {
    return !transfer && moneySign(record.value) < 0
  }
  return true
}

/**
 * Returns true if a budget matches the kind, category and label filters
 *
 * A budget set on the parent of a filtered category, or on no category, doesn't match
 *
 * @param categoryIds Filtered categories with their children, from `categorySubtree`. Empty means every category
 */
export function matchesBudgetFilter(
  budget: Pick<BudgetWithRules, 'income' | 'categoryId' | 'labelIds'>,
  filter: Pick<RecordFilter, 'kind' | 'labelIds'>,
  categoryIds: ReadonlySet<string>,
): boolean {
  if (
    categoryIds.size > 0 &&
    (budget.categoryId === null || !categoryIds.has(budget.categoryId))
  ) {
    return false
  }
  if (
    filter.labelIds.length > 0 &&
    !filter.labelIds.some((id) => budget.labelIds.includes(id))
  ) {
    return false
  }
  return (
    filter.kind === 'all' ||
    filter.kind === (budget.income ? 'income' : 'expense')
  )
}
