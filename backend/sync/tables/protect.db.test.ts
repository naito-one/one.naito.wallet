import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { subscriber } from '../../db/database'
import { getSyncTable } from '../registry'
import { ProtectionError, Row } from '../types'
import { accountsSync } from './accounts'
import { categoriesSync } from './categories'
import { debtsSync } from './debts'
import { caller, createFixtures, LATER, write, type Fixtures } from './fixtures'
import { knownUsersSync } from './knownUsers'
import { labelsSync } from './labels'
import { plannedSync } from './planned'
import { plannedEntriesSync } from './plannedEntries'
import { plannedLabelsSync } from './plannedLabels'
import { recordLabelsSync } from './recordLabels'
import { recordsSync } from './records'

// runs each wallet table's `protect` through the real write path, because checking a foreign key's wallet is a query
// fixtures are committed and deleted after each test. Each write is rolled back

let fixtures: Fixtures

beforeEach(() => {
  fixtures = createFixtures()
})

afterEach(async () => {
  await fixtures.cleanup()
})

// importing the database module opens a listener connection. It would keep the process running after the last test
afterAll(async () => {
  await subscriber.close()
})

const sealedRow = {
  payload: 'AA==',
  cipherSuite: 'suite',
  opTime: LATER,
  deleted: false,
}

/**
 * Create two wallets with the same owner, each with an account, a category, a label, a planned payment and a record
 */
async function twoWallets() {
  const ownerId = await fixtures.user()
  const make = async () => {
    const walletId = await fixtures.wallet()
    await fixtures.grant({ userId: ownerId, walletId, grantedBy: ownerId })
    const account = await fixtures.account(walletId)
    const category = await fixtures.category(walletId)
    const label = await fixtures.label(walletId)
    const planned = await fixtures.planned(account.id, category.id)
    const record = await fixtures.record(account.id, category.id)
    return { walletId, account, category, label, planned, record }
  }
  return { ownerId, own: await make(), other: await make() }
}

describe.each([
  ['an account', accountsSync.name],
  ['a category', categoriesSync.name],
  ['a label', labelsSync.name],
  ['a debt', debtsSync.name],
])('%s', (_, name) => {
  it('is stored in the wallet it was written to, whatever wallet id the client sent', async () => {
    const { ownerId, own, other } = await twoWallets()

    const [stored] = await write(
      getSyncTable(name),
      caller(ownerId),
      own.walletId,
      [
        {
          id: crypto.randomUUID(),
          walletId: other.walletId,
          categoryId: null,
          ...sealedRow,
        },
      ],
    )

    expect(stored).toMatchObject({ walletId: own.walletId })
  })
})

