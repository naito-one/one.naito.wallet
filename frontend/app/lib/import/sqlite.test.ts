import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { isSqlite, openSqlite } from './sqlite'

function database(statements: string[]): Uint8Array {
  const db = new DatabaseSync(':memory:')
  for (const statement of statements) {
    db.exec(statement)
  }
  const bytes = db.serialize()
  db.close()
  return bytes
}

describe('reading a SQLite file', () => {
  it('reads every value type, the rowid alias and a column added later', () => {
    const bytes = database([
      'CREATE TABLE things (id INTEGER PRIMARY KEY, label TEXT, small INTEGER, big INTEGER, real REAL, data BLOB)',
      `INSERT INTO things VALUES (7, 'émoji 💰', -3, 1796572937617, 0.005, x'00ff10'), (8, NULL, 0, 1, -2.5, NULL)`,
      'ALTER TABLE things ADD COLUMN late TEXT',
    ])

    expect(openSqlite(bytes).table('things')).toEqual([
      {
        id: 7,
        label: 'émoji 💰',
        small: -3,
        big: 1796572937617,
        real: 0.005,
        data: new Uint8Array([0, 255, 16]),
        late: null,
      },
      {
        id: 8,
        label: null,
        small: 0,
        big: 1,
        real: -2.5,
        data: null,
        late: null,
      },
    ])
  })

  it('reads a table spread over many pages, with texts longer than a page', () => {
    const long = 'x'.repeat(20_000)
    const inserts = Array.from(
      { length: 3000 },
      (_, i) =>
        `INSERT INTO rows (n, text) VALUES (${i}, '${i % 500 === 0 ? long : `row ${i}`}')`,
    )
    const bytes = database([
      'PRAGMA page_size = 1024',
      'CREATE TABLE rows (n INTEGER, text TEXT)',
      ...inserts,
    ])

    const rows = openSqlite(bytes).table('rows')!

    expect(rows.map((row) => row.n)).toEqual(
      Array.from({ length: 3000 }, (_, i) => i),
    )
    expect(rows[500]!.text).toBe(long)
    expect(rows[501]!.text).toBe('row 501')
  })

  it('answers null for a table the file does not hold', () => {
    expect(openSqlite(database(['CREATE TABLE a (b)'])).table('c')).toBeNull()
  })

  it('tells a SQLite file from any other', () => {
    expect(isSqlite(database([]))).toBe(true)
    expect(isSqlite(new TextEncoder().encode('{"json": true}'))).toBe(false)
  })
})
