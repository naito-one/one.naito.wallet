import { describe, expect, it } from 'vitest'
import { ATTEMPTS, createFlushScheduler, type FlushState } from './flush'

/**
 * Create a flush whose calls the test resolves or rejects by hand
 */
function controllable() {
  const calls: { resolve: () => void; reject: (err: Error) => void }[] = []
  const flush = () =>
    new Promise<void>((resolve, reject) => {
      calls.push({ resolve, reject })
    })
  return { flush, calls }
}

/**
 * Create a scheduler that records its reports and retries without a real timer
 */
function scheduler(flush: () => Promise<void>) {
  const reports: FlushState[] = []
  const waited: number[] = []
  const it = createFlushScheduler({
    flush,
    report: (state) => reports.push({ ...state }),
    wait: async (ms) => {
      waited.push(ms)
    },
  })
  return { ...it, reports, waited }
}

/**
 * Let the scheduler run until it waits again
 */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('createFlushScheduler', () => {
  it('does not make the caller wait for the flush', async () => {
    const { flush, calls } = controllable()
    const { schedule } = scheduler(flush)

    schedule()
    await settle()

    // the flush is still pending
    expect(calls).toHaveLength(1)
  })

  it('marks the database unflushed before the flush starts', async () => {
    // a tab closing before the report would lose the write without warning
    const order: string[] = []
    const { schedule } = createFlushScheduler({
      flush: async () => {
        order.push('flush')
      },
      report: () => order.push('report'),
    })

    schedule()
    await settle()

    expect(order[0]).toBe('report')
    expect(order).toContain('flush')
  })

  it('runs exactly one more flush for every request made during a flush', async () => {
    const { flush, calls } = controllable()
    const { schedule } = scheduler(flush)

    schedule()
    await settle()
    for (let i = 0; i < 20; i++) {
      schedule()
    }
    expect(calls).toHaveLength(1)

    calls[0]!.resolve()
    await settle()

    expect(calls).toHaveLength(2)
  })

  it('runs another flush for a write made during a flush', async () => {
    const { flush, calls } = controllable()
    const { schedule, drain } = scheduler(flush)

    schedule()
    await settle()
    schedule()
    calls[0]!.resolve()
    await settle()
    expect(calls).toHaveLength(2)

    let drained = false
    void drain().then(() => (drained = true))
    await settle()
    expect(drained).toBe(false)

    calls[1]!.resolve()
    await settle()
    expect(drained).toBe(true)
  })

  it('reports the database flushed once nothing is running or queued', async () => {
    const { flush, calls } = controllable()
    const { schedule, state, reports } = scheduler(flush)

    schedule()
    await settle()
    expect(state().unflushed).toBe(true)

    calls[0]!.resolve()
    await settle()

    expect(state()).toEqual({ unflushed: false, failures: 0 })
    expect(reports.at(-1)).toEqual({ unflushed: false, failures: 0 })
  })

  it('drains immediately when nothing was written, and reports the database on disk', async () => {
    const { flush } = controllable()
    const { drain } = scheduler(flush)

    await expect(drain()).resolves.toBe(true)
  })

  it('starts a new round when draining after a round gave up', async () => {
    const { flush, calls } = controllable()
    const { schedule, drain, state } = scheduler(flush)

    schedule()
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      await settle()
      calls[attempt]!.reject(new Error('no space'))
    }
    await settle()
    expect(state().failures).toBe(1)
    const started = calls.length

    // the page flushes while the dialog blocks the unload
    const draining = drain()
    await settle()
    expect(calls.length).toBe(started + 1)

    calls.at(-1)!.resolve()

    await expect(draining).resolves.toBe(true)
    expect(state()).toEqual({ unflushed: false, failures: 0 })
  })

  it('reports the database not on disk when the drained round gives up too', async () => {
    const { flush, calls } = controllable()
    const { schedule, drain } = scheduler(flush)

    schedule()
    const draining = drain()
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      await settle()
      calls[attempt]!.reject(new Error('no space'))
    }

    await expect(draining).resolves.toBe(false)
  })

  it('retries a failed flush until it succeeds', async () => {
    const { flush, calls } = controllable()
    const { schedule, state, waited } = scheduler(flush)

    schedule()
    await settle()
    calls[0]!.reject(new Error('no space'))
    await settle()

    expect(calls).toHaveLength(2)
    expect(waited).toHaveLength(1)

    calls[1]!.resolve()
    await settle()

    expect(state()).toEqual({ unflushed: false, failures: 0 })
  })

  it('gives up after a limited number of attempts', async () => {
    const { flush, calls } = controllable()
    const { schedule, state, waited } = scheduler(flush)

    schedule()
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      await settle()
      calls[attempt]!.reject(new Error('no space'))
    }
    await settle()

    expect(calls).toHaveLength(ATTEMPTS)
    // the delay doubles on every attempt, and we don't wait after the last failure
    expect(waited).toHaveLength(ATTEMPTS - 1)
    expect(waited[1]).toBe(waited[0]! * 2)
  })

  it('keeps the database unflushed when a round gives up', async () => {
    const { flush, calls } = controllable()
    const { schedule, state, reports } = scheduler(flush)

    schedule()
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      await settle()
      calls[attempt]!.reject(new Error('no space'))
    }
    await settle()

    expect(state()).toEqual({ unflushed: true, failures: 1 })
    expect(reports.at(-1)).toEqual({ unflushed: true, failures: 1 })
  })

  it('resolves a drain when a round gives up', async () => {
    const { flush, calls } = controllable()
    const { schedule, drain } = scheduler(flush)

    schedule()
    let drained = false
    void drain().then(() => (drained = true))

    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      await settle()
      calls[attempt]!.reject(new Error('no space'))
    }
    await settle()

    expect(drained).toBe(true)
  })

  it('retries on the next write after a round gave up, and clears the failure once that succeeds', async () => {
    const { flush, calls } = controllable()
    const { schedule, state } = scheduler(flush)

    schedule()
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      await settle()
      calls[attempt]!.reject(new Error('no space'))
    }
    await settle()
    expect(state().failures).toBe(1)

    schedule()
    await settle()
    calls.at(-1)!.resolve()
    await settle()

    expect(state()).toEqual({ unflushed: false, failures: 0 })
  })
})
