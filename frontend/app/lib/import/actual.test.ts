import { DateTime } from 'luxon'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import type * as schema from '~/db/schema'
import { contentRows, type Row } from '~/sync/registry'
import { defaultCategoryId } from '../categories'
import { unsettledOccurrences } from '../planned'
import { deviceZone, occurrenceId } from '../recurrence'
import { readImportFile } from './file'
import type { ImportDetection } from './types'

const WALLET = {
  id: '00000000-0000-4000-8000-000000000001',
  idKey: new Uint8Array(32).fill(3),
}

const category = (path: string) => defaultCategoryId(WALLET.idKey, path)

// the tables of an Actual budget we read, as Actual's migrations leave them
const TABLES = [
  `CREATE TABLE accounts (id TEXT PRIMARY KEY, account_id TEXT, name TEXT, balance_current INTEGER, balance_available INTEGER, balance_limit INTEGER, mask TEXT, official_name TEXT, subtype TEXT, bank TEXT, offbudget INTEGER DEFAULT 0, closed INTEGER DEFAULT 0, tombstone INTEGER DEFAULT 0, sort_order REAL, type TEXT, account_sync_source TEXT, last_sync text, last_reconciled text, bank_sync_status text, account_group_id TEXT DEFAULT NULL)`,
  `CREATE TABLE transactions (id TEXT PRIMARY KEY, isParent INTEGER DEFAULT 0, isChild INTEGER DEFAULT 0, acct TEXT, category TEXT, amount INTEGER, description TEXT, notes TEXT, date INTEGER, financial_id TEXT, type TEXT, location TEXT, error TEXT, imported_description TEXT, starting_balance_flag INTEGER DEFAULT 0, transferred_id TEXT, sort_order REAL, tombstone INTEGER DEFAULT 0, cleared INTEGER DEFAULT 1, pending INTEGER DEFAULT 0, parent_id TEXT, schedule TEXT, reconciled INTEGER DEFAULT 0, raw_synced_data text)`,
  `CREATE TABLE categories (id TEXT PRIMARY KEY, name TEXT, is_income INTEGER DEFAULT 0, cat_group TEXT, sort_order REAL, tombstone INTEGER DEFAULT 0, hidden BOOLEAN NOT NULL DEFAULT 0, template_settings JSON DEFAULT '{"source": "notes"}', cleanup_def TEXT DEFAULT NULL)`,
  `CREATE TABLE category_groups (id TEXT PRIMARY KEY, name TEXT, is_income INTEGER DEFAULT 0, sort_order REAL, tombstone INTEGER DEFAULT 0, hidden BOOLEAN NOT NULL DEFAULT 0)`,
  `CREATE TABLE category_mapping (id TEXT PRIMARY KEY, transferId TEXT)`,
  `CREATE TABLE payees (id TEXT PRIMARY KEY, name TEXT, category TEXT, tombstone INTEGER DEFAULT 0, transfer_acct TEXT, favorite INTEGER DEFAULT 0 DEFAULT FALSE, learn_categories BOOLEAN DEFAULT 1)`,
  `CREATE TABLE payee_mapping (id TEXT PRIMARY KEY, targetId TEXT)`,
  `CREATE TABLE schedules (id TEXT PRIMARY KEY, rule TEXT, active INTEGER DEFAULT 0, completed INTEGER DEFAULT 0, posts_transaction INTEGER DEFAULT 0, tombstone INTEGER DEFAULT 0, name TEXT DEFAULT NULL, custom_upcoming_length TEXT DEFAULT NULL, sort_order REAL DEFAULT 0)`,
  `CREATE TABLE schedules_next_date (id TEXT PRIMARY KEY, schedule_id TEXT, local_next_date INTEGER, local_next_date_ts INTEGER, base_next_date INTEGER, base_next_date_ts INTEGER, tombstone INTEGER DEFAULT 0)`,
  `CREATE TABLE rules (id TEXT PRIMARY KEY, stage TEXT, conditions TEXT, actions TEXT, tombstone INTEGER DEFAULT 0, conditions_op TEXT DEFAULT 'and')`,
  `CREATE TABLE tags (id TEXT PRIMARY KEY, tag TEXT UNIQUE, color TEXT, description TEXT, tombstone integer DEFAULT 0, hidden BOOLEAN DEFAULT 0)`,
  `CREATE TABLE preferences (id TEXT PRIMARY KEY, value TEXT)`,
]

