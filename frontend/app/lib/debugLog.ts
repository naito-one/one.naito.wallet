import { shallowRef } from 'vue'

// what the app did lately, for the debug report a user sends to support during the open beta
// it holds no wallet content: every text goes through `scrub`, and an object only shows its type

/**
 * `localStorage` key of the open beta's end, so the next start records before the server answers
 */
const BETA_KEY = 'nt1:wallet:openBetaEnd'

/**
 * `localStorage` key of the user the stored entries belong to. Absent while they belong to nobody, such as before a login
 */
const OWNER_KEY = 'nt1:wallet:debugLogOwner'

/**
 * Prefix of the `localStorage` key of each page load's entries
 */
const RING_PREFIX = 'nt1:wallet:debugLog:'

/**
 * How many characters of entries a page load keeps, about 50 KB
 */
const RING_CHARS = 50_000

/**
 * How many page loads we keep, this one included
 */
const MAX_RINGS = 20

/**
 * How many characters an entry keeps
 */
const ENTRY_CHARS = 1000

/**
 * How long an entry other than an error waits in memory, in ms, so a burst of them costs one write
 */
const WRITE_DELAY = 1000

/**
 * How long an error waits in memory after a write, in ms, so an error loop doesn't write on every turn
 */
const ERROR_WRITE_INTERVAL = 200

export type LogKind =
  'boot' | 'error' | 'warn' | 'request' | 'sync' | 'page' | 'route'

export interface LogEntry {
  /**
   * When it happened, as an ISO 8601 date
   */
  time: string
  kind: LogKind
  text: string
}

/**
 * An entry, with the page load that recorded it
 */
export interface PageLogEntry extends LogEntry {
  page: string
}

// sorts by when the page loaded, so pruning drops the oldest
const page = `${Date.now().toString(36).padStart(9, '0')}-${Math.random().toString(36).slice(2, 6)}`
const ring: LogEntry[] = []
let ringChars = 0
let writeTimer: ReturnType<typeof setTimeout> | undefined
let lastWrite = 0

/**
 * The user this page load's entries belong to. When the stored owner changes, another tab forgot them
 */
let owner: string | null = null

/**
 * False once we know there is no open beta. Until the server answers, we keep entries in memory
 */
let recording = true

/**
 * When the open beta ends, as the server last said. Null outside the open beta
 */
export const openBetaEnd = shallowRef<string | null>(null)

/**
 * How far the server's clock is ahead of the device's, in ms. Null until the server answers
 */
export const clockOffset = shallowRef<number | null>(null)

/**
 * Returns the open beta's end this device stored. Once that date passed, we stop recording and forget the log
 */
function storedBetaEnd(): string | null {
  const end = localStorage.getItem(BETA_KEY)
  if (end && new Date(end) > new Date()) {
    return end
  }
  // the open beta ended
  if (end) {
    recording = false
  }
  localStorage.removeItem(BETA_KEY)
  forgetDebugLog()
  return null
}

/**
 * Keys of the stored page loads, oldest first
 */
function ringKeys(): string[] {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(RING_PREFIX)) {
      keys.push(key)
    }
  }
  return keys.sort()
}

function removeRings() {
  for (const key of ringKeys()) {
    localStorage.removeItem(key)
  }
}

function clearEntries() {
  ring.length = 0
  ringChars = 0
  removeRings()
}

/**
 * Store what the server says about the open beta. Null means there is none, so we stop recording and delete the log
 */
export function setOpenBetaEnd(end: string | null) {
  if (end && new Date(end) > new Date()) {
    openBetaEnd.value = end
    recording = true
    localStorage.setItem(BETA_KEY, end)
    flushDebugLog()
    return
  }
  openBetaEnd.value = null
  recording = false
  localStorage.removeItem(BETA_KEY)
  clearEntries()
}

/**
 * Give the entries to `userId`, when they log in. The entries of another user are forgotten first
 */
