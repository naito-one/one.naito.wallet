import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { contentRows, type Row } from '~/sync/registry'
import { defaultCategoryId } from '../categories'
import { occurrenceId } from '../recurrence'
import { REPEAT_RULES } from './moneymanager'
import { detectImport } from './registry'

const WALLET = {
  id: '00000000-0000-4000-8000-000000000001',
  idKey: new Uint8Array(32).fill(3),
}

const category = (path: string) => defaultCategoryId(WALLET.idKey, path)

// the columns of a Money Manager backup we read, under their names in the app's schema
const TABLES = [
  'CREATE TABLE CURRENCY (ID integer primary key autoincrement, uid varchar, NAME varchar, ISO varchar, IS_DEL integer, RATE real, IS_MAIN_CURRENCY integer, DECIMAL_POINT integer)',
  'CREATE TABLE ASSETS (ID integer primary key autoincrement, NIC_NAME varchar, ORDERSEQ integer, uid TEXT, currencyUid TEXT)',
  'CREATE TABLE ZCATEGORY (ID integer primary key autoincrement, C_IS_DEL integer, uid TEXT, NAME varchar, TYPE integer, pUid TEXT)',
  'CREATE TABLE INOUTCOME (AID INTEGER PRIMARY KEY, uid TEXT, assetUid TEXT, ctgUid TEXT, toAssetUid TEXT, ZCONTENT VARCHAR, ZDATE VARCHAR, DO_TYPE VARCHAR, ZMONEY VARCHAR, txUidTrans TEXT, ZDATA VARCHAR, IS_DEL INTEGER, currencyUid TEXT, AMOUNT_ACCOUNT REAL)',
  'CREATE TABLE TAG (id integer primary key autoincrement, uid text, name text, isDel integer)',
  'CREATE TABLE TX_TAG (id integer primary key autoincrement, uid text, txUid text, tagUid text, isDel integer)',
  'CREATE TABLE REPEATTRANSACTION (DEVICE_ID INTEGER PRIMARY KEY autoincrement, uid TEXT, IS_DEL INTEGER, END_DATE INTEGER, NEXT_DATE INTEGER, DO_TYPE INTEGER, REPEAT_TYPE INTEGER, assetUid TEXT, toAssetUid TEXT, ctgUid TEXT, currencyUid TEXT, AMOUNT_SUB REAL, MEMO VARCHAR, PAYEE VARCHAR)',
]

type Values = Record<string, SQLInputValue>

interface Backup {
  currencies?: Values[]
  assets?: Values[]
  categories?: Values[]
  records?: Values[]
  tags?: Values[]
  recordTags?: Values[]
  repeats?: Values[]
}

const CHF = {
  uid: 'CHF_CHF',
  NAME: 'CHF - Switzerland (CHF)',
  ISO: 'CHF',
  IS_DEL: 0,
  RATE: 1,
  IS_MAIN_CURRENCY: 1,
  DECIMAL_POINT: 2,
}
const BTC = {
  uid: 'btc',
  NAME: 'BTC',
  ISO: '',
  IS_DEL: 0,
  RATE: 4400,
  IS_MAIN_CURRENCY: 0,
  DECIMAL_POINT: 8,
}
const CASH = { uid: '11', NIC_NAME: 'Espèces', currencyUid: 'CHF_CHF' }
const BANK = { uid: '1', NIC_NAME: 'Banque', currencyUid: 'CHF_CHF' }
const CRYPTO = { uid: 'crypto', NIC_NAME: 'Crypto', currencyUid: 'btc' }

let recordNumber = 0

/**
 * A record of the backup, an expense of 5 in cash on December 6th 2026 unless told otherwise
 */
function record(values: Values = {}): Values {
  recordNumber += 1
  return {
    uid: `record-${recordNumber}`,
    assetUid: '11',
    ctgUid: '17',
    toAssetUid: '',
    ZCONTENT: '',
    ZDATE: String(new Date(2026, 11, 6, 12).getTime()),
    DO_TYPE: '1',
    ZMONEY: '5.0',
    txUidTrans: '',
    ZDATA: '',
    IS_DEL: 0,
    currencyUid: 'CHF_CHF',
    AMOUNT_ACCOUNT: 5,
    ...values,
  }
}

