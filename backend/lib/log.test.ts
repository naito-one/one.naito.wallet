import { DrizzleQueryError } from 'drizzle-orm'
import pg from 'pg'
import { afterEach, describe, expect, it, vi } from 'vitest'
import log from './log'

/**
 * Returns what the logger wrote while running `write`
 */
function written(write: () => void): string {
  const out = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  write()
  return out.mock.calls.map(([chunk]) => String(chunk)).join('')
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('log', () => {
  it('replaces UUIDs, long numbers and tokens with :id in what it writes, but keeps URL hosts readable', () => {
    const err = new Error(
      'PostFinance answered 500 to GET /payment/transactions/123456789',
      {
        cause: new Error(
          'Failed to reach https://oauth2.googleapis.com/tokens/aB3dE5gH7jK9mN1pQ3sT5vX7:cancel for 1f0e9c1a-2b3c-4d5e-8f60-718293a4b5c6 and invoice HwPqzKbTxGuNcMvRsJdYaE',
        ),
      },
    )

    const line = written(() => log.error(err, 'Failed to charge a renewal'))

    expect(line).toContain('Failed to charge a renewal')
    expect(line).toContain('/payment/transactions/:id')
    expect(line).toContain('/tokens/:id:cancel')
    expect(line).toContain('https://oauth2.googleapis.com/tokens/')
    expect(line).not.toMatch(
      /123456789|aB3dE5gH7jK9mN1pQ3sT5vX7|1f0e9c1a|HwPqzKbTxGuNcMvRsJdYaE/,
    )
  })

  it("writes a database error's code and the names it carries, never the query or a value", () => {
    const refused = new pg.DatabaseError(
      'invalid input syntax for type uuid: "alice"',
      0,
      'error',
    )
    refused.code = '22P02'
    refused.table = 'users'
    const err = new DrizzleQueryError(
      'select * from "users" where "id" = $1',
      ['alice'],
      refused,
    )

    const line = written(() => log.error(err, 'Failed to find an account'))

    expect(line).toContain('DatabaseError 22P02 on users')
    expect(line).not.toContain('alice')
    expect(line).not.toContain('select')
  })
})
