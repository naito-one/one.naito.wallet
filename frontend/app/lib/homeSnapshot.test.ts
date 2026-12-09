import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { WalletItem } from '~/lib/walletItem'
import {
  forgetHomeSnapshot,
  readHomeSnapshot,
  saveHomeSnapshot,
  type HomeRow,
} from './homeSnapshot'

const items = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => items.set(key, value),
  removeItem: (key: string) => items.delete(key),
})

const USER = 'user-1'

function row(id: string, patch: Partial<WalletItem> = {}): HomeRow {
  return {
    item: {
      wallet: {
        id,
        name: `Wallet ${id}`,
        currency: 'CHF',
        rate: '1',
        decimals: 2,
        idKey: new Uint8Array([1, 2, 3]),
        created: new Date('2026-01-02T03:04:05.000Z'),
        opTime: new Date('2026-02-03T04:05:06.000Z'),
        deleted: false,
      },
      unopened: false,
      held: undefined,
      issued: [],
      owner: true,
      canWrite: true,
      stuck: false,
      rotatingHere: false,
      rotating: false,
      revoked: false,
      unverified: false,
      hasKey: true,
      ...patch,
    },
    issuerName: 'Ada',
    unverifiedIssuerKnown: false,
    keptOffline: true,
  }
}

beforeEach(() => items.clear())

describe('home snapshot', () => {
  it('reads back the rows saved by the same build for the same user, dates and bytes included', () => {
    const rows = [row('a'), row('b')]
    saveHomeSnapshot('build-1', USER, rows)

    const read = readHomeSnapshot('build-1', USER)
    expect(read).toEqual(rows)
    expect(read![0]!.item.wallet.created).toBeInstanceOf(Date)
    expect(read![0]!.item.wallet.idKey).toBeInstanceOf(Uint8Array)
  })

  it('reads nothing saved by another build, for another user or after being forgotten', () => {
    saveHomeSnapshot('build-1', USER, [row('a')])
    expect(readHomeSnapshot('build-2', USER)).toBeUndefined()
    expect(readHomeSnapshot('build-1', 'user-2')).toBeUndefined()
    expect(readHomeSnapshot('build-1', null)).toBeUndefined()

    forgetHomeSnapshot()
    expect(readHomeSnapshot('build-1', USER)).toBeUndefined()
  })

  // a fresh boot lists unopened wallets only once the user's stream is live, and learns from the server whether a rotation is stuck
  it('saves each row as a fresh boot shows it before sync runs', () => {
    saveHomeSnapshot('build-1', USER, [
      row('a', { stuck: true }),
      row('b', { unopened: true }),
    ])

    expect(readHomeSnapshot('build-1', USER)).toEqual([row('a')])
  })
})