describe('a planned payment', () => {
  const table = getSyncTable(plannedSync.name)

  it('cannot be created in an account of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()

    await expect(
      write(table, caller(ownerId), own.walletId, [
        {
          id: crypto.randomUUID(),
          accountId: other.account.id,
          categoryId: own.category.id,
          ...sealedRow,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('keeps its category when an edit points it at a category of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()

    const [stored] = await write(table, caller(ownerId), own.walletId, [
      { id: own.planned.id, categoryId: other.category.id, opTime: LATER },
    ])

    expect(stored).toMatchObject({ categoryId: own.category.id })
  })

  it('is stored with no link at all when the client sends neither a destination account nor a debt', async () => {
    const { ownerId, own } = await twoWallets()

    const [stored] = await write(table, caller(ownerId), own.walletId, [
      {
        id: crypto.randomUUID(),
        accountId: own.account.id,
        categoryId: own.category.id,
        ...sealedRow,
      },
    ])

    expect(stored).toMatchObject({ toAccountId: null, debtId: null })
  })

  it('cannot be pointed at an account of another wallet as a transfer destination', async () => {
    const { ownerId, own, other } = await twoWallets()

    await expect(
      write(table, caller(ownerId), own.walletId, [
        {
          id: crypto.randomUUID(),
          accountId: own.account.id,
          toAccountId: other.account.id,
          categoryId: own.category.id,
          debtId: null,
          ...sealedRow,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot be booked on a debt of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()
    const debt = await fixtures.debt(other.walletId)

    await expect(
      write(table, caller(ownerId), own.walletId, [
        {
          id: crypto.randomUUID(),
          accountId: own.account.id,
          toAccountId: null,
          categoryId: own.category.id,
          debtId: debt.id,
          ...sealedRow,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })
})

describe('a planned entry', () => {
  it('cannot be created on a planned payment of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()

    await expect(
      write(
        getSyncTable(plannedEntriesSync.name),
        caller(ownerId),
        own.walletId,
        [
          {
            id: crypto.randomUUID(),
            plannedId: other.planned.id,
            ...sealedRow,
          },
        ],
      ),
    ).rejects.toThrow(ProtectionError)
  })
})

describe('a record', () => {
  const table = getSyncTable(recordsSync.name)

  const newRecord = (fields: Row): Row => ({
    id: crypto.randomUUID(),
    debtId: null,
    plannedId: null,
    transferId: null,
    ...sealedRow,
    ...fields,
  })

  it('cannot be created in an account of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()

    await expect(
      write(table, caller(ownerId), own.walletId, [
        newRecord({ accountId: other.account.id, categoryId: own.category.id }),
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('cannot be created from a planned payment of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()

    await expect(
      write(table, caller(ownerId), own.walletId, [
        newRecord({
          accountId: own.account.id,
          categoryId: own.category.id,
          plannedId: other.planned.id,
        }),
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('keeps its category when an edit points it at a category of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()

    const [stored] = await write(table, caller(ownerId), own.walletId, [
      { id: own.record.id, categoryId: other.category.id, opTime: LATER },
    ])

    expect(stored).toMatchObject({ categoryId: own.category.id })
  })

  it('cannot be created without an account', async () => {
    const { ownerId, own } = await twoWallets()

    await expect(
      write(table, caller(ownerId), own.walletId, [
        newRecord({ accountId: null, categoryId: own.category.id }),
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('keeps its category when an edit clears it', async () => {
    const { ownerId, own } = await twoWallets()

    const [stored] = await write(table, caller(ownerId), own.walletId, [
      { id: own.record.id, categoryId: null, opTime: LATER },
    ])

    expect(stored).toMatchObject({ categoryId: own.category.id })
  })
})

describe('a batch of records', () => {
  it('checks each row against its own links', async () => {
    const { ownerId, own, other } = await twoWallets()
    const debt = await fixtures.debt(own.walletId)
    const created = {
      id: crypto.randomUUID(),
      accountId: own.account.id,
      categoryId: own.category.id,
      debtId: debt.id,
      plannedId: own.planned.id,
      transferId: null,
      ...sealedRow,
    }

    const [edited, stored] = await write(
      getSyncTable(recordsSync.name),
      caller(ownerId),
      own.walletId,
      [
        // the other wallet's category is restored, while the row below keeps the same category column
        { id: own.record.id, categoryId: other.category.id, opTime: LATER },
        created,
      ],
    )

    expect(edited).toMatchObject({ categoryId: own.category.id })
    expect(stored).toMatchObject({
      categoryId: own.category.id,
      debtId: debt.id,
      plannedId: own.planned.id,
    })
  })
})

describe.each([
  ['a planned payment', plannedLabelsSync.name, 'plannedId', 'planned'],
  ['a record', recordLabelsSync.name, 'recordId', 'record'],
] as const)('a label on %s', (type, name, key, parent) => {
  const table = () => getSyncTable(name)

  it('cannot be created with a label of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()

    await expect(
      write(table(), caller(ownerId), own.walletId, [
        {
          id: crypto.randomUUID(),
          [key]: own[parent].id,
          labelId: other.label.id,
          ...sealedRow,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it(`cannot be created on ${type} of another wallet`, async () => {
    const { ownerId, own, other } = await twoWallets()

    await expect(
      write(table(), caller(ownerId), own.walletId, [
        {
          id: crypto.randomUUID(),
          [key]: other[parent].id,
          labelId: own.label.id,
          ...sealedRow,
        },
      ]),
    ).rejects.toThrow(ProtectionError)
  })

  it('keeps its label when an edit points it at a label of another wallet', async () => {
    const { ownerId, own, other } = await twoWallets()
    const link =
      parent === 'record'
        ? await fixtures.recordLabel(own.record.id, own.label.id)
        : await fixtures.plannedLabel(own.planned.id, own.label.id)

    const [stored] = await write(table(), caller(ownerId), own.walletId, [
      { id: link.id, labelId: other.label.id, opTime: LATER },
    ])

    expect(stored).toMatchObject({ labelId: own.label.id })
  })
})

describe('a known-users entry', () => {
  it("is stored in the caller's list, whatever owner the client sent", async () => {
    const userId = await fixtures.user()
    const victimId = await fixtures.user()

    const [stored] = await write(
      getSyncTable(knownUsersSync.name),
      caller(userId),
      userId,
      [{ id: crypto.randomUUID(), ownerId: victimId, ...sealedRow }],
    )

    expect(stored).toMatchObject({ ownerId: userId })
  })

  it("cannot be overwritten in another user's list", async () => {
    const userId = await fixtures.user()
    const victimId = await fixtures.user()
    const entry = await fixtures.knownUser(victimId)

    const stored = await write(
      getSyncTable(knownUsersSync.name),
      caller(userId),
      userId,
      [{ id: entry.id, ownerId: userId, payload: 'AQ==', opTime: LATER }],
    )

    expect(stored).toEqual([])
  })
})
