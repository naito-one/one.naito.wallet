import { DateTime, Duration } from 'luxon'
import { nameColor, toBase64 } from '~/utils'
import { defaultCategoryRows, type CategoryTemplateName } from '../categories'
import {
  FORMAT_NAME,
  FORMAT_VERSION,
  type WalletExport,
} from '../import/one.naito.wallet'
import { derivedId } from '../uuid'

export const ZONE = 'Europe/Zurich'

/**
 * A row as the export file holds it
 */
export type FileRow = Record<string, unknown>

/**
 * A local time in `ZONE`. A day is its midnight
 */
export type Time = DateTime

export function iso(time: Time) {
  return time.toUTC().toISO()!
}

function money(value: number) {
  return value.toFixed(4)
}

/**
 * A random generator drawing from a seed, so the same calls in the same order give the same wallet
 */
export class Random {
  private state: number

  constructor(seed: number) {
    this.state = seed >>> 0
  }

  /**
   * A number from 0, included, to 1, excluded. Mulberry32
   */
  random() {
    this.state = (this.state + 0x6d2b79f5) >>> 0
    let t = this.state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  uniform(lo: number, hi: number) {
    return lo + (hi - lo) * this.random()
  }

  /**
   * An integer from `lo` to `hi`, both included
   */
  int(lo: number, hi: number) {
    return lo + Math.floor(this.random() * (hi - lo + 1))
  }

  choice<T>(items: readonly T[]): T {
    return items[Math.floor(this.random() * items.length)]!
  }

  /**
   * `count` items drawn with replacement, each as likely as its weight
   */
  choices<T>(items: readonly T[], weights: number[], count: number): T[] {
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    return Array.from({ length: count }, () => {
      let roll = this.random() * total
      return items.find((_, i) => (roll -= weights[i]!) < 0) ?? items.at(-1)!
    })
  }

  bytes(length: number) {
    return Uint8Array.from({ length }, () => Math.floor(this.random() * 256))
  }
}

/**
 * Builds a demo wallet in the export format: a history running from `start` to `end`, as it was on `exportAt`
 *
 * A dated event in a script was written for a history ending on its anchor day. `fixed` moves it by the whole weeks between the anchor and `end`, so it keeps its weekday and stays inside the history
 */
export class WalletBuilder {
  readonly rng: Random
  readonly start: Time
  readonly now: Time
  private readonly exportAt: Time
  private readonly shift: Duration
  readonly years: number[]
  readonly accounts: FileRow[] = []
  readonly labels: FileRow[] = []
  readonly records: FileRow[] = []
  readonly recordLabels: FileRow[] = []
  readonly debts: FileRow[] = []
  private readonly planned: FileRow[] = []
  private readonly plannedEntries: FileRow[] = []
  private readonly plannedLabels: FileRow[] = []
  private readonly plannedShares: FileRow[] = []
  private readonly budgets: FileRow[] = []
  private readonly budgetLabels: FileRow[] = []
  private readonly budgetAmounts: FileRow[] = []
  readonly categories: FileRow[]
  // value of one unit of each account's currency in the wallet's
  private readonly rates = new Map<string, number>()
  private readonly key: Uint8Array
  private readonly walletId: string
  private readonly byName = new Map<string, string>()
  readonly byKey: Record<string, string>