function backup(contents: Backup = {}): Uint8Array {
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
  insert('CURRENCY', contents.currencies ?? [CHF])
  insert('ASSETS', contents.assets ?? [CASH, BANK])
  insert(
    'ZCATEGORY',
    contents.categories ?? [
      { uid: '6', NAME: '🍜 Alimentation', TYPE: 1, pUid: '0', C_IS_DEL: 0 },
      { uid: '17', NAME: 'Autres', TYPE: 1, pUid: '0', C_IS_DEL: 0 },
    ],
  )
  insert('INOUTCOME', contents.records ?? [record()])
  insert('TAG', contents.tags)
  insert('TX_TAG', contents.recordTags)
  insert('REPEATTRANSACTION', contents.repeats)
  const bytes = db.serialize()
  db.close()
  return bytes
}

function build(bytes: Uint8Array) {
  return detectImport(bytes).build(WALLET, 'EUR')
}

function records(bytes: Uint8Array): Row[] {
  return contentRows(build(bytes), 'records')
}

describe('the Money Manager format', () => {
  it('recognises a Money Manager backup and counts its records', () => {
    const detection = detectImport(backup({ records: [record(), record()] }))

    expect(detection.formatName).toBe('moneymanager')
    expect(detection.recordCount).toBe(2)
  })

  it('does not recognise another SQLite database', () => {
    const db = new DatabaseSync(':memory:')
    db.exec('CREATE TABLE notes (text TEXT)')
    const bytes = db.serialize()
    db.close()

    expect(() => detectImport(bytes)).toThrow('No format recognises')
  })

  it('proposes the main currency of the backup for the wallet', () => {
    expect(detectImport(backup()).wallet).toMatchObject({
      currency: 'CHF',
      rate: '1',
      decimals: 2,
    })
  })
})

describe('a Money Manager account', () => {
  it('keeps its name, and its currency with the rate and decimals Money Manager gives it', () => {
    const accounts = contentRows(
      build(backup({ currencies: [CHF, BTC], assets: [CASH, CRYPTO] })),
      'accounts',
    )

    expect(
      accounts.map(({ name, currency, rate, decimals }) => ({
        name,
        currency,
        rate,
        decimals,
      })),
    ).toEqual([
      { name: 'Espèces', currency: 'CHF', rate: '1', decimals: 2 },
      { name: 'Crypto', currency: 'BTC', rate: '4400', decimals: 8 },
    ])
  })
})

describe('a Money Manager record', () => {
  it('is income or an expense by its type, in the currency of its account', () => {
    const rows = records(
      backup({
        currencies: [CHF, BTC],
        assets: [CASH, CRYPTO],
        records: [
          record({ DO_TYPE: '0', ZMONEY: '50.0', AMOUNT_ACCOUNT: 50 }),
          record({
            assetUid: 'crypto',
            ZMONEY: '22.0',
            AMOUNT_ACCOUNT: 0.005,
          }),
        ],
      }),
    )

    expect(rows.map((row) => row.value)).toEqual(['50', '-0.005'])
  })

  it('converts its amount in the main currency to its account, when the backup lacks the amount in the account currency', () => {
    const [row] = records(
      backup({
        currencies: [CHF, BTC],
        assets: [CRYPTO],
        records: [
          record({ assetUid: 'crypto', ZMONEY: '44.0', AMOUNT_ACCOUNT: null }),
        ],
      }),
    )

    expect(row!.value).toBe('-0.01')
  })

  it('books a balance change as an adjustment, whichever way it goes', () => {
    const rows = records(
      backup({
        records: [
          record({ DO_TYPE: '7', ctgUid: '-4', ZCONTENT: 'Difference' }),
          record({ DO_TYPE: '1', ctgUid: '-4', ZCONTENT: 'Difference' }),
        ],
      }),
    )

    expect(rows.map((row) => [row.value, row.categoryId])).toEqual([
      ['5', category('Adjustments')],
      ['-5', category('Adjustments')],
    ])
  })

  it('keeps its note as payee and its description', () => {
    const [row] = records(
      backup({
        records: [record({ ZCONTENT: 'Migros', ZDATA: 'Weekly shop' })],
      }),
    )

    expect(row).toMatchObject({ payee: 'Migros', description: 'Weekly shop' })
  })

  it('keeps its date and time', () => {
    const date = new Date(2026, 11, 7, 17, 2, 31)
    const [row] = records(
      backup({ records: [record({ ZDATE: String(date.getTime()) })] }),
    )

    expect(row!.datetime).toEqual(date)
  })

  it('is left out when Money Manager deleted it', () => {
    expect(records(backup({ records: [record({ IS_DEL: 1 })] }))).toEqual([])
  })

  it('carries over its tags as labels', () => {
    const contents = build(
      backup({
        records: [record({ uid: 'tagged' })],
        tags: [
          { uid: 'tag', name: 'Bonsoir', isDel: 0 },
          { uid: 'gone', name: 'Deleted', isDel: 1 },
        ],
        recordTags: [
          { uid: 'link', txUid: 'tagged', tagUid: 'tag', isDel: 0 },
          { uid: 'link-2', txUid: 'tagged', tagUid: 'gone', isDel: 0 },
        ],
      }),
    )
    const [label] = contentRows(contents, 'labels')

    expect(contentRows(contents, 'labels')).toHaveLength(1)
    expect(label!.name).toBe('Bonsoir')
    expect(contentRows(contents, 'record_labels')).toMatchObject([
      { recordId: contentRows(contents, 'records')[0]!.id, labelId: label!.id },
    ])
  })
})