type Values = Record<string, SQLInputValue>

interface Schedule {
  id: string
  name?: string
  /**
   * Rule conditions, under Actual's public field names. We store them under its internal names, as Actual does
   */
  conditions: { op: string; field: string; value: unknown }[]
  actions?: { op: string; field?: string; value: unknown }[]
  nextDate: number
  completed?: boolean
  postsTransaction?: boolean
}

interface Budget {
  accounts?: Values[]
  groups?: Values[]
  categories?: Values[]
  categoryMapping?: Record<string, string>
  payees?: Values[]
  payeeMapping?: Record<string, string>
  transactions?: Values[]
  schedules?: Schedule[]
  tags?: Values[]
  currency?: string
}

const CHECKING: Values = { id: 'checking', name: 'Checking', sort_order: 1 }
const SAVINGS: Values = {
  id: 'savings',
  name: 'Savings',
  sort_order: 2,
  offbudget: 1,
}

// the groups and categories of a new Actual budget
const STARTER_GROUPS: Values[] = [
  { id: 'usual', name: 'Usual Expenses', sort_order: 1 },
  { id: 'income-group', name: 'Income', is_income: 1, sort_order: 2 },
  { id: 'investments', name: 'Investments and Savings', sort_order: 3 },
]
const STARTER_CATEGORIES: Values[] = [
  { id: 'food', name: 'Food', cat_group: 'usual', sort_order: 1 },
  { id: 'general', name: 'General', cat_group: 'usual', sort_order: 2 },
  { id: 'bills', name: 'Bills', cat_group: 'usual', sort_order: 3 },
  {
    id: 'flexible',
    name: 'Bills (Flexible)',
    cat_group: 'usual',
    sort_order: 4,
  },
  { id: 'income', name: 'Income', is_income: 1, cat_group: 'income-group' },
  {
    id: 'starting',
    name: 'Starting Balances',
    is_income: 1,
    cat_group: 'income-group',
  },
  { id: 'saving', name: 'Savings', cat_group: 'investments' },
]

const PAYEES: Values[] = [
  { id: 'shop', name: 'Shop' },
  { id: 'landlord', name: 'Landlord' },
  { id: 'to-checking', name: '', transfer_acct: 'checking' },
  { id: 'to-savings', name: '', transfer_acct: 'savings' },
]

let transactionNumber = 0

/**
 * A transaction of the budget, an expense of 5 for food at the shop on December 6th 2026 unless told otherwise
 */
function transaction(values: Values = {}): Values {
  transactionNumber += 1
  return {
    id: `transaction-${transactionNumber}`,
    acct: 'checking',
    category: 'food',
    amount: -500,
    description: 'shop',
    date: 20261206,
    ...values,
  }
}

const recurring = (start: string, values: object = {}) => ({
  start,
  frequency: 'monthly',
  interval: 1,
  patterns: [],
  skipWeekend: false,
  weekendSolveMode: 'after',
  endMode: 'never',
  endOccurrences: 1,
  endDate: start,
  ...values,
})

// Actual stores rule conditions under the column names of its transactions table
const INTERNAL_FIELDS: Record<string, string> = {
  account: 'acct',
  payee: 'description',
}