  constructor(options: {
    start: Time
    end: Time
    exportAt?: Time
    anchor: Time
    seed: number
    template: CategoryTemplateName
  }) {
    this.rng = new Random(options.seed)
    this.start = options.start
      .setZone(ZONE)
      .startOf('day')
      .set({ hour: 9, minute: 30 })
    this.now = options.end.setZone(ZONE).startOf('day').set({ hour: 17 })
    this.exportAt = (options.exportAt ?? options.end)
      .setZone(ZONE)
      .startOf('day')
      .set({ hour: 17 })
    const weeks = Math.round(
      this.now.startOf('day').diff(options.anchor, 'weeks').weeks,
    )
    this.shift = Duration.fromObject({ weeks })
    this.years = []
    for (let y = this.start.year; y <= this.now.year; y++) {
      this.years.push(y)
    }
    this.key = this.rng.bytes(32)
    this.walletId = this.uid()
    this.categories = defaultCategoryRows(
      { id: this.walletId, idKey: this.key },
      options.template,
    ).map(({ id, categoryId, name, color, icon, key }) => ({
      id,
      ...(categoryId ? { categoryId } : {}),
      name,
      color,
      icon,
      ...(key ? { key } : {}),
    }))
    for (const category of this.categories) {
      if (!this.byName.has(category.name as string)) {
        this.byName.set(category.name as string, category.id as string)
      }
    }
    this.byKey = Object.fromEntries(
      this.categories
        .filter((c) => c.key)
        .map((c) => [c.key as string, c.id as string]),
    )
  }

  uid() {
    const bytes = this.rng.bytes(16)
    bytes[6] = (bytes[6]! & 0x0f) | 0x40
    bytes[8] = (bytes[8]! & 0x3f) | 0x80
    const hex = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
  }

  /**
   * A day in `ZONE`
   */
  day(year: number, month: number, day: number): Time {
    return DateTime.fromObject({ year, month, day }, { zone: ZONE })
  }

  /**
   * A day a script dated for a history ending on its anchor, moved to this history. See the class
   */
  fixed(year: number, month: number, day: number): Time {
    return this.day(year, month, day).plus(this.shift)
  }

  /**
   * Local time on `day`, a random daytime unless given
   */
  at(day: Time, hour?: number, minute?: number): Time {
    return day.startOf('day').set({
      hour:
        hour ??
        this.rng.choice([8, 9, 11, 12, 12, 13, 16, 17, 17, 18, 18, 19, 20]),
      minute: minute ?? this.rng.int(0, 59),
    })
  }

  /**
   * First day after the start falling on `day` of the month, and in `month` if given
   */
  firstAfterStart(day: number, month?: number): Time {
    let d = this.start.startOf('day').plus({ days: 1 })
    while (d.day !== day || (month && d.month !== month)) {
      d = d.plus({ days: 1 })
    }
    return d
  }

  /**
   * Amount in francs from `lo` to `hi`, rounded to `step`
   */
  chf(lo: number, hi: number, step = 0.05) {
    return round2(Math.round(this.rng.uniform(lo, hi) / step) * step)
  }

  /**
   * Id of the first category named `name`
   */
  category(name: string) {
    const id = this.byName.get(name)
    if (!id) {
      throw new Error(`No category named ${name}`)
    }
    return id
  }

  /**
   * Add a category the user made themselves, under the category named `parent` and in its colour, or at the root in `color`
   */
  addCategory(
    name: string,
    parent: string | null,
    icon: string,
    color?: string,
  ) {
    const row: FileRow = { id: this.uid() }
    if (parent) {
      row.categoryId = this.category(parent)
      color = this.categories.find((c) => c.id === row.categoryId)!
        .color as string
    }
    Object.assign(row, { name, color, icon })
    this.categories.push(row)
    if (!this.byName.has(name)) {
      this.byName.set(name, row.id as string)
    }
    return row.id as string
  }

  /**
   * Add an account. `rate` is the value of one unit of `currency` in the wallet's currency. `color` replaces the one derived from its name
   */
  addAccount(
    name: string,
    created: Time,
    options: { currency?: string; rate?: number; color?: string } = {},
  ) {
    const { currency = 'CHF', rate = 1 } = options
    const row: FileRow = {
      id: this.uid(),
      name,
      color: options.color ?? nameColor(name),
      currency,
    }
    if (rate !== 1) {
      row.rate = String(rate)
    }
    row.created = iso(created)
    this.accounts.push(row)
    this.rates.set(row.id as string, rate)
    return row.id as string
  }

