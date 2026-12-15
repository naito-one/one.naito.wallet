import { describe, expect, it } from 'vitest'
import { contentRows, syncTables } from '~/sync/registry'
import { nameColor } from '~/utils'
import { defaultCategoryId, NEW_CATEGORY_COLOR } from '../categories'
import {
  buildWalletExport,
  FORMAT_NAME,
  FORMAT_VERSION,
} from './one.naito.wallet'
import { detectImport } from './registry'
import { ImportError } from './types'

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const WALLET = uuid(1)
const ACCOUNT = uuid(2)

const ACCOUNT_ROW = {
  id: ACCOUNT,
  name: 'Cash',
  color: '#fff',
  currency: 'CHF',
  created: '2026-01-01T00:00:00.000Z',
}

function file(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    formatName: FORMAT_NAME,
    formatVersion: FORMAT_VERSION,
    exportedAt: '2026-10-11T00:00:00.000Z',
    data: {
      wallet: {
        id: WALLET,
        name: 'Household',
        currency: 'CHF',
        created: '2026-01-01T00:00:00.000Z',
      },
      contents: { accounts: [ACCOUNT_ROW] },
    },
    ...overrides,
  })
}

/**
 * Get the reason why `detectImport` refused the text. Returns 'accepted' if it did not
 */
function refusal(text: string): string {
  try {
    detectImport(text)
  } catch (error) {
    return error instanceof ImportError ? error.reason : `threw ${error}`
  }
  return 'accepted'
}

