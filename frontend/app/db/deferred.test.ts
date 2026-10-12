import { PGlite } from '@electric-sql/pglite'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { deferredClient } from './deferred'

// creating a PGlite takes about 1.5 s, so all tests share these two databases
let first: PGlite
let second: PGlite

beforeAll(async () => {
  ;[first, second] = await Promise.all([PGlite.create(), PGlite.create()])
  await first.exec(
    `CREATE TABLE who (name text); INSERT INTO who VALUES ('first')`,
  )
  await second.exec(
    `CREATE TABLE who (name text); INSERT INTO who VALUES ('second')`,
  )
})

afterAll(async () => {
  await Promise.all([first.close(), second.close()])
})

describe('deferredClient', () => {
  it('runs a query started before there is a connection once there is one', async () => {
    let connect!: (connection: PGlite) => void
    const connecting = new Promise<PGlite>((resolve) => {
      connect = resolve
    })
    const db = drizzle({ client: deferredClient(() => connecting), schema: {} })

    const rows = db.execute(sql`SELECT name FROM who`)
    connect(first)

    expect((await rows).rows).toEqual([{ name: 'first' }])
  })

  it('runs each query on the connection open at that moment', async () => {
    let current = first
    const db = drizzle({ client: deferredClient(() => current), schema: {} })

    expect((await db.execute(sql`SELECT name FROM who`)).rows).toEqual([
      { name: 'first' },
    ])
    current = second
    expect((await db.execute(sql`SELECT name FROM who`)).rows).toEqual([
      { name: 'second' },
    ])
  })
})