  addLabel(name: string, created: Time) {
    const row = {
      id: this.uid(),
      name,
      color: nameColor(name),
      created: iso(created),
    }
    this.labels.push(row)
    return row.id
  }

  label(name: string) {
    return this.labels.find((l) => l.name === name)!.id as string
  }

  private createdFor(time: Time) {
    const created = time.plus({ minutes: this.rng.int(1, 600) })
    return iso(created < this.now ? created : this.now)
  }

  /**
   * Add a record. Left out before the start. `value` is my part, and each of `shares` is a debt id and a value split with that debt, negative when the person owes me. `shareId(debtId)` gives the id of the share on that debt, random when unset
   */
  add(
    account: string,
    category: string,
    value: number,
    time: Time,
    options: {
      description?: string | null
      payee?: string | null
      labels?: readonly string[]
      shares?: readonly [string, number][]
      shareId?: (debtId: string) => string
      extra?: FileRow
    } = {},
  ) {
    if (time < this.start) {
      return
    }
    const { id, ...extra } = options.extra ?? {}
    const row: FileRow = {
      id: id ?? this.uid(),
      accountId: account,
      categoryId: category,
      ...extra,
    }
    row.value = money(value)
    if (options.payee) {
      row.payee = options.payee
    }
    if (options.description) {
      row.description = options.description
    }
    row.datetime = iso(time)
    row.created = this.createdFor(time)
    this.records.push(row)
    for (const label of options.labels ?? []) {
      this.recordLabels.push({
        id: this.uid(),
        recordId: row.id,
        labelId: this.label(label),
      })
    }
    for (const [debtId, share] of options.shares ?? []) {
      const person = this.debts.find((d) => d.id === debtId)!.payee as string
      this.add(
        account,
        this.byKey[share < 0 ? 'debts_paid' : 'debts_received']!,
        share,
        time,
        {
          description: options.description,
          payee: person,
          labels: options.labels,
          extra: { id: options.shareId?.(debtId), debtId, shareOf: row.id },
        },
      )
    }
  }

  /**
   * Add a record typed in by hand, so with more or less detail. People are not consistent
   */
  spend(
    account: string,
    category: string,
    value: number,
    time: Time,
    description?: string | null,
    payee?: string | null,
    labels: readonly string[] = [],
  ) {
    if (description && payee) {
      const roll = this.rng.random()
      if (roll < 0.2) {
        description = null
      } else if (roll < 0.28) {
        payee = null
      }
    }
    this.add(account, category, value, time, { description, payee, labels })
  }

  /**
   * Move `amount` in the currency of `from`. Returns what `to` receives in its own
   */
  transfer(
    from: string,
    to: string,
    amount: number,
    time: Time,
    description?: string | null,
  ) {
    const a = this.uid()
    const b = this.uid()
    const received = round2(
      (amount * this.rates.get(from)!) / this.rates.get(to)!,
    )
    const transfers = this.byKey.transfers!
    this.add(from, transfers, -amount, time, {
      description,
      extra: { id: a, transferId: b },
    })
    this.add(to, transfers, received, time, {
      description,
      extra: { id: b, transferId: a },
    })
    return received
  }

  balance(account: string, day: Time, through?: Time) {
    const cut = iso(through ?? day.startOf('day').set({ hour: 23, minute: 59 }))
    let sum = 0
    for (const r of this.records) {
      if (r.accountId === account && (r.datetime as string) <= cut) {
        sum += Number(r.value)
      }
    }
    return sum
  }

  occurrences(start: Time, rule: string | null) {
    if (!rule) {
      return [start]
    }
    const parts = Object.fromEntries(rule.split(';').map((p) => p.split('=')))
    const step = parts.FREQ === 'YEARLY' ? 12 : Number(parts.INTERVAL ?? 1)
    const count = Number(parts.COUNT ?? 10_000)
    const out: Time[] = []
    for (let i = 0; out.length < count; i++) {
      const date = start.plus({ months: step * i })
      if (date > this.now) {
        break
      }
      out.push(date)
    }
    return out
  }

