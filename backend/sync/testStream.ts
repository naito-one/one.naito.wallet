import {
  CLIENT_LEFT,
  SyncInMessage,
  SyncOutMessage,
  SyncStream,
} from './engine'

/**
 * A `SyncStream` the test pushes messages into and reads sent messages from
 */
export class TestStream implements SyncStream {
  readonly sent: SyncOutMessage[] = []
  closed = false
  private queue: { msg: SyncInMessage; handled: () => void }[] = []
  // settles the message the server is handling. The server asks for the next message when done
  private handling?: () => void
  private waiting: ((result: IteratorResult<SyncInMessage>) => void) | null =
    null
  private watchers: {
    predicate: (msg: SyncOutMessage) => boolean
    resolve: (msg: SyncOutMessage) => void
  }[] = []
  private ended = false

  async send(msg: SyncOutMessage): Promise<void> {
    if (this.ended) {
      throw new Error(CLIENT_LEFT)
    }
    this.sent.push(msg)
    const woken = this.watchers.filter((w) => w.predicate(msg))
    this.watchers = this.watchers.filter((w) => !w.predicate(msg))
    for (const watcher of woken) {
      watcher.resolve(msg)
    }
  }

  /**
   * Wait for a message the server sends, such as the reply to the handshake or an acknowledgement
   *
   * @returns The first message matching `predicate`, one already sent included
   */
  until(predicate: (msg: SyncOutMessage) => boolean): Promise<SyncOutMessage> {
    const found = this.sent.find(predicate)
    if (found) {
      return Promise.resolve(found)
    }
    return new Promise<SyncOutMessage>((resolve) =>
      this.watchers.push({ predicate, resolve }),
    )
  }

  /**
   * Send `msg` to the server
   *
   * @returns A promise settling once the server handled `msg`, acknowledgement included. Also settles when the stream ends
   */
  push(msg: SyncInMessage): Promise<void> {
    if (this.ended) {
      return Promise.resolve()
    }
    return new Promise<void>((handled) => {
      if (this.waiting) {
        const resolve = this.waiting
        this.waiting = null
        this.handling = handled
        resolve({ value: msg, done: false })
      } else {
        this.queue.push({ msg, handled })
      }
    })
  }

  close(): void {
    this.closed = true
    this.end()
  }

  end(): void {
    this.ended = true
    // the server will never finish the message it was handling
    this.settle()
    for (const { handled } of this.queue.splice(0)) {
      handled()
    }
    if (this.waiting) {
      const resolve = this.waiting
      this.waiting = null
      resolve({ value: undefined as never, done: true })
    }
  }

  [Symbol.asyncIterator](): AsyncIterator<SyncInMessage> {
    return {
      next: (): Promise<IteratorResult<SyncInMessage>> => {
        this.settle()
        const next = this.queue.shift()
        if (next) {
          this.handling = next.handled
          return Promise.resolve({ value: next.msg, done: false })
        }
        if (this.ended) {
          return Promise.resolve({ value: undefined as never, done: true })
        }
        return new Promise((resolve) => {
          this.waiting = resolve
        })
      },
    }
  }

  private settle() {
    const handling = this.handling
    this.handling = undefined
    handling?.()
  }
}
