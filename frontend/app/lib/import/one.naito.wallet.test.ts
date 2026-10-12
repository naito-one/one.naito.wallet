import { describe, expect, it } from 'vitest'
import { contentRows } from '~/sync/registry'
import { FORMAT_NAME, FORMAT_VERSION } from './one.naito.wallet'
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
 * The reason a file was refused for, so a failing expectation names it rather than the message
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

  it('counts the records the file holds', () => {
    expect(detectImport(file()).recordCount).toBe(0)
  })

  it('reads the name and currency the file names', () => {
    expect(detectImport(file()).wallet).toEqual({
      name: 'Household',
      currency: 'CHF',
    })
  })

  it('asks for no default categories, since the file carries the ones its wallet had', () => {
    expect(detectImport(file()).seedDefaults).toBe(false)
  })

  it('points every row it read at the wallet being created', () => {
    const contents = detectImport(file()).build(uuid(9), 'CHF')
    const [account] = contentRows(contents, 'accounts')
    expect(account!.walletId).toBe(uuid(9))
    expect(account!.id).not.toBe(ACCOUNT)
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

  it('reads a part of a wallet the file names no rows of as holding none', () => {
    const contents = detectImport(file()).build(uuid(9), 'CHF')

    expect(contentRows(contents, 'records')).toEqual([])
  })

  it('refuses a row naming the wallet it belongs to, which the envelope names once for all of them', () => {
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

  it('refuses a file naming a part of a wallet this version does not know', () => {
    expect(refusal(file({ data: { contents: { budgets: [] } } }))).toBe(
      'malformed',
    )
  })

  it('refuses a row missing a value it cannot be stored without', () => {
    const { currency: _, ...account } = ACCOUNT_ROW
    expect(refusal(file({ data: { contents: { accounts: [account] } } }))).toBe(
      'malformed',
    )
  })

  it('refuses a file whose wallet names no currency', () => {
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