  /**
   * Add a planned payment and the records validated from it. `skip` holds the months, as YYYY-MM, whose occurrence was skipped. `amounts` gives the value of a date when it varies. `shares` splits each occurrence with debts, as in `add`
   */
  plan(
    description: string,
    account: string,
    category: string,
    value: number,
    startDay: Time,
    rule: string | null,
    options: {
      payee?: string
      auto?: boolean
      labels?: readonly string[]
      skip?: ReadonlySet<string>
      amounts?: (date: Time) => number
      shares?: readonly [string, number][]
    } = {},
  ) {
    const key = this.rng.bytes(32)
    const id = this.uid()
    const start = startDay.startOf('day').set({ hour: 12 })
    const row: FileRow = {
      id,
      accountId: account,
      categoryId: category,
      value: money(value),
      description,
    }
    if (options.payee) {
      row.payee = options.payee
    }
    row.startDate = iso(start)
    if (rule) {
      row.recurrenceRule = rule
    }
    const early = this.start.plus({ days: this.rng.int(0, 3), hours: 1 })
    const late = start.minus({ days: 2 })
    Object.assign(row, {
      timezone: ZONE,
      autoValidate: options.auto ?? false,
      idKey: toBase64(key),
      created: iso(early < late ? early : late),
    })
    this.planned.push(row)
    for (const label of options.labels ?? []) {
      this.plannedLabels.push({
        id: this.uid(),
        plannedId: id,
        labelId: this.label(label),
      })
    }
    for (const [debtId, share] of options.shares ?? []) {
      this.plannedShares.push({
        id: this.uid(),
        plannedId: id,
        debtId,
        value: money(share),
      })
    }
    for (const date of this.occurrences(start, rule)) {
      const stamp = iso(date)
      if (options.skip?.has(date.toFormat('yyyy-MM'))) {
        this.plannedEntries.push({
          id: derivedId(key, `entry:${stamp}`),
          plannedId: id,
          plannedDate: stamp,
        })
        continue
      }
      // the ids the app gives the record and shares of an occurrence it validates
      this.add(
        account,
        category,
        options.amounts ? options.amounts(date) : value,
        date,
        {
          description,
          payee: options.payee,
          labels: options.labels,
          shares: options.shares,
          shareId: (debtId) => derivedId(key, `share:${debtId}:${stamp}`),
          extra: { id: derivedId(key, `records:${stamp}`), plannedId: id },
        },
      )
    }
  }

  /**
   * Add a budget. `start` and `end` are local days: the start of its first period, and the end of its last, excluded. A null `rule` makes a single period. `amounts` holds a local day and a positive value for each change, each day the start of a period
   */
  addBudget(
    name: string | null,
    start: Time,
    rule: string | null,
    amounts: readonly [Time, number][],
    options: {
      end?: Time
      category?: string | null
      labels?: readonly string[]
      income?: boolean
      recordValue?: number | null
      created?: Time
    } = {},
  ) {
    const key = this.rng.bytes(32)
    const id = this.uid()
    const row: FileRow = { id }
    if (options.category) {
      row.categoryId = options.category
    }
    if (name) {
      row.name = name
    }
    row.income = options.income ?? false
    if (options.recordValue) {
      row.recordValue = money(options.recordValue)
    }
    row.startDate = iso(start.startOf('day'))
    if (rule) {
      row.recurrenceRule = rule
    }
    row.timezone = ZONE
    if (options.end) {
      row.endDate = iso(options.end.startOf('day'))
    }
    const created = start
      .startOf('day')
      .plus({ days: this.rng.int(0, 3), hours: 20 })
    Object.assign(row, {
      idKey: toBase64(key),
      created: iso(
        options.created ?? (created < this.now ? created : this.now),
      ),
    })
    this.budgets.push(row)
    for (const label of options.labels ?? []) {
      this.budgetLabels.push({
        id: this.uid(),
        budgetId: id,
        labelId: this.label(label),
      })
    }
    for (const [day, value] of amounts) {
      const stamp = iso(day.startOf('day'))
      this.budgetAmounts.push({
        id: derivedId(key, `amount:${stamp}`),
        budgetId: id,
        from: stamp,
        value: money(value),
      })
    }
    return id
  }