function database(budget: Budget): Uint8Array {
  const db = new DatabaseSync(':memory:')
  TABLES.forEach((statement) => db.exec(statement))
  const insert = (table: string, rows: Values[] = []) => {
    for (const row of rows) {
      const columns = Object.keys(row)
      db.prepare(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
      ).run(...Object.values(row))
    }
  }
  const categories = budget.categories ?? STARTER_CATEGORIES
  const payees = budget.payees ?? PAYEES
  insert('accounts', budget.accounts ?? [CHECKING, SAVINGS])
  insert('category_groups', budget.groups ?? STARTER_GROUPS)
  insert('categories', categories)
  // Actual maps every category and payee to itself until the user merges it into another
  const mapping = (ids: string[], merged: Record<string, string> = {}) =>
    ids.map((id) => ({ id, transferId: merged[id] ?? id }))
  insert(
    'category_mapping',
    mapping(
      categories.map((row) => String(row.id)),
      budget.categoryMapping,
    ),
  )
  insert(
    'payee_mapping',
    mapping(
      payees.map((row) => String(row.id)),
      budget.payeeMapping,
    ).map(({ id, transferId }) => ({ id, targetId: transferId })),
  )
  insert('payees', payees)
  insert('transactions', budget.transactions ?? [transaction()])
  insert('tags', budget.tags)
  for (const schedule of budget.schedules ?? []) {
    const internal = schedule.conditions.map((condition) => ({
      ...condition,
      field: INTERNAL_FIELDS[condition.field] ?? condition.field,
    }))
    insert('rules', [
      {
        id: `rule-${schedule.id}`,
        conditions: JSON.stringify(internal),
        actions: JSON.stringify([
          { op: 'link-schedule', value: schedule.id },
          ...(schedule.actions ?? []),
        ]),
      },
    ])
    insert('schedules', [
      {
        id: schedule.id,
        rule: `rule-${schedule.id}`,
        name: schedule.name ?? null,
        completed: schedule.completed ? 1 : 0,
        posts_transaction: schedule.postsTransaction ? 1 : 0,
      },
    ])
    insert('schedules_next_date', [
      {
        id: `next-${schedule.id}`,
        schedule_id: schedule.id,
        local_next_date: schedule.nextDate,
        local_next_date_ts: 1,
        base_next_date: schedule.nextDate,
        base_next_date_ts: 1,
      },
    ])
  }
  if (budget.currency !== undefined) {
    insert('preferences', [
      { id: 'defaultCurrencyCode', value: budget.currency },
    ])
  }
  const bytes = db.serialize()
  db.close()
  return bytes
}

/**
 * An export of the budget, as Actual's "Export data" writes it
 */
function exported(budget: Budget = {}, name = 'My Finances'): File {
  const zip = XLSX.CFB.utils.cfb_new({ fileType: 'zip' })
  XLSX.CFB.utils.cfb_add(zip, 'db.sqlite', database(budget))
  XLSX.CFB.utils.cfb_add(
    zip,
    'metadata.json',
    new TextEncoder().encode(
      JSON.stringify({
        id: 'My-Finances-1a2b3c4',
        budgetName: name,
        resetClock: true,
      }),
    ),
  )
  const bytes = new Uint8Array(
    XLSX.CFB.write(zip, { fileType: 'zip', type: 'array' }),
  )
  return new File([bytes], 'My-Finances-1a2b3c4.zip')
}

async function detect(file: File): Promise<ImportDetection> {
  const read = await readImportFile(file)
  if (read.kind !== 'detection') {
    throw new Error('Not read as a wallet export')
  }
  return read.detection
}

async function build(budget: Budget = {}) {
  return (await detect(exported(budget))).build(WALLET, 'EUR')
}

async function records(budget: Budget): Promise<Row[]> {
  return contentRows(await build(budget), 'records')
}

const day = (month: number, date: number) => new Date(2026, month - 1, date)

describe('the Actual Budget format', () => {
  it('recognises an Actual export and proposes its name and currency for the wallet', async () => {
    const detection = await detect(
      exported({
        transactions: [transaction(), transaction()],
        currency: 'CHF',
      }),
    )

    expect(detection).toMatchObject({
      formatName: 'actual',
      recordCount: 2,
      wallet: { name: 'My Finances', currency: 'CHF' },
    })
  })

  it('proposes no currency for a budget that has none', async () => {
    const detection = await detect(exported({ currency: '' }))

    expect(detection.wallet.currency).toBeNull()
  })

  it('reads the database of an export on its own', async () => {
    const file = new File([new Uint8Array(database({}))], 'db.sqlite')

    expect((await detect(file)).formatName).toBe('actual')
  })
})

describe('an Actual account', () => {
  it('takes the currency of the wallet, closed and off-budget ones too, without deleted ones', async () => {
    const accounts = contentRows(
      await build({
        accounts: [
          CHECKING,
          SAVINGS,
          { id: 'old', name: 'Old card', closed: 1, sort_order: 3 },
          { id: 'gone', name: 'Gone', tombstone: 1, sort_order: 4 },
        ],
      }),
      'accounts',
    )

    expect(accounts.map(({ name, currency }) => ({ name, currency }))).toEqual([
      { name: 'Checking', currency: 'EUR' },
      { name: 'Savings', currency: 'EUR' },
      { name: 'Old card', currency: 'EUR' },
    ])
  })
})

