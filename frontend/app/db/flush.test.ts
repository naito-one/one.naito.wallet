import { describe, expect, it } from 'vitest'
import { ATTEMPTS, createFlushScheduler, type FlushState } from './flush'

/**
 * A flush whose every call is resolved or rejected by the test, so a round can be held open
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
 * A scheduler with its reports recorded, and retries that don't wait for a real timer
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
 * Let whatever the scheduler started run to the point where it is waiting again
 */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('createFlushScheduler', () => {
  it('does not make the caller wait for the flush', async () => {
    const { flush, calls } = controllable()
    const { schedule } = scheduler(flush)

    schedule()
    await settle()

    // the flush is still open, and `schedule` returned long ago
    expect(calls).toHaveLength(1)
  })

  it('says the database is unflushed before the flush it is about to run starts', async () => {
    // a tab closing between the write and the first report would lose the write without warning, so the report comes first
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

  it('coalesces everything asked for while a flush runs into exactly one more', async () => {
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

  it('runs a flush after a write that landed while one was already running, since that one may not cover it', async () => {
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

  it('drains at once when nothing was written, saying the database is on disk', async () => {
    const { flush } = controllable()
    const { drain } = scheduler(flush)

    await expect(drain()).resolves.toBe(true)
  })

  it('starts another round when draining after one gave up, since nothing is running to wait for', async () => {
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

    // the dialog that blocks the unload is time the page has to get the data down, and this is what uses it
    const draining = drain()
    await settle()
    expect(calls.length).toBe(started + 1)

    calls.at(-1)!.resolve()

    await expect(draining).resolves.toBe(true)
    expect(state()).toEqual({ unflushed: false, failures: 0 })
  })

  it('says the database is not on disk when the round it drained gave up too', async () => {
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

  it('tries a failed flush again and recovers', async () => {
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

  it('gives up after a bounded number of attempts rather than retrying for ever', async () => {
    const { flush, calls } = controllable()
    const { schedule, state, waited } = scheduler(flush)

    schedule()
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      await settle()
      calls[attempt]!.reject(new Error('no space'))
    }
    await settle()

    expect(calls).toHaveLength(ATTEMPTS)
    // the delay is doubled on every attempt after the first, and the last failure is not waited on
    expect(waited).toHaveLength(ATTEMPTS - 1)
    expect(waited[1]).toBe(waited[0]! * 2)
  })

  it('keeps the database unflushed when a round gives up, since the writes are not on disk', async () => {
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

  it('releases a drain when a round gives up, so nothing waits for a flush that will not come', async () => {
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

  it('tries again on the next write after a round gave up, and clears the failure when it works', async () => {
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