  /**
   * Total of the records a budget on `category` and `labels` counts, from local day `start` to `end`, excluded, as a positive amount. Records match the way `budgetMatcher` in app/lib/budgets.ts matches them
   */
  spent(start: Time, end: Time, match: BudgetMatch = {}) {
    const { category, labels = [], income = false } = match
    const within = new Set([category])
    let grew = Boolean(category)
    while (grew) {
      grew = false
      for (const c of this.categories) {
        if (within.has(c.categoryId as string) && !within.has(c.id as string)) {
          within.add(c.id as string)
          grew = true
        }
      }
    }
    const labelIds = new Set(labels.map((l) => this.label(l)))
    const labelled = new Map<string, Set<string>>()
    for (const l of this.recordLabels) {
      const set = labelled.get(l.recordId as string) ?? new Set()
      set.add(l.labelId as string)
      labelled.set(l.recordId as string, set)
    }
    const excluded = [this.byKey.transfers, this.byKey.adjustments]
    const from = iso(start.startOf('day'))
    const to = iso(end.startOf('day'))
    let total = 0
    for (const r of this.records) {
      const value = Number(r.value)
      if (
        from <= (r.datetime as string) &&
        (r.datetime as string) < to &&
        value > 0 === income &&
        !excluded.includes(r.categoryId as string) &&
        (!category || within.has(r.categoryId as string)) &&
        (labelIds.size === 0 ||
          [...(labelled.get(r.id as string) ?? [])].some((l) =>
            labelIds.has(l),
          ))
      ) {
        total += value
      }
    }
    return Math.abs(total)
  }

  /**
   * One budget amount per calendar year from `start`: what the records `spent` matches came to that year per `months` months, rounded up to `step`. A year with the same amount as the year before adds none
   */
  yearlyAmounts(
    start: Time,
    months: number,
    step: number,
    match: BudgetMatch = {},
  ) {
    const amounts: [Time, number][] = []
    const thisMonth = this.now.startOf('month')
    for (let y = start.year; y <= this.now.year; y++) {
      const january = this.day(y, 1, 1)
      const from = start > january ? start : january
      const nextJanuary = this.day(y + 1, 1, 1)
      const to = nextJanuary < thisMonth ? nextJanuary : thisMonth
      const length = (to.year - from.year) * 12 + to.month - from.month
      if (length < 1) {
        continue
      }
      const value =
        Math.ceil(((this.spent(from, to, match) / length) * months) / step) *
        step
      if (amounts.length === 0 || amounts.at(-1)![1] !== value) {
        amounts.push([from, value])
      }
    }
    return amounts
  }

  /**
   * Add a debt without records. The file leaves it out until a record or a planned payment is on it
   */
  newDebt(person: string, description: string, created: Time, closed = false) {
    const row = {
      id: this.uid(),
      payee: person,
      description,
      closed,
      created: iso(created),
    }
    this.debts.push(row)
    return row.id
  }

  closeDebt(id: string) {
    this.debts.find((d) => d.id === id)!.closed = true
  }

  /**
   * Add a debt with its records, each an account, a time, a value and a description. Left out if it started before the start
   */
  debt(
    person: string,
    description: string,
    closed: boolean,
    rows: [string, Time, number, string | null][],
  ) {
    if (rows[0]![1] < this.start) {
      return null
    }
    const id = this.newDebt(person, description, rows[0]![1], closed)
    for (const [account, time, value, desc] of rows) {
      this.add(
        account,
        this.byKey[value < 0 ? 'debts_paid' : 'debts_received']!,
        value,
        time,
        {
          description: desc,
          payee: person,
          extra: { debtId: id },
        },
      )
    }
    return id
  }