describe('a Money Manager transfer', () => {
  it('files both halves under Transfers, each pointing at the other, with the amount each account saw', () => {
    const rows = records(
      backup({
        currencies: [CHF, BTC],
        assets: [CASH, CRYPTO],
        records: [
          record({
            DO_TYPE: '3',
            ctgUid: '',
            toAssetUid: 'crypto',
            txUidTrans: 'move',
          }),
          record({
            DO_TYPE: '4',
            ctgUid: '',
            assetUid: 'crypto',
            toAssetUid: '11',
            txUidTrans: 'move',
            AMOUNT_ACCOUNT: 0.00113636,
          }),
        ],
      }),
    )
    const [out, into] = rows

    expect(rows.map((row) => [row.value, row.categoryId])).toEqual([
      ['-5', category('Transfers')],
      ['0.00113636', category('Transfers')],
    ])
    expect(out!.transferId).toBe(into!.id)
    expect(into!.transferId).toBe(out!.id)
  })

  it('imports a half without its counterpart as a transfer out of the wallet', () => {
    const [row] = records(
      backup({ records: [record({ DO_TYPE: '3', txUidTrans: 'alone' })] }),
    )

    expect(row).toMatchObject({
      value: '-5',
      categoryId: category('Transfers'),
      transferId: null,
    })
  })
})

describe('the categories of a Money Manager import', () => {
  it('file a built-in Money Manager category under the default category it maps to, whatever its name', () => {
    const [row] = records(backup({ records: [record({ ctgUid: '6' })] }))

    expect(row!.categoryId).toBe(category('Food, drinks'))
  })

  it('give a category the user created a subcategory of what its parent maps to', () => {
    const contents = build(
      backup({
        categories: [
          { uid: '6', NAME: 'Food', TYPE: 1, pUid: '0', C_IS_DEL: 0 },
          { uid: 'sushi', NAME: 'Sushi', TYPE: 1, pUid: '6', C_IS_DEL: 0 },
        ],
        records: [record({ ctgUid: 'sushi' })],
      }),
    )
    const sushi = contentRows(contents, 'categories').find(
      (row) => row.name === 'Sushi',
    )

    expect(sushi!.categoryId).toBe(category('Food, drinks'))
    expect(contentRows(contents, 'records')[0]!.categoryId).toBe(sushi!.id)
  })

  it('keep a top-level category the user created at the root', () => {
    const contents = build(
      backup({
        categories: [
          { uid: 'pets', NAME: 'Pets', TYPE: 1, pUid: '0', C_IS_DEL: 0 },
        ],
        records: [record({ ctgUid: 'pets' })],
      }),
    )
    const pets = contentRows(contents, 'categories').find(
      (row) => row.name === 'Pets',
    )

    expect(pets!.categoryId).toBeNull()
  })

  it('file a record of an unknown or deleted category under Income or Others, by the way its money goes', () => {
    const rows = records(
      backup({
        categories: [
          { uid: 'gone', NAME: 'Gone', TYPE: 1, pUid: '0', C_IS_DEL: 1 },
        ],
        records: [
          record({ ctgUid: 'gone' }),
          record({ ctgUid: 'nowhere', DO_TYPE: '0' }),
        ],
      }),
    )

    expect(rows.map((row) => row.categoryId)).toEqual([
      category('Others'),
      category('Income'),
    ])
  })
})

