import { and, gte, ilike, lt, or, type SQL } from 'drizzle-orm'
import { computed, type ComputedRef } from 'vue'
import type { LocationQuery } from 'vue-router'
import * as schema from '~/db/schema'
import { moneySign } from './money'
import {
  DEFAULT_SPAN,
  SPANS,
  spanIndexFromKey,
  spanKey,
  spanRange,
} from './spans'

/**
 * Which side of zero a record is on: money that came in, or money that went out
 */
export type RecordSign = 'income' | 'expense'

/**
 * One control of the filter bar, for a page that only wants some of them: the statistics tabs show the controls whose data the charts of that tab read, so nothing on screen narrows something the user cannot see
 */
export type RecordFilterControl =
  'text' | 'accounts' | 'categories' | 'labels' | 'sign'

/**
 * Every control of the filter bar, which is what a page showing all of them asks for
 */
export const EVERY_RECORD_FILTER_CONTROL: RecordFilterControl[] = [
  'text',
  'accounts',
  'categories',
  'labels',
  'sign',
]

/**
 * What a record list is narrowed to, which is the whole of the records page's state
 */
export interface RecordFilter {
  /**
   * The accounts to show records of. Empty means every account of the wallet
   */
  accountIds: string[]
  /**
   * The categories to show records of, each standing for everything under it. Empty means every category
   */
  categoryIds: string[]
  /**
   * The labels to show records of, a record carrying any one of them being enough. Empty means every label
   */
  labelIds: string[]
  /**
   * Which side of zero the records have to be on. Null means both, which is also the only way to see a record worth nothing
   */
  sign: RecordSign | null
  /**
   * Text to find in a record's payee or description
   */
  text: string
  /**
   * Which span the list covers, as an index into `SPANS`
   */
  spanIndex: number
  /**
   * How many periods back from the current one, which only a period span has
   */
  page: number
}

/**
 * What the records page shows before the user narrows anything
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
  }
}

/**
 * The first value the query holds under `key`, since a URL may repeat a key and vue-router hands those over as an array
 */
function single(query: LocationQuery, key: string): string {
  const value = query[key]
  return (Array.isArray(value) ? value[0] : value) ?? ''
}

/**
 * The ids a comma-separated query value names, each one once
 *
 * An id no account or category of the wallet carries is kept, so a link narrows to nothing rather than silently widening to the whole wallet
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
 * How many periods back a query value asks for
 *
 * A page is multiplied into a date, so anything but a count of periods goes back to the current one: `spanRange` turns a negative page into a window in the future, a fraction into a window no span covers, and a page that is not a number at all makes luxon throw and takes the page down with it
 */
function page(value: string): number {
  if (!/^\d+$/.test(value)) {
    return 0
  }
  const count = Number(value)
  return Number.isSafeInteger(count) ? count : 0
}

/**
 * Which span a URL asks for, as an index into `SPANS`
 *
 * All time is read as the span a page starts on: only the export offers it, since a page reading records out of the database would load the whole wallet to show them
 */
function spanIndexOf(key: string): number {
  const index = spanIndexFromKey(key)
  if (index === null || SPANS[index]!.type === 'all') {
    return DEFAULT_SPAN
  }
  return index
}

/**
 * The filter a URL asks for
 *
 * Total: every query string produces a filter, and a value this cannot read falls back to what that field starts on rather than refusing the route
 */
export function parseRecordFilter(query: LocationQuery): RecordFilter {
  const spanIndex = spanIndexOf(single(query, 'span'))
  const sign = single(query, 'sign')
  return {
    accountIds: ids(single(query, 'accounts')),
    categoryIds: ids(single(query, 'categories')),
    labelIds: ids(single(query, 'labels')),
    sign: sign === 'income' || sign === 'expense' ? sign : null,
    text: single(query, 'q').trim(),
    spanIndex,
    // a duration always ends now, so there is nothing to page through and a page would be a value the picker can never show
    page: SPANS[spanIndex]?.type === 'period' ? page(single(query, 'page')) : 0,
  }
}

/**
 * The URL that shows `filter` again
 *
 * Every field left on what it starts on is left out, so an unnarrowed page has no query at all, and the keys are written in one order, so one view is always one link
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
  return query
}

/**
 * Whether the user narrowed the list by anything the clear control clears
 *
 * The span is left out, since it has a control of its own and clearing it would move the list to another month the user did not ask for. Read off the filter rather than off what the wallet holds, so an account or category this device has since deleted is still something the user can clear their way out of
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
 * What the clear control changes, as a patch rather than a whole filter, so clearing cannot also put back a span the user chose a moment ago
 *
 * Taken apart from the defaults rather than written out again, so a field added to the filter is cleared without this being touched
 */
export function clearedRecordFilter(): Partial<RecordFilter> {
  const { spanIndex, page, ...cleared } = defaultRecordFilter()
  return cleared
}

// ilike reads \, % and _ as syntax, so the text the user typed is escaped in one pass: typing "50%" has to find a record whose payee holds "50%" rather than every record there is. one pass rather than three, since escaping the backslash after the wildcards would escape the escapes
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&')
}

/**
 * The conditions a record has to meet that SQL answers for, for a `records` query to `and` into its own
 *
 * Only these two narrow in SQL, so the page's live query is reopened when the span or the text changes and at no other time. The caller adds its own wallet scope, since that needs the join to `accounts` this knows nothing about
 */
export function recordFilterConditions(
  range: { from: Date; to: Date },
  text: string,
): SQL | undefined {
  // `and` skips whatever is undefined, which is what an `or` of no conditions would be, so nothing here has to assert past the type it has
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
 * The two things a records query is built from, each changing only when it changes itself
 *
 * The live query's getter is subscribed again whenever anything it reads changes, which tears the query down and sets it up again in the worker holding the database. The whole filter is one object read off the route's query, so it is a new object whenever any part of it changes — a getter reading it would be resubscribed every time the user ticks an account. These two stand between, so only the span and the text reach the query
 */
export function recordQueryInputs(filter: () => RecordFilter): {
  range: ComputedRef<{ from: Date; to: Date }>
  text: ComputedRef<string>
} {
  const spanIndex = computed(() => filter().spanIndex)
  const page = computed(() => filter().page)
  return {
    // `parseRecordFilter` only ever answers an index SPANS holds
    range: computed(() => spanRange(SPANS[spanIndex.value]!, page.value)),
    text: computed(() => filter().text),
  }
}

/**
 * The labels of a record that carries none, for a caller reading off a map that only holds the records that have any
 */
export const NO_LABELS: ReadonlySet<string> = new Set()

/**
 * Whether a record is one the filter shows, for everything SQL does not answer for
 *
 * These narrow the rows the query already returned, so toggling an account, a category, a label or a side of zero reopens nothing
 *
 * The record is the three fields this reads and not a whole row, so the statistics page can pass the narrow rows its own query selects
 *
 * @param categoryIds The categories the filter names and everything under them, from `categorySubtree`. Empty means every category
 * @param labelIds The labels this record carries, which the caller holds as a map off the `record_labels` links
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