export function claimDebugLog(userId: string) {
  owner = userId
  try {
    const stored = localStorage.getItem(OWNER_KEY)
    if (stored !== null && stored !== userId) {
      clearEntries()
    }
    localStorage.setItem(OWNER_KEY, userId)
  } catch {
    // the login goes on without the log
  }
}

/**
 * Forget every entry, in every tab, when the user logs out. Recording goes on
 */
export function forgetDebugLog() {
  ring.length = 0
  ringChars = 0
  owner = null
  try {
    removeRings()
    localStorage.removeItem(OWNER_KEY)
  } catch {
    // the logout goes on without the log
  }
}

/**
 * Add an entry. `text` must hold nothing the user typed, see `describe`
 */
export function record(kind: LogKind, text: string) {
  if (!recording) {
    return
  }
  const entry = {
    time: new Date().toISOString(),
    kind,
    text: text.slice(0, ENTRY_CHARS),
  }
  ring.push(entry)
  ringChars += entry.text.length
  while (ringChars > RING_CHARS) {
    ringChars -= ring.shift()!.text.length
  }
  if (!openBetaEnd.value) {
    return
  }
  // a crash may follow an error, so we write it as soon as the interval allows
  if (kind !== 'error') {
    writeTimer ??= setTimeout(flushDebugLog, WRITE_DELAY)
    return
  }
  const delay = lastWrite + ERROR_WRITE_INTERVAL - performance.now()
  if (delay <= 0) {
    flushDebugLog()
  } else {
    clearTimeout(writeTimer)
    writeTimer = setTimeout(flushDebugLog, delay)
  }
}

/**
 * Store this page load's entries now, and drop the oldest page loads beyond `MAX_RINGS`
 */
export function flushDebugLog() {
  clearTimeout(writeTimer)
  writeTimer = undefined
  if (!openBetaEnd.value || ring.length === 0) {
    return
  }
  lastWrite = performance.now()
  try {
    const stored = localStorage.getItem(OWNER_KEY)
    // another tab forgot this user's entries, or gave the log to another user
    if (owner !== null && stored !== owner) {
      ring.length = 0
      ringChars = 0
      owner = stored
      return
    }
    owner = stored
    localStorage.setItem(RING_PREFIX + page, JSON.stringify(ring))
    for (const key of ringKeys().slice(0, -MAX_RINGS)) {
      localStorage.removeItem(key)
    }
  } catch {
    // a full storage loses the log, never the app. we don't log the failure, since that would call this function again
  }
}

/**
 * Every entry of every page load, oldest first
 */
export function readDebugLog(): PageLogEntry[] {
  const own = RING_PREFIX + page
  const entries: PageLogEntry[] = ring.map((entry) => ({ page, ...entry }))
  for (const key of ringKeys()) {
    if (key === own) {
      continue
    }
    const name = key.slice(RING_PREFIX.length)
    try {
      const stored = JSON.parse(localStorage.getItem(key)!) as LogEntry[]
      entries.push(...stored.map((entry) => ({ page: name, ...entry })))
    } catch {
      // a corrupt page load loses its own entries, never the report
    }
  }
  return entries.sort((a, b) => a.time.localeCompare(b.time))
}

/**
 * Remove from `text` what may come from the user. Postgres quotes the values in its messages, and Drizzle appends the params of a failed query
 */
export function scrub(text: string): string {
  return (
    text
      .split('\nparams:')[0]!
      // from the first quote to the last, since a value can hold quotes of its own
      .replace(/"[\s\S]*"/, '"…"')
      .replace(/'[\s\S]*'/, "'…'")
  )
}

/**
 * Describe an error by its class, its scrubbed message, the fields Postgres and the server add, and its stack
 */