describe('an Actual category', () => {
  it('becomes the default category of the same meaning when it is one of the starter categories', async () => {
    const rows = await records({
      transactions: [
        transaction({ category: 'food' }),
        transaction({ category: 'income', amount: 300000 }),
        transaction({ category: 'saving' }),
        transaction({ category: 'starting', amount: 10000 }),
      ],
    })

    expect(rows.map((row) => row.categoryId)).toEqual([
      category('Food, drinks'),
      category('Income'),
      category('Investments/Savings'),
      category('Adjustments'),
    ])
  })

  it('keeps its name under its group otherwise, and a group with a default meaning becomes that category', async () => {
    const categories = contentRows(
      await build({
        categories: [
          ...STARTER_CATEGORIES,
          {
            id: 'salary',
            name: 'Salary',
            is_income: 1,
            cat_group: 'income-group',
          },
        ],
      }),
      'categories',
    )
    const named = (name: string) => categories.find((row) => row.name === name)

    expect(named('Usual Expenses')).toMatchObject({
      categoryId: null,
      key: null,
    })
    expect(named('Bills')!.categoryId).toBe(named('Usual Expenses')!.id)
    expect(named('Salary')!.categoryId).toBe(category('Income'))
    expect(named('Food')).toBeUndefined()
  })

  it('follows the category it was merged into', async () => {
    const contents = await build({
      categoryMapping: { general: 'bills' },
      transactions: [transaction({ category: 'general' })],
    })
    const [row] = contentRows(contents, 'records')
    const categories = contentRows(contents, 'categories')

    expect(row!.categoryId).toBe(
      categories.find((category) => category.name === 'Bills')!.id,
    )
  })

  it('leaves its transactions to income or to others by their sign when it is deleted', async () => {
    const rows = await records({
      categories: [
        ...STARTER_CATEGORIES,
        { id: 'gone', name: 'Gone', cat_group: 'usual', tombstone: 1 },
      ],
      transactions: [
        transaction({ category: 'gone', amount: -500 }),
        transaction({ category: null, amount: 500 }),
      ],
    })

    expect(rows.map((row) => row.categoryId)).toEqual([
      category('Others'),
      category('Income'),
    ])
  })
})

