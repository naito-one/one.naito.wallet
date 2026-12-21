// the database worker reports flushes to its own tab on the worker channel. `PGliteWorker` ignores unknown message types
// not a `BroadcastChannel`, because a message on one evicts frozen pages from the back/forward cache
/**
 * Message type of a flush report
 */
export const FLUSH_REPORT = 'nt1:flush'
/**
 * Message type the leader's worker sends before it loads the database
 */
export const BOOT_REPORT = 'nt1:boot'
export const DRAIN_REQUEST = 'nt1:drain'
export const DRAIN_REPLY = 'nt1:drained'

/**
 * Dependencies of a flush scheduler
 */
export interface FlushDeps {
  /**
   * Write the database to disk. Rejects on failure
   */
  flush: () => Promise<void>
  /**
   * Called when the state changes
   */
  report: (state: FlushState) => void
  /**
   * Delay in ms before retrying a failed flush, doubled on every attempt
   */
  retryDelay?: number
  /**
   * Wait `ms`. Overridden by tests to skip real timers
   */
  wait?: (ms: number) => Promise<void>
}

export interface FlushState {
  /**
   * True if some writes aren't on disk yet
   */
  unflushed: boolean
  /**
   * Number of flush rounds that gave up since the last success
   */
  failures: number
}

export interface FlushScheduler {
  /**
   * Request a flush without waiting for it
   */
  schedule: () => void
  /**
   * Flush and wait for it. Retries if the last round gave up
   *
   * @returns True if the database is on disk
   */
  drain: () => Promise<boolean>
  state: () => FlushState
}

/**
 * Attempts of a flush round before giving up
 */
export const ATTEMPTS = 4

/**
 * Default delay in ms before retrying a failed flush
 */
export const DEFAULT_RETRY_DELAY = 50

/**
 * Create a scheduler writing the database to disk in the background, so writes don't wait for the disk
 *
 * Unlike PGlite's `relaxedDurability`, we know when writes are not on disk yet
 *
 * One flush runs at a time, with at most one queued
 */
export function createFlushScheduler({
  flush,
  report,
  retryDelay = DEFAULT_RETRY_DELAY,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: FlushDeps): FlushScheduler {
  let running = false
  let queued = false
  let failures = 0
  let waiting: ((flushed: boolean) => void)[] = []

  function state(): FlushState {
    return { unflushed: running || queued || failures > 0, failures }
  }

  /**
   * Flush, and retry on failure
   *
   * @returns True if the database reached the disk
   */
  async function attempt(): Promise<boolean> {
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      try {
        await flush()
        return true
      } catch (err) {
        console.error(
          `Failed to write the local database to disk, attempt ${attempt} of ${ATTEMPTS}`,
          err,
        )
        if (attempt < ATTEMPTS) {
          await wait(retryDelay * 2 ** (attempt - 1))
        }
      }
    }
    return false
  }

  async function run() {
    let flushed: boolean
    do {
      queued = false
      flushed = await attempt()
      // a round that gave up stops. the next write or drain starts another round
    } while (queued && flushed)
    running = false
    failures = flushed ? 0 : failures + 1
    report(state())
    const pending = waiting
    waiting = []
    for (const resolve of pending) {
      resolve(flushed)
    }
  }

  function schedule() {
    if (running) {
      queued = true
      return
    }
    running = true
    // reported before flushing, so closing the tab meanwhile shows a warning
    report(state())
    void run()
  }

  return {
    schedule,
    drain() {
      // after a round gave up nothing is running, so we start a new round
      if (!running && !queued && failures > 0) {
        schedule()
      }
      if (!running && !queued) {
        return Promise.resolve(failures === 0)
      }
      return new Promise((resolve) => waiting.push(resolve))
    },
    state,
  }
}
