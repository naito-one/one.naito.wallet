import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '~/db/schema'
import { createTestDatabase, type TestDatabase } from '~/db/testing'
import { sheetSources, type Decisions } from './review'
import type { Cell, Sheet, SourceRow } from './sheet'
import {
  findTemplate,
  rememberDecisions,
  rememberedDecisions,
  saveTemplate,
  sheetSignature,
  templateFits,
  type TemplateMapping,
} from './templates'

let database: TestDatabase
let db: TestDatabase['db']

beforeAll(async () => {
  database = await createTestDatabase()
  db = database.db
})

afterAll(async () => {
  await database.close()
})

afterEach(async () => {
  await database.truncate()
})

const OWNER = '00000000-0000-4000-8000-0000000000aa'
const WALLET = '00000000-0000-4000-8000-000000000001'

const HEADER: Cell[] = ['Date valeur', 'Texte comptable', 'Montant', 'Compte']

function sheet(rows: Cell[][], header: Cell[] | null = HEADER): Sheet {
  return { name: 'Export', rows: header ? [header, ...rows] : rows }
}

const BODY: Cell[][] = [
  ['02.11.2026', 'Migros', -35.45, 'Compte privé'],
  ['31.10.2026', 'SBB Mobile', -2.4, 'Compte privé'],
]

const MAPPING: TemplateMapping = {
  sheet: 'Export',
  header: 0,
  roles: ['date', 'description', 'amount', 'account'],
  dateOrder: 'dmy',
  decimal: '.',
  cleanText: true,
  autoCategorise: true,
  accounts: {},
  categories: {},
  labels: {},
}

async function addAccount(name: string) {
  const id = crypto.randomUUID()
  await db.insert(schema.accounts).values({
    id,
    walletId: WALLET,
    name,
    color: '#fff',
    currency: 'CHF',
    created: new Date(),
  })
  return id
}

function source(over: Partial<SourceRow>): SourceRow {
  return {
    index: 1,
    datetime: new Date(2026, 10, 3),
    value: '-10.00',
    payee: null,
    description: null,
    account: null,
    category: null,
    subcategory: null,
    labels: [],
    currency: null,
    transfer: false,
    toAccount: null,
    pending: false,
    text: '',
    ...over,
  }
}

describe('import templates', () => {
  it('finds the template saved for a file with the same header', async () => {
    const signature = sheetSignature(sheet(BODY), 0)
    await saveTemplate(db, {
      ownerId: OWNER,
      signature,
      mapping: MAPPING,
    })

    const other = sheet(
      [['01.12.2026', 'Coop', -12, 'Compte privé']],
      [' date VALEUR', 'Texte  comptable', 'Montant', 'Compte'],
    )
    const found = await findTemplate(db, sheetSignature(other, 0))

    expect(found?.mapping).toEqual(MAPPING)
  })

  it('does not apply a template to a file with another header', async () => {
    await saveTemplate(db, {
      ownerId: OWNER,
      signature: sheetSignature(sheet(BODY), 0),
      mapping: MAPPING,
    })

    const other = sheet(BODY, ['Date', 'Text', 'Amount', 'Account'])
    expect(await findTemplate(db, sheetSignature(other, 0))).toBeUndefined()
  })

  it('tells headerless files apart by the kind of data in each column', async () => {
    const dates = sheet([['2026-11-03', -35.45, 'Migros']], null)
    const texts = sheet([['Migros', -35.45, '2026-11-03']], null)

    expect(sheetSignature(dates, -1)).not.toBe(sheetSignature(texts, -1))
    expect(sheetSignature(dates, -1)).toBe(
      sheetSignature(sheet([['2026-12-01', 12, 'Coop']], null), -1),
    )
  })

  it('updates the template it was given instead of adding one', async () => {
    const signature = sheetSignature(sheet(BODY), 0)
    const id = await saveTemplate(db, {
      ownerId: OWNER,
      signature,
      mapping: MAPPING,
    })
    const changed = { ...MAPPING, cleanText: false }

    await saveTemplate(db, {
      ownerId: OWNER,
      id,
      signature,
      mapping: changed,
    })

    const stored = await db.select().from(schema.importTemplates)
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ mapping: changed })
  })

  it('applies the most recently used of two templates for the same header', async () => {
    const signature = sheetSignature(sheet(BODY), 0)
    await db.insert(schema.importTemplates).values([
      {
        ownerId: OWNER,
        signature,
        mapping: MAPPING,
        usedAt: new Date(2026, 0, 1),
      },
      {
        ownerId: OWNER,
        signature,
        mapping: { ...MAPPING, sheet: 'Recent' },
        usedAt: new Date(2026, 5, 1),
      },
    ])

    expect((await findTemplate(db, signature))?.mapping.sheet).toBe('Recent')
  })

  it('does not apply a deleted template', async () => {
    const signature = sheetSignature(sheet(BODY), 0)
    await db.insert(schema.importTemplates).values({
      ownerId: OWNER,
      signature,
      mapping: MAPPING,
      usedAt: new Date(),
      deleted: true,
    })

    expect(await findTemplate(db, signature)).toBeUndefined()
  })
})

