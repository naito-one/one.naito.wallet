import { DateTime } from 'luxon'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  dismissSyncReminder,
  forgetSyncReminder,
  recordFirstData,
  syncReminderDue,
} from './syncReminder'

const items = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (key: string) => items.get(key) ?? null,
  setItem: (key: string, value: string) => items.set(key, value),
  removeItem: (key: string) => items.delete(key),
})

const FIRST = DateTime.fromISO('2026-01-15T10:00:00Z')

/**
 * Move the clock to `months` after the first data
 */
function after(months: number, days = 0) {
  vi.setSystemTime(FIRST.plus({ months, days }).toJSDate())
}

beforeEach(() => {
  vi.useFakeTimers()
  forgetSyncReminder()
})

afterEach(() => vi.useRealTimers())

describe('sync reminder', () => {
  it('is never due on a device without data', () => {
    after(40)
    expect(syncReminderDue()).toBe(false)
  })

  it('is due 3 months after the first data, until dismissed', () => {
    after(0)
    recordFirstData()

    after(3, -1)
    expect(syncReminderDue()).toBe(false)
    after(3)
    expect(syncReminderDue()).toBe(true)
    after(4)
    expect(syncReminderDue()).toBe(true)

    dismissSyncReminder()
    expect(syncReminderDue()).toBe(false)
  })

  it('is due again every 12 months after the first time', () => {
    after(0)
    recordFirstData()
    after(3)
    dismissSyncReminder()

    after(15, -1)
    expect(syncReminderDue()).toBe(false)
    after(15)
    expect(syncReminderDue()).toBe(true)
    dismissSyncReminder()

    after(27, -1)
    expect(syncReminderDue()).toBe(false)
    after(27)
    expect(syncReminderDue()).toBe(true)
  })

  it('shows once after several missed due dates', () => {
    after(0)
    recordFirstData()

    after(40)
    expect(syncReminderDue()).toBe(true)
    dismissSyncReminder()

    after(50)
    expect(syncReminderDue()).toBe(false)
    after(51)
    expect(syncReminderDue()).toBe(true)
  })

  it('counts from the first data, not from data stored later', () => {
    after(0)
    recordFirstData()
    after(2)
    recordFirstData()

    after(3)
    expect(syncReminderDue()).toBe(true)
  })
})
