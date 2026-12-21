import { DateTime } from 'luxon'
import { describe, expect, it } from 'vitest'
import { oneNaitoWalletFormat } from '../import/one.naito.wallet'
import { demoWallet } from '.'

const END = DateTime.fromISO('2027-03-10T12:00:00', { zone: 'Europe/Zurich' })

describe.each(['personal', 'business'] as const)('a %s demo wallet', (kind) => {
  const file = demoWallet(kind, END)
  const rows = (table: string) =>
    file.data.contents[table] as Record<string, string>[]
  const ids = (table: string) => new Set(rows(table).map((row) => row.id))

  it('has a history that runs until the day it is made for', () => {
    const datetimes = rows('records').map((r) =>
      DateTime.fromISO(r.datetime!).toMillis(),
    )

    expect(Math.max(...datetimes)).toBeLessThanOrEqual(
      END.endOf('day').toMillis(),
    )
    expect(datetimes.some((d) => d >= END.minus({ weeks: 1 }).toMillis())).toBe(
      true,
    )
  })

  it('names only rows the file holds', () => {
    const accounts = ids('accounts')
    const categories = ids('categories')
    const debts = ids('debts')
    for (const record of rows('records')) {
      expect(accounts).toContain(record.accountId)
      expect(categories).toContain(record.categoryId)
      if (record.debtId) {
        expect(debts).toContain(record.debtId)
      }
    }
  })

  it('is a file the import reads', () => {
    expect(
      oneNaitoWalletFormat.detect({ text: '', json: file, sqlite: null }),
    ).not.toBeNull()
  })
})