  /**
   * Build the export as it was on the export day
   */
  build(name: string): WalletExport {
    const exportAt = iso(this.exportAt)
    this.records.sort((a, b) =>
      (a.datetime as string) < (b.datetime as string)
        ? -1
        : a.datetime === b.datetime
          ? 0
          : 1,
    )
    const records = this.records
      .filter((r) => (r.datetime as string) <= exportAt)
      .map((r): FileRow => ({
        ...r,
        created: (r.created as string) < exportAt ? r.created : exportAt,
      }))
    const keptRecords = new Set(records.map((r) => r.id))
    const recordLabels = this.recordLabels.filter((l) =>
      keptRecords.has(l.recordId),
    )
    const planned = this.planned.filter(
      (p) => (p.created as string) <= exportAt,
    )
    const keptPlanned = new Set(planned.map((p) => p.id))
    const plannedLabels = this.plannedLabels.filter((l) =>
      keptPlanned.has(l.plannedId),
    )
    const plannedShares = this.plannedShares.filter((s) =>
      keptPlanned.has(s.plannedId),
    )
    // a debt is in the file once a record or a planned payment is on it, and closed only if it was settled by the export
    const usedDebts = new Set([
      ...records.filter((r) => r.debtId).map((r) => r.debtId),
      ...plannedShares.map((s) => s.debtId),
    ])
    const openDebts = new Set(
      this.records
        .filter((r) => (r.datetime as string) > exportAt && r.debtId)
        .map((r) => r.debtId),
    )
    const debts = this.debts
      .filter((d) => usedDebts.has(d.id))
      .map((d) => ({ ...d, closed: Boolean(d.closed) && !openDebts.has(d.id) }))
    const plannedEntries = this.plannedEntries.filter(
      (e) =>
        keptPlanned.has(e.plannedId) && (e.plannedDate as string) <= exportAt,
    )
    const labels = this.labels.filter((l) => (l.created as string) <= exportAt)
    const budgets = this.budgets.filter(
      (b) => (b.created as string) <= exportAt,
    )
    const keptBudgets = new Map(budgets.map((b) => [b.id, b.startDate]))
    const budgetLabels = this.budgetLabels.filter((l) =>
      keptBudgets.has(l.budgetId),
    )
    // the user sets an amount when its period starts, so a later amount isn't in the file yet. The first amount comes with the budget
    const budgetAmounts = this.budgetAmounts.filter(
      (a) =>
        keptBudgets.has(a.budgetId) &&
        ((a.from as string) <= exportAt ||
          a.from === keptBudgets.get(a.budgetId)),
    )
    return {
      formatName: FORMAT_NAME,
      formatVersion: FORMAT_VERSION,
      exportedAt: exportAt,
      data: {
        wallet: {
          id: this.walletId,
          idKey: toBase64(this.key),
          name,
          currency: 'CHF',
          created: iso(this.start.minus({ minutes: 5 })),
        },
        contents: {
          accounts: this.accounts,
          categories: this.categories,
          labels,
          debts,
          planned,
          planned_entries: plannedEntries,
          planned_labels: plannedLabels,
          planned_shares: plannedShares,
          records,
          record_labels: recordLabels,
          budgets,
          budget_labels: budgetLabels,
          budget_amounts: budgetAmounts,
        },
      },
    }
  }
}

/**
 * Which records a budget counts, see `WalletBuilder.spent`
 */
export interface BudgetMatch {
  category?: string | null
  labels?: readonly string[]
  income?: boolean
}

export function round2(value: number) {
  return Math.round(value * 100) / 100
}
