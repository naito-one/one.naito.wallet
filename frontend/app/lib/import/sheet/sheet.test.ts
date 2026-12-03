import { afterEach, describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { analyseSheet, readRows, readSheets, type Sheet } from '.'

type Cells = (string | number | null)[][]

/**
 * Write `rows` as a spreadsheet file of `bookType`, the way a bank's export would be
 *
 * @param dates Cells to store as date cells with a date format, by A1 address, as Excel serials
 */
function workbook(
  rows: Cells,
  bookType: 'xlsx' | 'ods' | 'xls',
  dates: Record<string, number> = {},
): Uint8Array {
  const sheet = XLSX.utils.aoa_to_sheet(rows)
  for (const [address, serial] of Object.entries(dates)) {
    sheet[address] = { t: 'n', v: serial, z: 'dd.mm.yyyy' }
  }
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Export')
  return new Uint8Array(XLSX.write(book, { type: 'array', bookType }))
}

function utf8(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

/**
 * Encode `text` as Windows-1252, which many banks still export CSV in. Only covers the characters these tests use
 */
function windows1252(text: string): Uint8Array {
  const special: Record<string, number> = { '€': 0x80 }
  return Uint8Array.from(
    [...text],
    (char) => special[char] ?? char.charCodeAt(0),
  )
}

/**
 * Settings to read `sheet` with, as detected
 */
function detected(sheet: Sheet, cleanText = false) {
  const layout = analyseSheet(sheet)
  return {
    ...layout,
    dateOrder: layout.dateOrder!,
    decimal: layout.decimal!,
    cleanText,
  }
}

async function onlySheet(bytes: Uint8Array, name: string): Promise<Sheet> {
  const sheets = await readSheets(bytes, name)
  expect(sheets).toHaveLength(1)
  return sheets[0]!
}

// shaped like a Swiss bank's export: text dates, signed debits, the payee inside the booking text
const BANK: Cells = [
  [
    'Date de compt.',
    'Date valeur',
    "Numéro de l'ordre",
    'Compte',
    'Alias de compte',
    'IBAN',
    'Texte comptable',
    'Crédit',
    'Débit',
  ],
  [
    '03.11.2026',
    '02.11.2026',
    'ZV20261103/760776',
    'Compte privé',
    'Compte privé',
    'CH93 0076 2011 6238 5295 7',
    'Achats carte de débit 02.11.2026 09:37 Migros M Dorigny Numéro de carte: 535222******1466',
    null,
    -35.45,
  ],
  [
    '02.11.2026',
    '31.10.2026',
    'ZV20261031/662629',
    'Compte privé',
    'Compte privé',
    'CH93 0076 2011 6238 5295 7',
    'Débit TWINT SBB Mobile 0400005069593876',
    null,
    -2.4,
  ],
  [
    '21.10.2026',
    '21.10.2026',
    'ZV20261021/312033',
    'Compte privé',
    'Compte privé',
    'CH93 0076 2011 6238 5295 7',
    'Crédit TWINT Muster, Anna, +41791234567 0400005030383536',
    5,
    null,
  ],
  [null, null, null, null, null, null, 'Total', 5, -37.85],
]

const local = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day)

describe('a bank export', () => {
  it('finds every column', async () => {
    const sheet = await onlySheet(workbook(BANK, 'xlsx'), 'export.xlsx')
    expect(analyseSheet(sheet)).toEqual({
      header: 0,
      roles: [
        'ignore',
        'date',
        'ignore',
        'account',
        'ignore',
        'ignore',
        'description',
        'credit',
        'debit',
      ],
      dateOrder: 'dmy',
      decimal: '.',
    })
  })

  it('reads every row with its signed amount and value date', async () => {
    const sheet = await onlySheet(workbook(BANK, 'xlsx'), 'export.xlsx')
    const rows = readRows(sheet, detected(sheet))
    expect(
      rows.map(({ datetime, value, account }) => ({
        datetime,
        value,
        account,
      })),
    ).toEqual([
      {
        datetime: local(2026, 11, 2),
        value: '-35.45',
        account: 'Compte privé',
      },
      {
        datetime: local(2026, 10, 31),
        value: '-2.4',
        account: 'Compte privé',
      },
      { datetime: local(2026, 10, 21), value: '5', account: 'Compte privé' },
      { datetime: null, value: '-32.850000000000000000', account: null },
    ])
  })

  it('keeps the booking text as description unless asked to clean it up', async () => {
    const sheet = await onlySheet(workbook(BANK, 'xlsx'), 'export.xlsx')
    const [raw] = readRows(sheet, detected(sheet))
    expect(raw).toMatchObject({ payee: null, description: BANK[1]![6] })
    const [cleaned] = readRows(sheet, detected(sheet, true))
    expect(cleaned).toMatchObject({
      payee: 'Migros M Dorigny',
      description: null,
    })
  })

  it('reads the same rows from xlsx, ods, xls and csv', async () => {
    const csv = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(BANK))
    const read = async (bytes: Uint8Array, name: string) => {
      const sheet = await onlySheet(bytes, name)
      return readRows(sheet, detected(sheet))
    }
    const expected = await read(workbook(BANK, 'xlsx'), 'export.xlsx')
    expect(await read(workbook(BANK, 'ods'), 'export.ods')).toEqual(expected)
    expect(await read(workbook(BANK, 'xls'), 'export.xls')).toEqual(expected)
    expect(await read(utf8(csv), 'export.csv')).toEqual(expected)
  })
})