describe('a Money Manager repeating transaction', () => {
  const day = (d: number) => new Date(2026, 11, d)
  // every weekend, last created on Sunday December 13th, next due on Saturday 19th
  const weekend = {
    uid: 'repeat',
    IS_DEL: 0,
    END_DATE: 0,
    NEXT_DATE: new Date(2026, 11, 19, 21, 0, 12).getTime(),
    DO_TYPE: 1,
    REPEAT_TYPE: 10,
    assetUid: '1',
    toAssetUid: '',
    ctgUid: '6',
    currencyUid: 'CHF_CHF',
    AMOUNT_SUB: 6,
    MEMO: 'Desc',
    PAYEE: 'La note',
  }
  const occurrence = (date: string, values: Values = {}) =>
    record({
      uid: `repeat_${date}_1`,
      assetUid: '1',
      ctgUid: '6',
      ZDATE: String(new Date(`${date}T00:00:00`).getTime()),
      ZCONTENT: 'La note',
      ZMONEY: '6.0',
      AMOUNT_ACCOUNT: 6,
      ...values,
    })

  it('becomes a planned payment that validates itself, on its schedule', () => {
    const [planned] = contentRows(
      build(
        backup({ repeats: [weekend], records: [occurrence('2026-12-06')] }),
      ),
      'planned',
    )

    expect(planned).toMatchObject({
      value: '-6',
      payee: 'La note',
      description: 'Desc',
      name: 'Desc',
      categoryId: category('Food, drinks'),
      startDate: day(6),
      recurrenceRule: 'FREQ=WEEKLY;BYDAY=SA,SU',
      autoValidate: true,
    })
  })

  it('makes each record it created the occurrence of its date', () => {
    const contents = build(
      backup({
        repeats: [weekend],
        records: [occurrence('2026-12-06'), occurrence('2026-12-12')],
      }),
    )
    const [planned] = contentRows(contents, 'planned')

    expect(
      contentRows(contents, 'records').map(({ id, plannedId }) => ({
        id,
        plannedId,
      })),
    ).toEqual([
      {
        id: occurrenceId(planned!.idKey as Uint8Array, day(6), 'records'),
        plannedId: planned!.id,
      },
      {
        id: occurrenceId(planned!.idKey as Uint8Array, day(12), 'records'),
        plannedId: planned!.id,
      },
    ])
  })

  it('dismisses each past occurrence whose record the user deleted, so it is not created again', () => {
    const contents = build(
      backup({
        repeats: [weekend],
        records: [
          occurrence('2026-12-06'),
          occurrence('2026-12-12', { IS_DEL: 1 }),
          occurrence('2026-12-13'),
        ],
      }),
    )
    const [planned] = contentRows(contents, 'planned')

    expect(contentRows(contents, 'planned_entries')).toEqual([
      {
        id: occurrenceId(planned!.idKey as Uint8Array, day(12), 'entry'),
        plannedId: planned!.id,
        plannedDate: day(12),
      },
    ])
  })

  it('gives two records it created on the same day different ids', () => {
    const rows = contentRows(
      build(
        backup({
          repeats: [weekend],
          records: [
            occurrence('2026-12-06'),
            record({ ...occurrence('2026-12-06'), uid: 'repeat_2026-12-06_2' }),
          ],
        }),
      ),
      'records',
    )

    expect(new Set(rows.map((row) => row.id)).size).toBe(2)
  })

  it('keeps the days of its records when imported in another time zone than the backup was made in', () => {
    const zone = process.env.TZ
    try {
      process.env.TZ = 'America/New_York'
      // midnight in Zurich, made on a phone there
      const zurichMidnight = (date: string) =>
        new Date(`${date}T00:00:00+01:00`).getTime()
      const contents = build(
        backup({
          repeats: [{ ...weekend, NEXT_DATE: zurichMidnight('2026-12-12') }],
          records: [
            occurrence('2026-12-06', {
              ZDATE: String(zurichMidnight('2026-12-06')),
            }),
          ],
        }),
      )
      const [planned] = contentRows(contents, 'planned')

      expect(contentRows(contents, 'planned_entries')).toEqual([])
      expect(contentRows(contents, 'records')[0]!.id).toBe(
        occurrenceId(planned!.idKey as Uint8Array, day(6), 'records'),
      )
    } finally {
      if (zone === undefined) {
        delete process.env.TZ
      } else {
        process.env.TZ = zone
      }
    }
  })

  it('starts on its next date when none of its records is left', () => {
    const [planned] = contentRows(
      build(backup({ repeats: [weekend], records: [] })),
      'planned',
    )

    expect(planned!.startDate).toEqual(day(19))
  })

  it('is a planned transfer when Money Manager repeats a transfer, with both halves it created as one occurrence', () => {
    const half = (n: number, values: Values) =>
      occurrence('2026-12-06', {
        uid: `repeat_2026-12-06_${n}`,
        ctgUid: '',
        txUidTrans: 'move',
        ...values,
      })
    const contents = build(
      backup({
        repeats: [{ ...weekend, DO_TYPE: 3, toAssetUid: '11', ctgUid: '' }],
        records: [
          half(3, { DO_TYPE: '3', toAssetUid: '11' }),
          half(4, { DO_TYPE: '4', assetUid: '11', toAssetUid: '1' }),
        ],
      }),
    )
    const [planned] = contentRows(contents, 'planned')
    const idKey = planned!.idKey as Uint8Array

    expect(planned).toMatchObject({
      categoryId: category('Transfers'),
      value: '-6',
    })
    expect(planned!.toAccountId).not.toBeNull()
    expect(contentRows(contents, 'records').map((row) => row.id)).toEqual([
      occurrenceId(idKey, day(6), 'records'),
      occurrenceId(idKey, day(6), 'records:in'),
    ])
  })

  it('plans its amount in the currency it was entered in, converted to its account', () => {
    const planned = contentRows(
      build(
        backup({
          currencies: [CHF, BTC],
          assets: [CRYPTO],
          repeats: [
            { ...weekend, assetUid: 'crypto', AMOUNT_SUB: 44 },
            {
              ...weekend,
              uid: 'btc',
              assetUid: 'crypto',
              currencyUid: 'btc',
              AMOUNT_SUB: 42,
            },
          ],
          records: [],
        }),
      ),
      'planned',
    )

    expect(planned.map((row) => row.value)).toEqual(['-0.01', '-42'])
  })

  it('is left out when Money Manager deleted it', () => {
    expect(
      contentRows(
        build(backup({ repeats: [{ ...weekend, IS_DEL: 1 }], records: [] })),
        'planned',
      ),
    ).toEqual([])
  })

  it('maps every repeat option of Money Manager to a schedule', () => {
    // the codes Money Manager stores, in the order its menu lists them
    expect(
      [5, 9, 10, 6, 7, 15, 1, 8, 2, 3, 4, 16, 17].map(
        (code) => REPEAT_RULES[code],
      ),
    ).toEqual([
      'FREQ=DAILY',
      'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      'FREQ=WEEKLY;BYDAY=SA,SU',
      'FREQ=WEEKLY',
      'FREQ=WEEKLY;INTERVAL=2',
      'FREQ=WEEKLY;INTERVAL=4',
      'FREQ=MONTHLY',
      'FREQ=MONTHLY;BYMONTHDAY=-1',
      'FREQ=MONTHLY;INTERVAL=2',
      'FREQ=MONTHLY;INTERVAL=3',
      'FREQ=MONTHLY;INTERVAL=4',
      'FREQ=MONTHLY;INTERVAL=6',
      'FREQ=YEARLY',
    ])
  })
})