describe('an Actual transaction', () => {
  it('keeps its amount, day, payee and notes', async () => {
    const [row] = await records({
      transactions: [
        transaction({
          amount: -1234,
          date: 20261203,
          notes: 'Weekly groceries',
        }),
      ],
    })

    expect(row).toMatchObject({
      accountId: expect.any(String),
      value: '-12.34',
      datetime: day(12, 3),
      payee: 'Shop',
      description: 'Weekly groceries',
    })
  })

  it('takes the payee it was merged into, or the text the bank gave when it has none', async () => {
    const rows = await records({
      payees: [...PAYEES, { id: 'shop-2', name: 'SHOP 2' }],
      payeeMapping: { 'shop-2': 'shop' },
      transactions: [
        transaction({ description: 'shop-2' }),
        transaction({
          description: null,
          imported_description: 'CARD 1234 MIGROS',
        }),
      ],
    })

    expect(rows.map((row) => row.payee)).toEqual(['Shop', 'CARD 1234 MIGROS'])
  })

  it('gets a label for each tag in its notes, and keeps the notes as written', async () => {
    const contents = await build({
      tags: [{ id: 'tag-1', tag: 'trip', color: '#ff0000' }],
      transactions: [
        transaction({ notes: 'Dinner #trip #food ##notatag' }),
        transaction({ notes: 'Lunch #trip' }),
      ],
    })
    const labels = contentRows(contents, 'labels')
    const links = contentRows(contents, 'record_labels')
    const [dinner, lunch] = contentRows(contents, 'records')
    const labelsOf = (record: Row) =>
      links
        .filter((link) => link.recordId === record.id)
        .map((link) => labels.find((label) => label.id === link.labelId)!.name)

    expect(dinner!.description).toBe('Dinner #trip #food ##notatag')
    expect(labels.map(({ name, color }) => ({ name, color }))).toEqual([
      { name: 'trip', color: '#ff0000' },
      { name: 'food', color: expect.any(String) },
    ])
    expect(labelsOf(dinner!)).toEqual(['trip', 'food'])
    expect(labelsOf(lunch!)).toEqual(['trip'])
  })

  it('is a transfer paired with its other half, keeping the category Actual gave it', async () => {
    const [out, into] = await records({
      transactions: [
        transaction({
          id: 'out',
          description: 'to-savings',
          category: 'saving',
          amount: -10000,
          transferred_id: 'in',
        }),
        transaction({
          id: 'in',
          acct: 'savings',
          description: 'to-checking',
          category: null,
          amount: 10000,
          transferred_id: 'out',
        }),
      ],
    })

    expect(out).toMatchObject({
      transferId: into!.id,
      payee: null,
      categoryId: category('Investments/Savings'),
    })
    expect(into).toMatchObject({
      transferId: out!.id,
      payee: null,
      categoryId: category('Transfers'),
    })
  })

  it('stays a transfer without a pair when its other half is deleted', async () => {
    const rows = await records({
      transactions: [
        transaction({
          id: 'out',
          description: 'to-savings',
          category: null,
          transferred_id: 'in',
        }),
        transaction({
          id: 'in',
          acct: 'savings',
          description: 'to-checking',
          category: null,
          transferred_id: 'out',
          tombstone: 1,
        }),
      ],
    })

    expect(rows).toEqual([
      expect.objectContaining({
        transferId: null,
        categoryId: category('Transfers'),
      }),
    ])
  })

  it('without a category is an adjustment when it is a starting balance', async () => {
    const [row] = await records({
      transactions: [
        transaction({ category: null, starting_balance_flag: 1, amount: 5000 }),
      ],
    })

    expect(row!.categoryId).toBe(category('Adjustments'))
  })

  it('is left out when it is deleted, or has no account or day as Actual hides them', async () => {
    const rows = await records({
      transactions: [
        transaction({ id: 'kept' }),
        transaction({ tombstone: 1 }),
        transaction({ acct: null }),
        transaction({ acct: 'gone' }),
        transaction({ date: null }),
      ],
    })

    expect(rows).toHaveLength(1)
  })
})

describe('an Actual split transaction', () => {
  const parent = transaction({
    id: 'parent',
    isParent: 1,
    category: null,
    amount: -3000,
    notes: 'Supermarket #weekly',
  })

  it('becomes one record per part, each with the notes of the whole before its own', async () => {
    const rows = await records({
      transactions: [
        parent,
        transaction({
          isChild: 1,
          parent_id: 'parent',
          amount: -2000,
          category: 'food',
        }),
        transaction({
          isChild: 1,
          parent_id: 'parent',
          amount: -1000,
          category: 'general',
          notes: 'Soap',
        }),
      ],
    })

    expect(
      rows.map(({ value, description }) => ({ value, description })),
    ).toEqual([
      { value: '-20', description: 'Supermarket #weekly' },
      { value: '-10', description: 'Supermarket #weekly – Soap' },
    ])
  })

  it('leaves out the parts of a deleted whole, and parts without a whole', async () => {
    const rows = await records({
      transactions: [
        { ...parent, tombstone: 1 },
        transaction({ isChild: 1, parent_id: 'parent' }),
        transaction({ isChild: 1, parent_id: null }),
      ],
    })

    expect(rows).toEqual([])
  })

  it('is kept whole when it has no parts left', async () => {
    const rows = await records({ transactions: [parent] })

    expect(rows.map((row) => row.value)).toEqual(['-30'])
  })
})