describe('column detection', () => {
  it('reads a German CSV in Windows-1252 with semicolons and multi-line cells', async () => {
    const text = [
      'Buchungsdatum;Valuta;Buchungstext;Betrag;Währung;Saldo',
      '13.11.2026;12.11.2026;"Kartenzahlung Bäckerei Müller\nBern";-1.234,50;EUR;10.000,00',
      '14.11.2026;14.11.2026;Gutschrift Lohn;3.500,00;EUR;13.500,00',
    ].join('\r\n')
    const sheet = await onlySheet(windows1252(text), 'umsaetze.csv')
    expect(analyseSheet(sheet)).toMatchObject({
      header: 0,
      roles: ['ignore', 'date', 'description', 'amount', 'currency', 'ignore'],
      dateOrder: 'dmy',
      decimal: ',',
    })
    const [first] = readRows(sheet, detected(sheet))
    expect(first).toMatchObject({
      value: '-1234.50',
      currency: 'EUR',
      description: 'Kartenzahlung Bäckerei Müller\nBern',
    })
  })

  it('skips the metadata rows above the table', async () => {
    const text = [
      'Account,CH93 0076 2011 6238 5295 7',
      'Period,2026',
      '',
      'Date,Description,Amount,Balance',
      '2026-11-03,Coffee,-4.50,100.00',
      '2026-11-04,Salary,3500.00,3600.00',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'statement.csv')
    expect(analyseSheet(sheet)).toMatchObject({
      header: 3,
      roles: ['date', 'description', 'amount', 'ignore'],
    })
  })

  it('reads a file without a header row from the data alone', async () => {
    const text = [
      '2026-11-03,-35.45,Migros Dorigny,CHF',
      '2026-11-04,1200.00,Salary November,CHF',
      '2026-11-05,-12.00,SBB Mobile,CHF',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')
    expect(analyseSheet(sheet)).toMatchObject({
      header: -1,
      roles: ['date', 'amount', 'description', 'currency'],
    })
    expect(readRows(sheet, detected(sheet))).toHaveLength(3)
  })

  it('reads the currency written in the amount when no column holds it', async () => {
    const text = [
      'Date,Description,Amount',
      '2026-11-03,Coffee,CHF -4.50',
      '2026-11-04,Book,-12.00 €',
      '2026-11-05,Node,₿ -0.00012345',
      '2026-11-06,Lunch,$ -15.00',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'statement.csv')
    expect(
      readRows(sheet, detected(sheet)).map(({ value, currency }) => ({
        value,
        currency,
      })),
    ).toEqual([
      { value: '-4.50', currency: 'CHF' },
      { value: '-12.00', currency: 'EUR' },
      { value: '-0.00012345', currency: '₿' },
      // several currencies write their amounts with a dollar sign
      { value: '-15.00', currency: null },
    ])
  })

  it('takes any short text as currency under a currency header', async () => {
    const text = [
      'Date,Description,Amount,Currency',
      '2026-11-03,Coffee,-4.50,usdt',
      '2026-11-04,Book,-12.00,eur',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'statement.csv')
    expect(analyseSheet(sheet).roles).toEqual([
      'date',
      'description',
      'amount',
      'currency',
    ])
    expect(readRows(sheet, detected(sheet)).map((row) => row.currency)).toEqual(
      ['usdt', 'EUR'],
    )
  })

  it('does not take a column of whole numbers for the amount', async () => {
    const text = [
      'A,B,C,D',
      '2026-11-03,100234,-35.45,Migros Dorigny',
      '2026-11-04,100235,1200.00,Salary November',
      '2026-11-05,100236,-12.50,SBB Mobile',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')
    expect(analyseSheet(sheet).roles).toEqual([
      'date',
      'ignore',
      'amount',
      'description',
    ])
  })

  it('pairs a positive and a negative column as credit and debit', async () => {
    const text = [
      'A,B,C,D',
      '2026-11-03,,-35.45,Migros Dorigny',
      '2026-11-04,1200.00,,Salary November',
      '2026-11-05,,-12.50,SBB Mobile',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')
    expect(analyseSheet(sheet).roles).toEqual([
      'date',
      'credit',
      'debit',
      'description',
    ])
  })

  it('keeps the sign of a negative credit, such as a reversal', async () => {
    const text = [
      'Date,Credit,Debit,Text',
      '2026-11-03,,35.45,Migros',
      '2026-11-04,1200.00,,Salary',
      '2026-11-05,-20.00,,Reversal',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')
    expect(readRows(sheet, detected(sheet)).map((row) => row.value)).toEqual([
      '-35.45',
      '1200.00',
      '-20.00',
    ])
  })

  it('asks for the date order and decimal mark when the data cannot tell', async () => {
    const text = [
      'Date,Amount,Text',
      '03/11/2026,"1,234",Rent',
      '02/11/2026,"2,500",Car',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')
    expect(analyseSheet(sheet)).toMatchObject({
      dateOrder: null,
      decimal: null,
    })
  })
})

describe('date cells', () => {
  const zone = process.env.TZ
  afterEach(() => {
    process.env.TZ = zone
  })

  it.each(['Europe/Zurich', 'America/Los_Angeles', 'Pacific/Kiritimati'])(
    'reads the calendar day of a date cell in %s',
    async (timeZone) => {
      process.env.TZ = timeZone
      const rows: Cells = [
        ['Date', 'Amount', 'Text'],
        [null, -35.45, 'Migros'],
      ]
      // 2026-11-03
      const bytes = workbook(rows, 'xlsx', { A2: 46329 })
      const sheet = await onlySheet(bytes, 'export.xlsx')
      const [row] = readRows(sheet, detected(sheet))
      expect(row!.datetime).toEqual(local(2026, 11, 3))
    },
  )
})
