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

  it('reads the wallet name and currency', () => {
    expect(detectImport(file()).wallet).toEqual({
      name: 'Household',
      currency: 'CHF',
    })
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
