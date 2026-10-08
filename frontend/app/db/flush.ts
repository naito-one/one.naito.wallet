/**
 * The worker holding the database tells its own tab what it has written, and answers a request to wait for the rest, over the channel the tab created it on. `PGliteWorker` ignores a message type it doesn't know, and `database.ts` holds the `Worker` object, so the two talk past it
 *
 * Not a `BroadcastChannel`, which would reach every tab: a message arriving on one evicts a frozen page from the back/forward cache
 */
export const FLUSH_REPORT = 'nt1:flush'
export const DRAIN_REQUEST = 'nt1:drain'
export const DRAIN_REPLY = 'nt1:drained'

/**
 * What a scheduler needs to do its work
 */
export interface FlushDeps {
  /**
   * Write the database to disk. Expected to resolve once it is there, and to reject if it couldn't be
   */
  flush: () => Promise<void>
  /**
   * Called whenever the state changes: when the database becomes unflushed, when it is on disk again, and when a round of flushes gives up
   */
  report: (state: FlushState) => void
  /**
   * Delay before a failed flush is tried again, in ms, doubled on every attempt after the first
   */
  retryDelay?: number
  /**
   * Overridden by the tests, so a retry doesn't wait for a real timer
   */
  wait?: (ms: number) => Promise<void>
}

export interface FlushState {
  /**
   * Whether anything written is not on disk yet, which covers a flush running, one queued behind it, and a round that gave up
   */
  unflushed: boolean
  /**
   * How many rounds of flushes have given up since the last one that worked
   */
  failures: number
}

export interface FlushScheduler {
  /**
   * Ask for the database to be written to disk. Returns at once, so a write is not charged for the flush
   */
  schedule: () => void
  /**
   * Write everything outstanding to disk and wait for it, starting a round again when the last one gave up
   *
   * @returns Whether the database is on disk. False says the writes are still only in memory, so a caller must not report them as saved
   */
  drain: () => Promise<boolean>
  state: () => FlushState
}

/**
 * Attempts at one flush before a round gives up and the data is declared unsafe
 */
export const ATTEMPTS = 4

/**
 * In ms
 */
export const DEFAULT_RETRY_DELAY = 50

/**
 * Writes the database to disk on its own schedule, so a write doesn't wait for the disk but nothing is lost silently
 *
 * PGlite offers the two ends of this and nothing in between: it either waits for every commit to reach IndexedDB, which costs about 130ms a commit, or it fires the write off under `relaxedDurability` and never looks at the result, which loses whatever hadn't landed when the tab went away. Taking the scheduling over gives the speed of the second with the knowledge of the first: `unflushed` says whether the database on disk is behind the one in memory, which is what the app warns about before the page is unloaded
 *
 * One flush runs at a time, with at most one queued behind it, since a flush writes everything outstanding and more than one queued would write it twice. A write that lands while a flush runs may not be covered by it, so it queues another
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
   * One flush, tried again while it fails
   *
   * @returns Whether the database reached the disk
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
      // a round that gave up stops here rather than spinning. `failures` keeps the app warning about it, and the next write or drain starts another round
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
    // reported before the flush starts: a tab closing in between would lose the write with nothing having warned about it
    report(state())
    void run()
  }

  return {
    schedule,
    drain() {
      // a round that gave up left nothing running, so waiting alone would wait for a flush that is never coming. This is the one thing that retries one without a write to carry it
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