describe('remembered decisions', () => {
  it('keeps the decisions for accounts the next file does not name', async () => {
    const checking = await addAccount('Checking')
    const savings = await addAccount('Savings')
    const decided = (account: string, id: string): Decisions => ({
      accounts: new Map([[account, id]]),
      categories: new Map(),
      labels: new Map(),
    })
    const first = await rememberDecisions(
      db,
      WALLET,
      MAPPING,
      decided('CH01', checking),
    )

    const second = await rememberDecisions(
      db,
      WALLET,
      first,
      decided('CH02', savings),
    )

    expect(second.accounts).toEqual({ CH01: 'Checking', CH02: 'Savings' })
  })

  it('forgets the remembered account of a value the user chose to create', async () => {
    const decisions: Decisions = {
      accounts: new Map([['CH01', 'create']]),
      categories: new Map(),
      labels: new Map(),
    }
    const mapping = { ...MAPPING, accounts: { CH01: 'Checking' } }

    const remembered = await rememberDecisions(db, WALLET, mapping, decisions)

    expect(remembered.accounts).toEqual({})
  })

  it('maps a value to the account of the remembered name, in any wallet of the user', async () => {
    const main = await addAccount('Main')
    const rows = [source({ account: 'Compte 7sur7' })]
    const decisions: Decisions = {
      accounts: new Map([['Compte 7sur7', main]]),
      categories: new Map(),
      labels: new Map(),
    }
    const mapping = await rememberDecisions(db, WALLET, MAPPING, decisions)
    await db.delete(schema.accounts)
    const elsewhere = await addAccount('main')

    const remembered = await rememberedDecisions(
      db,
      WALLET,
      sheetSources(rows),
      mapping,
    )

    expect(remembered.decisions.accounts.get('Compte 7sur7')).toBe(elsewhere)
    expect(remembered.settled).toBe(true)
  })

  it('suggests a decision for a remembered name the wallet no longer has, and asks the user about it', async () => {
    const same = await addAccount('Compte 7sur7')
    const rows = [source({ account: 'Compte 7sur7' })]
    const mapping = {
      ...MAPPING,
      accounts: { 'Compte 7sur7': 'Renamed since' },
    }

    const remembered = await rememberedDecisions(
      db,
      WALLET,
      sheetSources(rows),
      mapping,
    )

    expect(remembered.decisions.accounts.get('Compte 7sur7')).toBe(same)
    expect(remembered.settled).toBe(false)
  })

  it('remembers an ignored label', async () => {
    const rows = [source({ labels: ['noise'] })]
    const decisions: Decisions = {
      accounts: new Map([['', 'create']]),
      categories: new Map(),
      labels: new Map([['noise', 'ignore']]),
    }
    const mapping = await rememberDecisions(db, WALLET, MAPPING, decisions)

    const remembered = await rememberedDecisions(
      db,
      WALLET,
      sheetSources(rows),
      mapping,
    )

    expect(remembered.decisions.labels.get('noise')).toBe('ignore')
  })

  it('does not remember a value the user created, since the next import finds it by name', async () => {
    const decisions: Decisions = {
      accounts: new Map([['Compte privé', 'create']]),
      categories: new Map([['Hobby', 'create']]),
      labels: new Map([['trip', 'create']]),
    }

    const mapping = await rememberDecisions(db, WALLET, MAPPING, decisions)

    expect(mapping).toMatchObject({ accounts: {}, categories: {}, labels: {} })
  })
})

describe('whether a template fits a file', () => {
  it('fits a file whose rows it reads', () => {
    expect(templateFits(sheet(BODY), MAPPING)).toBe(true)
  })

  it('does not fit a file whose amounts use another decimal mark', () => {
    const rows: Cell[][] = Array.from({ length: 10 }, (_, i) => [
      `${10 + i}.11.2026`,
      'Coop',
      `-1.2${i}`,
      'Compte privé',
    ])
    expect(templateFits(sheet(rows), { ...MAPPING, decimal: ',' })).toBe(false)
  })

  it('does not fit a file with fewer columns than it maps', () => {
    const short = sheet(
      BODY.map((cells) => cells.slice(0, 2)),
      HEADER.slice(0, 2),
    )
    expect(templateFits(short, MAPPING)).toBe(false)
  })
})
