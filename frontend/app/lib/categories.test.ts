import { describe, expect, it } from 'vitest'
import type * as schema from '~/db/schema'
import {
  ADJUSTMENTS,
  isTransfer,
  recordCategories,
  recordCategory,
  TRANSFERS,
} from './categories'

const WALLET = '00000000-0000-4000-8000-000000000001'

function category(overrides: Partial<schema.Category> = {}): schema.Category {
  return {
    id: crypto.randomUUID(),
    walletId: WALLET,
    categoryId: null,
    name: 'Groceries',
    color: '#123456',
    icon: 'material-symbols:apps',
    key: null,
    opTime: new Date('2026-01-01T00:00:00.000Z'),
    deleted: false,
    ...overrides,
  }
}

const transfers = () => category({ name: 'Transfers', key: TRANSFERS })

describe('isTransfer', () => {
  it('reads a half whose counterpart was never stored as a transfer', () => {
    // the bug: an import that held only one side of the transfer, and a transfer to outside the wallet, both leave the link null
    expect(isTransfer(transfers(), null)).toBe(true)
  })

  it('reads a paired half as a transfer', () => {
    expect(isTransfer(transfers(), crypto.randomUUID())).toBe(true)
  })

  it('reads a paired record as a transfer whatever category it carries', () => {
    // updateRecord and deleteRecord already act on the pair, so the entry saying otherwise would be the one lying
    expect(isTransfer(category(), crypto.randomUUID())).toBe(true)
  })

  it('reads a paired record whose category this device does not hold as a transfer', () => {
    // a stream delivers categories and records separately, so holding the record without its category is ordinary
    expect(isTransfer(undefined, crypto.randomUUID())).toBe(true)
  })

  it('reads an ordinary record as no transfer', () => {
    expect(isTransfer(category(), null)).toBe(false)
  })

  it('reads a record of another protected category as no transfer', () => {
    expect(isTransfer(category({ key: ADJUSTMENTS }), null)).toBe(false)
  })

  it('cannot tell an unpaired record with no category held', () => {
    expect(isTransfer(undefined, null)).toBe(false)
  })
})

describe('recordCategories', () => {
  it('leaves out the transfers category, which the transfer actions own', () => {
    const groceries = category()
    const chosen = recordCategories([groceries, transfers()])

    expect(chosen).toEqual([groceries])
  })

  it('keeps every other protected category, which a record may be filed under by hand', () => {
    const adjustments = category({ key: ADJUSTMENTS })

    expect(recordCategories([adjustments])).toEqual([adjustments])
  })

  it('leaves out every duplicate of the transfers category', () => {
    // nothing stops a wallet holding two, until the keyed defaults get deterministic ids (docs/decisions.md)
    expect(recordCategories([transfers(), transfers()])).toEqual([])
  })
})

describe('recordCategories', () => {
  it('keeps a category nested under the transfers category, which is no transfer itself', () => {
    // only the `transfers` key makes a record a transfer, so a category the user nested under it is an ordinary one. categoryTree then shows it as a root, the way it shows any category whose parent is missing
    const transfersCategory = transfers()
    const nested = category({ categoryId: transfersCategory.id })

    expect(recordCategories([transfersCategory, nested])).toEqual([nested])
  })
})

describe('recordCategory', () => {
  const TRANSFERS_ID = '00000000-0000-4000-8000-0000000000aa'
  const PICKED = '00000000-0000-4000-8000-0000000000bb'
  const STORED = '00000000-0000-4000-8000-0000000000cc'

  it('stores an ordinary record under the category the user picked', () => {
    expect(
      recordCategory({
        transfer: false,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: PICKED,
      }),
    ).toBe(PICKED)
  })

  it('stores a new transfer under the wallet transfers category, which the user never picks', () => {
    expect(
      recordCategory({
        transfer: true,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBe(TRANSFERS_ID)
  })

  it('leaves a stored transfer in the category it already carries', () => {
    // a wallet can hold two categories with the key, and the one this record carries may not be the one `find` returns
    expect(
      recordCategory({
        transfer: true,
        stored: STORED,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBe(STORED)
  })

  it("ignores what the picker last held on a transfer, whose category is not the user's to choose", () => {
    expect(
      recordCategory({
        transfer: true,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: PICKED,
      }),
    ).toBe(TRANSFERS_ID)
  })

  it('has no category for a transfer in a wallet holding none', () => {
    expect(
      recordCategory({
        transfer: true,
        stored: null,
        transfers: undefined,
        chosen: PICKED,
      }),
    ).toBeUndefined()
  })

  it('has no category for an ordinary record the user never picked one for', () => {
    expect(
      recordCategory({
        transfer: false,
        stored: null,
        transfers: TRANSFERS_ID,
        chosen: null,
      }),
    ).toBeUndefined()
  })
})