describe('the app’s own format', () => {
  it('reads a file this version wrote', () => {
    const detection = detectImport(file())
    expect(detection.formatName).toBe(FORMAT_NAME)
    expect(detection.formatVersion).toBe(FORMAT_VERSION)
  })

  it('reads the wallet name, currency, rate and decimals', () => {
    const text = file()
    const parsed = JSON.parse(text)
    parsed.data.wallet.rate = '2'
    parsed.data.wallet.decimals = 3
    expect(detectImport(JSON.stringify(parsed)).wallet).toEqual({
      name: 'Household',
      currency: 'CHF',
      rate: '2',
      decimals: 3,
    })
  })

  it('reads a wallet written before wallets had a rate', () => {
    expect(detectImport(file()).wallet.rate).toBeNull()
  })

  it("names the currencies of the file's accounts", () => {
    const parsed = JSON.parse(file())
    parsed.data.contents.accounts.push(
      { ...ACCOUNT_ROW, id: uuid(3), currency: 'EUR' },
      { ...ACCOUNT_ROW, id: uuid(4), currency: 'EUR' },
    )
    expect(detectImport(JSON.stringify(parsed)).currencies).toEqual([
      'CHF',
      'EUR',
    ])
  })

  it('points every row it read at the wallet being created', () => {
    const contents = detectImport(file()).build(
      { id: uuid(9), idKey: new Uint8Array(32) },
      'CHF',
    )
    const [account] = contentRows(contents, 'accounts')
    expect(account!.walletId).toBe(uuid(9))
    expect(account!.id).not.toBe(ACCOUNT)
  })

  it('gives the default categories of an exported wallet the ids they have in the new wallet', () => {
    const exported = {
      id: WALLET,
      idKey: new Uint8Array(32).fill(1),
      name: 'Household',
      currency: 'CHF',
      rate: '1',
      decimals: 2,
      created: new Date('2026-01-01T00:00:00.000Z'),
    }
    const missing = {
      id: defaultCategoryId(exported.idKey, 'Others/Missing'),
      walletId: WALLET,
      categoryId: null,
      name: 'Missing',
      color: '#fff',
      icon: 'x',
      key: null,
      deleted: false,
    }
    const text = JSON.stringify(
      buildWalletExport(
        exported,
        new Map([[syncTables.categories, [missing]]]),
        new Date('2026-10-11T00:00:00.000Z'),
      ),
    )

    const created = { id: uuid(9), idKey: new Uint8Array(32).fill(2) }
    const [category] = contentRows(
      detectImport(text).build(created, 'CHF'),
      'categories',
    )

    expect(category!.id).toBe(
      defaultCategoryId(created.idKey, 'Others/Missing'),
    )
  })

  it('keeps a budget that matches every category', () => {
    const exported = {
      id: WALLET,
      idKey: new Uint8Array(32).fill(1),
      name: 'Household',
      currency: 'CHF',
      rate: '1',
      decimals: 2,
      created: new Date('2026-01-01T00:00:00.000Z'),
    }
    const budget = {
      id: uuid(3),
      walletId: WALLET,
      categoryId: null,
      name: 'Lisbon',
      income: false,
      recordValue: null,
      startDate: new Date('2026-01-01T00:00:00.000Z'),
      recurrenceRule: null,
      timezone: null,
      endDate: new Date('2026-02-01T00:00:00.000Z'),
      idKey: new Uint8Array(32).fill(3),
      created: new Date('2026-01-01T00:00:00.000Z'),
      deleted: false,
    }
    const text = JSON.stringify(
      buildWalletExport(
        exported,
        new Map([[syncTables.budgets, [budget]]]),
        new Date('2026-10-11T00:00:00.000Z'),
      ),
    )

    const budgets = contentRows(
      detectImport(text).build(
        { id: uuid(9), idKey: new Uint8Array(32).fill(2) },
        'CHF',
      ),
      'budgets',
    )

    expect(budgets).toHaveLength(1)
    expect(budgets[0]!.name).toBe('Lisbon')
    expect(budgets[0]!.categoryId ?? null).toBeNull()
  })

  it("replaces a colour we can't read with the colour of a new row", () => {
    const contents = detectImport(
      file({
        data: {
          wallet: {
            id: WALLET,
            name: 'Household',
            currency: 'CHF',
            created: '2026-01-01T00:00:00.000Z',
          },
          contents: {
            accounts: [{ ...ACCOUNT_ROW, color: 'url(x)' }],
            categories: [
              { id: uuid(3), name: 'Food', color: '', icon: 'x', key: null },
            ],
          },
        },
      }),
    ).build({ id: uuid(9), idKey: new Uint8Array(32) }, 'CHF')
    expect(contentRows(contents, 'accounts')[0]!.color).toBe(nameColor('Cash'))
    expect(contentRows(contents, 'categories')[0]!.color).toBe(
      NEW_CATEGORY_COLOR,
    )
  })

  it('refuses a file a newer version of the app wrote', () => {
    expect(refusal(file({ formatVersion: FORMAT_VERSION + 1 }))).toBe(
      'newerVersion',
    )
  })

  it('refuses a version this app never wrote', () => {
    expect(refusal(file({ formatVersion: 0 }))).toBe('malformed')
  })

  it('refuses a file carrying no version', () => {
    expect(refusal(file({ formatVersion: undefined }))).toBe('malformed')
  })

  it('refuses a file whose version is not a whole number', () => {
    expect(refusal(file({ formatVersion: '1' }))).toBe('malformed')
  })

  it('reads a missing table as empty', () => {
    const contents = detectImport(file()).build(
      { id: uuid(9), idKey: new Uint8Array(32) },
      'CHF',
    )

    expect(contentRows(contents, 'records')).toEqual([])
  })

  it('refuses a row carrying a wallet id', () => {
    expect(
      refusal(
        file({
          data: {
            contents: { accounts: [{ ...ACCOUNT_ROW, walletId: WALLET }] },
          },
        }),
      ),
    ).toBe('malformed')
  })

  it('refuses a file with a table this version does not know', () => {
    expect(refusal(file({ data: { contents: { budgets: [] } } }))).toBe(
      'malformed',
    )
  })

  it('refuses a row missing a required value', () => {
    const { currency: _, ...account } = ACCOUNT_ROW
    expect(refusal(file({ data: { contents: { accounts: [account] } } }))).toBe(
      'malformed',
    )
  })

  it('refuses a file whose wallet has no currency', () => {
    expect(
      refusal(file({ data: { wallet: { id: WALLET, name: 'Household' } } })),
    ).toBe('malformed')
  })

  it('does not recognise a file another app wrote', () => {
    expect(refusal(file({ formatName: 'ynab' }))).toBe('unsupported')
  })

  it('does not recognise a file that is not JSON at all', () => {
    expect(refusal('date,payee,amount\n2026-01-01,Shop,-12')).toBe(
      'unsupported',
    )
  })
})
