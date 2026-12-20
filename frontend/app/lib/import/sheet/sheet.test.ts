import { afterEach, describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import {
  analyseSheet,
  askedRoles,
  readRows,
  readSheets,
  withRole,
  type Sheet,
} from '.'
import { readImportFile } from '../file'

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
    expect(analyseSheet(sheet)).toMatchObject({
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
      moneyManager: false,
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

  it('cleans up the booking text only of rows without a payee of their own', async () => {
    const csv = [
      'Date;Payee;Text;Amount',
      '01.11.2026;Coop;Weekly groceries;-84.35',
      '03.11.2026;;Débit TWINT SBB Mobile 0400005069593876;-2.40',
    ].join('\n')
    const sheet = await onlySheet(new TextEncoder().encode(csv), 'bank.csv')

    const [given, found] = readRows(sheet, detected(sheet, true))

    expect(given).toMatchObject({
      payee: 'Coop',
      description: 'Weekly groceries',
    })
    expect(found).toMatchObject({ payee: 'SBB Mobile' })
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

  it('finds the column telling income from expenses by its values', async () => {
    const text = [
      '2026-11-03,35.45,Expense,Migros Dorigny',
      '2026-11-04,1200.00,Income,Salary November',
      '2026-11-05,12.50,expense,SBB Mobile',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')

    expect(analyseSheet(sheet).roles).toEqual([
      'date',
      'amount',
      'kind',
      'description',
    ])
  })

  it('takes a transfer column only when it says yes or no', async () => {
    const text = [
      'Date,Amount,Transfer',
      '2026-11-03,-35.45,Savings',
      '2026-11-04,1200.00,Checking',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')

    expect(analyseSheet(sheet).roles).not.toContain('transfer')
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

describe('what the user is asked about the columns', () => {
  it('asks nothing when the headers name the date and the amount', async () => {
    const text = ['Date,Description,Amount', '2026-11-03,Coffee,-4.50'].join(
      '\n',
    )
    const sheet = await onlySheet(utf8(text), 'statement.csv')

    expect(askedRoles(analyseSheet(sheet))).toEqual([])
  })

  it('asks nothing when a file without a header has one column for each', async () => {
    const text = [
      '2026-11-03,-35.45,Migros Dorigny',
      '2026-11-04,1200.00,Salary November',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')

    expect(askedRoles(analyseSheet(sheet))).toEqual([])
  })

  it('asks which column holds the date when several unnamed columns hold dates', async () => {
    const text = [
      '2026-11-03,2026-11-04,-35.45,Migros Dorigny',
      '2026-11-04,2026-11-05,1200.00,Salary November',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'export.csv')

    expect(askedRoles(analyseSheet(sheet))).toEqual(['date'])
  })

  it('asks which column holds the amount when no column holds one', async () => {
    const text = ['Date,Description,Note', '2026-11-03,Coffee,Work'].join('\n')
    const sheet = await onlySheet(utf8(text), 'statement.csv')

    expect(askedRoles(analyseSheet(sheet))).toEqual(['amount'])
  })
})

describe('giving a column a role', () => {
  it('takes the role off the column that held it', () => {
    expect(withRole(['date', 'ignore', 'amount'], 1, 'date')).toEqual([
      'ignore',
      'date',
      'amount',
    ])
  })

  it('lets several columns hold the description', () => {
    expect(withRole(['description', 'ignore'], 1, 'description')).toEqual([
      'description',
      'description',
    ])
  })

  it('takes the money in and out off their columns when a column becomes the amount, and the reverse', () => {
    expect(withRole(['credit', 'debit', 'ignore'], 2, 'amount')).toEqual([
      'ignore',
      'ignore',
      'amount',
    ])
    expect(withRole(['amount', 'ignore'], 1, 'credit')).toEqual([
      'ignore',
      'credit',
    ])
  })
})

describe('the exports of other money apps', () => {
  const MONEY_MANAGER: Cells = [
    [
      'Date',
      'Account',
      'Category',
      'Subcategory',
      'Note',
      'CHF',
      'Income/Expense',
      'Tag',
      'Description',
      'Amount',
      'Currency',
      'Account',
    ],
    [
      '12.07.2026 17:02:31',
      'Espèces',
      '💰 Salaire',
      null,
      null,
      5,
      'Income',
      'Bonsoir',
      null,
      '5.0',
      'CHF',
      5,
    ],
    [
      '12.06.2026 17:20:25',
      'Carte de crédit',
      '🚖 Transport',
      'Voiture',
      'Garage',
      66,
      'Expense',
      null,
      'Bad',
      '66.0',
      'CHF',
      66,
    ],
    [
      '12.06.2026 17:18:26',
      'Banque',
      'Espèces',
      null,
      'Super',
      5,
      'Transfer-Out',
      null,
      null,
      '5.0',
      'CHF',
      5,
    ],
    // Money Manager writes the record's currency as the main one, whatever it was
    [
      '12.05.2026 09:00:00',
      'Crypto',
      'Autres',
      null,
      null,
      5,
      'Expense',
      null,
      null,
      '5.0',
      'CHF',
      0.00113636,
    ],
  ]

  it('recognises the spreadsheet of Money Manager, and reads its note as the payee', async () => {
    const sheet = await onlySheet(workbook(MONEY_MANAGER, 'xlsx'), 'mm.xlsx')

    expect(analyseSheet(sheet)).toMatchObject({
      moneyManager: true,
      roles: [
        'date',
        'account',
        'category',
        'subcategory',
        'payee',
        'ignore',
        'kind',
        'labels',
        'description',
        'ignore',
        'ignore',
        'amount',
      ],
    })
  })

  it('reads each amount in the currency of its account, signed by the kind of row, and the other account of a transfer from the category column', async () => {
    const sheet = await onlySheet(workbook(MONEY_MANAGER, 'xlsx'), 'mm.xlsx')
    const rows = readRows(sheet, { ...detected(sheet), dateOrder: 'mdy' })

    expect(
      rows.map(({ value, category, subcategory, transfer, toAccount }) => ({
        value,
        category,
        subcategory,
        transfer,
        toAccount,
      })),
    ).toEqual([
      {
        value: '5',
        category: '💰 Salaire',
        subcategory: null,
        transfer: false,
        toAccount: null,
      },
      {
        value: '-66',
        category: '🚖 Transport',
        subcategory: 'Voiture',
        transfer: false,
        toAccount: null,
      },
      {
        value: '-5',
        category: null,
        subcategory: null,
        transfer: true,
        toAccount: 'Espèces',
      },
      {
        value: '-0.00113636',
        category: 'Autres',
        subcategory: null,
        transfer: false,
        toAccount: null,
      },
    ])
  })

  it('reads a YNAB register, with its category groups, inflows and outflows, and transfers named in the payee', async () => {
    const text = [
      '\ufeff"Account","Flag","Date","Payee","Category Group/Category","Category Group","Category","Memo","Outflow","Inflow","Cleared"',
      '"YAY","","05.12.2026","Antoine Sarl","Bills: Rent","Bills","Rent","December",CHF 0.00,CHF 50.00,"Cleared"',
      '"YAY","","06.12.2026","Transfer : Savings","","","","",CHF 20.00,CHF 0.00,"Cleared"',
    ].join('\r\n')
    const sheet = await onlySheet(utf8(text), 'register.csv')

    expect(analyseSheet(sheet).roles).toEqual([
      'account',
      'ignore',
      'date',
      'payee',
      'ignore',
      'category',
      'subcategory',
      'description',
      'debit',
      'credit',
      'ignore',
    ])
    expect(
      readRows(sheet, detected(sheet)).map(
        ({ value, payee, category, subcategory, transfer, toAccount }) => ({
          value,
          payee,
          category,
          subcategory,
          transfer,
          toAccount,
        }),
      ),
    ).toEqual([
      {
        value: '50.000000000000000000',
        payee: 'Antoine Sarl',
        category: 'Bills',
        subcategory: 'Rent',
        transfer: false,
        toAccount: null,
      },
      {
        value: '-20.000000000000000000',
        payee: null,
        category: null,
        subcategory: null,
        transfer: true,
        toAccount: 'Savings',
      },
    ])
  })

  it('reads every CSV file of a ZIP archive as a sheet named after its file', async () => {
    const zip = XLSX.CFB.utils.cfb_new({ fileType: 'zip' })
    XLSX.CFB.utils.cfb_add(
      zip,
      'Plan - Budget.csv',
      utf8('Month,Assigned\nDec 2026,5'),
    )
    XLSX.CFB.utils.cfb_add(
      zip,
      'Plan - Register.csv',
      utf8('Date,Amount\n05.12.2026,5'),
    )
    XLSX.CFB.utils.cfb_add(zip, 'readme.md', utf8('not a sheet'))
    const bytes = new Uint8Array(
      XLSX.CFB.write(zip, { fileType: 'zip', type: 'array' }),
    )

    const read = await readImportFile(new File([bytes], 'export.zip'))
    const sheets = read.kind === 'sheet' ? read.sheets : []

    expect(sheets.map(({ name, rows }) => ({ name, rows }))).toEqual([
      {
        name: 'Plan - Budget',
        rows: [
          ['Month', 'Assigned'],
          ['Dec 2026', '5'],
        ],
      },
      {
        name: 'Plan - Register',
        rows: [
          ['Date', 'Amount'],
          ['05.12.2026', '5'],
        ],
      },
    ])
  })

  it('reads CSV files of the same name in two folders of a ZIP archive', async () => {
    const zip = XLSX.CFB.utils.cfb_new({ fileType: 'zip' })
    XLSX.CFB.utils.cfb_add(zip, 'a/data.csv', utf8('Date,Amount\n05.12.2026,5'))
    XLSX.CFB.utils.cfb_add(zip, 'b/data.csv', utf8('Date,Amount\n06.12.2026,6'))
    const bytes = new Uint8Array(
      XLSX.CFB.write(zip, { fileType: 'zip', type: 'array' }),
    )

    const read = await readImportFile(new File([bytes], 'export.zip'))

    expect(read.kind === 'sheet' && read.sheets.length).toBe(2)
  })

  it('keeps an emoji a workbook writes as a character entity', async () => {
    const zip = XLSX.CFB.read(
      workbook([['Category'], ['💰 Salaire']], 'xlsx'),
      { type: 'array' },
    )
    // how Money Manager writes its emojis
    for (const entry of zip.FileIndex) {
      if (entry.name.endsWith('.xml')) {
        entry.content = utf8(
          new TextDecoder().decode(entry.content).replace('💰', '&#x1f4b0;'),
        )
      }
    }
    const bytes = new Uint8Array(
      XLSX.CFB.write(zip, { fileType: 'zip', type: 'array' }),
    )

    const sheet = await onlySheet(bytes, 'mm.xlsx')

    expect(sheet.rows[1]).toEqual(['💰 Salaire'])
  })

  it('reads the notes of a Monarch export as the description', async () => {
    const text = [
      'Date,Merchant,Category,Account,Original Statement,Notes,Amount,Tags,Owner,Reviewed,Reviewed At,Reviewed By,Pending,Id',
      '2026-12-05,My good friend,Gas,Le cash,,My note,-67.00,"Split,yay",Shared,,,,false,262350819838134460',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'monarch.csv')
    const [row] = readRows(sheet, detected(sheet))

    expect(row).toMatchObject({
      payee: 'My good friend',
      description: 'My note',
      category: 'Gas',
      account: 'Le cash',
      value: '-67.00',
      labels: ['Split', 'yay'],
    })
  })

  it('reads a Wallet export, signed by the kind of row, with its transfers and notes', async () => {
    const text = [
      'account;category;currency;amount;ref_currency_amount;type;payment_type;note;date;transfer;payee;labels',
      'Main;Transfer, withdraw;CHF;100;107.42159980676713;Income;Cash;;2026-12-20T21:54:02.000Z;true;;',
      'Food;Transfer, withdraw;CHF;100;107.42159980676713;Expense;Cash;;2026-12-20T21:54:02.000Z;true;;',
      'Food;Groceries;CHF;1.4;1.5;Expense;Transfer;Migros M Hauptbahnhof Zur;2026-12-17T08:36:18.045Z;false;;',
    ].join('\n')
    const sheet = await onlySheet(utf8(text), 'wallet_records.csv')
    const rows = readRows(sheet, detected(sheet))

    expect(rows).toMatchObject([
      {
        account: 'Main',
        category: null,
        value: '100',
        transfer: true,
        datetime: new Date(Date.UTC(2026, 11, 20, 21, 54, 2)),
      },
      { account: 'Food', category: null, value: '-100', transfer: true },
      {
        account: 'Food',
        category: 'Groceries',
        currency: 'CHF',
        value: '-1.4',
        description: 'Migros M Hauptbahnhof Zur',
        transfer: false,
        datetime: new Date(Date.UTC(2026, 11, 17, 8, 36, 18)),
      },
    ])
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