describe('an Actual schedule', () => {
  // rent of 1200 from the landlord on the first of each month since September. September and November are paid, November two days early, October was skipped, and December is overdue
  const rent: Schedule = {
    id: 'rent',
    name: 'Rent',
    conditions: [
      { op: 'is', field: 'payee', value: 'landlord' },
      { op: 'is', field: 'account', value: 'checking' },
      { op: 'isapprox', field: 'date', value: recurring('2026-09-01') },
      { op: 'isapprox', field: 'amount', value: -120000 },
    ],
    actions: [
      { op: 'set', field: 'category', value: 'bills' },
      { op: 'set', field: 'notes', value: 'Flat #home' },
    ],
    nextDate: 20261201,
  }
  const payment = (date: number, values: Values = {}) =>
    transaction({
      description: 'landlord',
      category: 'bills',
      amount: -120000,
      date,
      schedule: 'rent',
      ...values,
    })

  async function planned(budget: Budget) {
    const contents = await build(budget)
    return {
      contents,
      planned: contentRows(contents, 'planned') as unknown as schema.Planned[],
      records: contentRows(contents, 'records') as unknown as schema.Record[],
      entries: contentRows(
        contents,
        'planned_entries',
      ) as unknown as schema.PlannedEntry[],
    }
  }

  it('becomes a planned payment on the same schedule', async () => {
    const { planned: rows, contents } = await planned({ schedules: [rent] })
    const categories = contentRows(contents, 'categories')

    expect(rows).toEqual([
      expect.objectContaining({
        payee: 'Landlord',
        description: 'Rent',
        value: '-1200',
        categoryId: categories.find((row) => row.name === 'Bills')!.id,
        toAccountId: null,
        startDate: day(9, 1),
        recurrenceRule: 'FREQ=MONTHLY',
        timezone: deviceZone(),
        autoValidate: false,
      }),
    ])
    expect(contentRows(contents, 'planned_labels')).toHaveLength(1)
  })

  it('makes each of its transactions the nearest occurrence, and leaves only the overdue one unsettled', async () => {
    const {
      planned: rows,
      records,
      entries,
    } = await planned({
      schedules: [rent],
      transactions: [payment(20260901), payment(20261030)],
    })
    const [rentPlanned] = rows

    expect(records.map((row) => row.id)).toEqual([
      occurrenceId(rentPlanned!.idKey, day(9, 1), 'records'),
      occurrenceId(rentPlanned!.idKey, day(11, 1), 'records'),
    ])
    expect(records.map((row) => row.datetime)).toEqual([day(9, 1), day(10, 30)])
    expect(records.every((row) => row.plannedId === rentPlanned!.id)).toBe(true)
    expect(
      unsettledOccurrences(
        rentPlanned!,
        records,
        entries,
        day(1, 1),
        day(12, 31),
      ),
    ).toEqual([day(12, 1)])
  })

  it('is a planned transfer when its payee is an account, with each half of a payment as its occurrence', async () => {
    const saving: Schedule = {
      id: 'saving',
      conditions: [
        { op: 'is', field: 'payee', value: 'to-savings' },
        { op: 'is', field: 'account', value: 'checking' },
        { op: 'is', field: 'date', value: recurring('2026-11-25') },
        { op: 'is', field: 'amount', value: -5000 },
      ],
      nextDate: 20261225,
      postsTransaction: true,
    }
    const { planned: rows, records } = await planned({
      schedules: [saving],
      transactions: [
        transaction({
          id: 'out',
          description: 'to-savings',
          category: null,
          amount: -5000,
          date: 20261125,
          transferred_id: 'in',
          schedule: 'saving',
        }),
        transaction({
          id: 'in',
          acct: 'savings',
          description: 'to-checking',
          category: null,
          amount: 5000,
          date: 20261125,
          transferred_id: 'out',
          schedule: 'saving',
        }),
      ],
    })
    const [transfer] = rows

    expect(transfer).toMatchObject({
      payee: null,
      value: '-50',
      categoryId: category('Transfers'),
      autoValidate: true,
    })
    expect(transfer!.toAccountId).toBe(records[1]!.accountId)
    expect(records.map((row) => row.id)).toEqual([
      occurrenceId(transfer!.idKey, day(11, 25), 'records'),
      occurrenceId(transfer!.idKey, day(11, 25), 'records:in'),
    ])
  })

  it('becomes two planned payments when it pays both on days of the month and on weekdays', async () => {
    const twice: Schedule = {
      id: 'twice',
      name: 'Cleaning',
      conditions: [
        { op: 'is', field: 'account', value: 'checking' },
        {
          op: 'isapprox',
          field: 'date',
          value: recurring('2026-11-01', {
            patterns: [
              { type: 'day', value: 15 },
              { type: 'FR', value: -1 },
            ],
          }),
        },
        { op: 'is', field: 'amount', value: -8000 },
      ],
      nextDate: 20261215,
    }
    const { planned: rows } = await planned({ schedules: [twice] })

    expect(
      rows.map(({ description, recurrenceRule }) => ({
        description,
        recurrenceRule,
      })),
    ).toEqual([
      { description: 'Cleaning', recurrenceRule: 'FREQ=MONTHLY;BYMONTHDAY=15' },
      { description: 'Cleaning', recurrenceRule: 'FREQ=MONTHLY;BYDAY=-1FR' },
    ])
  })

  it('ends on its last occurrence when it is completed', async () => {
    // three payments, the second one skipped. Actual keeps the last occurrence as the next date of a schedule that ran out of them
    const weekly: Schedule = {
      id: 'weekly',
      conditions: [
        { op: 'is', field: 'account', value: 'checking' },
        {
          op: 'isapprox',
          field: 'date',
          value: recurring('2026-11-02', {
            frequency: 'weekly',
            endMode: 'after_n_occurrences',
            endOccurrences: 3,
          }),
        },
        { op: 'is', field: 'amount', value: -1000 },
      ],
      nextDate: 20261116,
      completed: true,
    }
    const {
      planned: rows,
      records,
      entries,
    } = await planned({
      schedules: [weekly],
      transactions: [
        payment(20261102, { schedule: 'weekly', amount: -1000 }),
        payment(20261116, { schedule: 'weekly', amount: -1000 }),
      ],
    })
    const until = DateTime.fromJSDate(day(11, 16), { zone: deviceZone() })
      .endOf('day')
      .toUTC()
      .toFormat("yyyyMMdd'T'HHmmss'Z'")

    expect(rows[0]!.recurrenceRule).toBe(`FREQ=WEEKLY;BYDAY=MO;UNTIL=${until}`)
    expect(records[1]!.id).toBe(
      occurrenceId(rows[0]!.idKey, day(11, 16), 'records'),
    )
    expect(
      unsettledOccurrences(rows[0]!, records, entries, day(1, 1), day(12, 31)),
    ).toEqual([])
  })

  it('is a one-time planned payment on its date, at the middle of the amounts it is between', async () => {
    const once: Schedule = {
      id: 'once',
      conditions: [
        { op: 'is', field: 'account', value: 'savings' },
        { op: 'is', field: 'date', value: '2026-12-20' },
        {
          op: 'isbetween',
          field: 'amount',
          value: { num1: -1000, num2: -3000 },
        },
      ],
      nextDate: 20261220,
    }
    const { planned: rows } = await planned({ schedules: [once] })

    expect(rows).toEqual([
      expect.objectContaining({
        value: '-20',
        startDate: day(12, 20),
        recurrenceRule: null,
        categoryId: category('Others'),
      }),
    ])
  })

  it('is left out when its recurrence can not be read, and its transactions are still imported', async () => {
    const { planned: rows, records } = await planned({
      schedules: [
        {
          ...rent,
          conditions: rent.conditions.map((condition) =>
            condition.field === 'date'
              ? { ...condition, value: { start: '2026-09-01' } }
              : condition,
          ),
        },
      ],
      transactions: [payment(20260901)],
    })

    expect(rows).toEqual([])
    expect(records).toEqual([expect.objectContaining({ plannedId: null })])
  })

  it('without an account goes on the account of its transactions', async () => {
    const { planned: rows, records } = await planned({
      schedules: [
        {
          ...rent,
          conditions: rent.conditions.filter((c) => c.field !== 'account'),
        },
      ],
      transactions: [payment(20260901, { acct: 'savings' })],
    })

    expect(rows[0]!.accountId).toBe(records[0]!.accountId)
  })

  it('links every part of a split payment, and settles its occurrence', async () => {
    const {
      planned: rows,
      records,
      entries,
    } = await planned({
      schedules: [{ ...rent, nextDate: 20261001 }],
      transactions: [
        payment(20260901, { id: 'split', isParent: 1, category: null }),
        transaction({
          isChild: 1,
          parent_id: 'split',
          amount: -100000,
          date: 20260901,
        }),
        transaction({
          isChild: 1,
          parent_id: 'split',
          amount: -20000,
          date: 20260901,
        }),
      ],
    })

    expect(records).toHaveLength(2)
    expect(records.every((row) => row.plannedId === rows[0]!.id)).toBe(true)
    expect(
      unsettledOccurrences(rows[0]!, records, entries, day(1, 1), day(10, 1)),
    ).toEqual([])
  })
})