function describeError(err: Error, depth = 0): string {
  const parts = [`${err.name}: ${scrub(err.message)}`]
  const fields = err as unknown as Record<string, unknown>
  for (const field of ['code', 'table', 'column', 'constraint', 'routine']) {
    if (typeof fields[field] === 'string') {
      parts.push(`${field}=${fields[field]}`)
    }
  }
  const details = fields.details as { i18n?: unknown } | undefined
  if (typeof details?.i18n === 'string') {
    parts.push(`i18n=${details.i18n}`)
  }
  // Chrome starts the stack with the message, so we only keep the frames
  const frames = (err.stack ?? '')
    .split('\n')
    .filter((line) => /^\s*at |^\S*@\S+:\d+:\d+$/.test(line))
    .slice(0, 8)
  parts.push(...frames.map((line) => scrub(line.trim())))
  if (err.cause instanceof Error && depth === 0) {
    parts.push(`cause: ${describeError(err.cause, 1)}`)
  }
  return parts.join('\n')
}

/**
 * Turn the arguments of a console call into an entry's text. Strings and errors are scrubbed, any other object only shows its type
 */
export function describe(args: unknown[]): string {
  return args
    .map((arg) => {
      if (typeof arg === 'string') {
        return scrub(arg)
      }
      if (arg instanceof Error) {
        return describeError(arg)
      }
      if (arg === null || typeof arg !== 'object') {
        return String(arg)
      }
      return `[${arg.constructor?.name ?? 'object'}]`
    })
    .join(' ')
}

/**
 * The path of a request URL, without its query and with a username replaced by `:username`
 */
function requestPath(url: string): string {
  const { pathname } = new URL(url, 'http://localhost')
  return pathname.replace(
    /^\/api\/users\/[^/]+\/(salt|status|paid-time|read-window|storage-limit)$/,
    '/api/users/:username/$1',
  )
}

/**
 * Record a request the app made, by its method, path, status and duration. `status` is null when the server couldn't be reached
 */
export function recordRequest(
  method: string,
  url: string,
  status: number | null,
  started: number,
) {
  const ms = Math.round(performance.now() - started)
  record(
    'request',
    `${method} ${requestPath(url)} ${status ?? 'unreachable'} ${ms}ms`,
  )
}

/**
 * Load the open beta's end this device stored, then record console errors and warnings, uncaught errors and the page's life. Returns a function undoing the recording
 */
export function installDebugLog(): () => void {
  openBetaEnd.value = storedBetaEnd()
  owner = localStorage.getItem(OWNER_KEY)
  const { error, warn } = console
  console.error = (...args: unknown[]) => {
    record('error', describe(args))
    error.apply(console, args)
  }
  console.warn = (...args: unknown[]) => {
    record('warn', describe(args))
    warn.apply(console, args)
  }

  // the tests run in Node, which has no page
  const listeners = typeof window === 'undefined' ? [] : pageListeners()
  for (const [target, type, listener] of listeners) {
    target.addEventListener(type, listener)
  }

  return () => {
    console.error = error
    console.warn = warn
    for (const [target, type, listener] of listeners) {
      target.removeEventListener(type, listener)
    }
  }
}

/**
 * Listeners recording uncaught errors and the page's life
 */
function pageListeners(): [EventTarget, string, (event: Event) => void][] {
  return [
    [
      window,
      'error',
      (event) => {
        const { error: thrown, message } = event as ErrorEvent
        // Chrome reports a layout that took two frames as an error, which breaks nothing
        if (message.startsWith('ResizeObserver loop')) {
          return
        }
        record('error', `Uncaught ${describe([thrown ?? message])}`)
      },
    ],
    [
      window,
      'unhandledrejection',
      (event) => {
        const { reason } = event as PromiseRejectionEvent
        record('error', `Unhandled rejection ${describe([reason])}`)
      },
    ],
    [
      document,
      'visibilitychange',
      () => {
        record('page', document.visibilityState)
        if (document.visibilityState === 'hidden') {
          flushDebugLog()
        }
      },
    ],
    [document, 'freeze', () => record('page', 'frozen')],
    [document, 'resume', () => record('page', 'resumed')],
    [
      window,
      'pagehide',
      (event) => {
        record(
          'page',
          (event as PageTransitionEvent).persisted ? 'cached' : 'unloaded',
        )
        flushDebugLog()
      },
    ],
    [
      window,
      'pageshow',
      (event) => {
        if ((event as PageTransitionEvent).persisted) {
          record('page', 'restored')
        }
      },
    ],
  ]
}
