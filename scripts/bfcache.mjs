/**
 * Report whether a page can be restored from Chrome's back/forward cache, and why not when it can't
 *
 * DevTools' own "Test back/forward cache" names only the first reason it finds and reports a browser-side eviction as an unactionable "Internal error". This drives a real Chrome over the DevTools protocol instead: it loads the page, navigates away, goes back, and prints `Page.backForwardCacheNotUsed` together with Chrome's internal bfcache histograms, which carry the numeric reason behind that "Internal error"
 *
 * Usage:
 *
 *     node scripts/bfcache.mjs <url> [url to navigate away to]
 *
 * `INIT_SCRIPT` runs in the page before anything else, which is how a suspect is bisected: neutralise one thing, see whether the page is restored. These found the `vue-router` eviction documented in `docs/decisions.md`:
 *
 *     INIT_SCRIPT='window.Worker = function () { throw new Error("blocked") }'   # the local database never opens
 *     INIT_SCRIPT='history.replaceState = function () {}'                       # the router writes no history
 *
 * `SETTLE` is how long the page is given before it is navigated away from, `CHROME` the browser binary, `PORT` its debugging port. Needs Node 22 for its global `WebSocket`
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2]
const away = process.argv[3] ?? 'https://example.com/'
if (!url) {
  console.error(
    'Usage: node scripts/bfcache.mjs <url> [url to navigate away to]',
  )
  process.exit(2)
}

const CANDIDATES = [
  process.env.CHROME,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome`,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]
const chromePath = CANDIDATES.find((path) => path && existsSync(path))
if (!chromePath) {
  console.error('No Chrome found. Set CHROME to its binary')
  process.exit(2)
}

const PORT = Number(process.env.PORT ?? 9222)
const SETTLE = Number(process.env.SETTLE ?? 8000)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// a profile of its own, so the run starts with an empty local database and no session
const profile = mkdtempSync(join(tmpdir(), 'bfcache-'))
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-sandbox',
    '--disable-gpu',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
)
let stderr = ''
chrome.stderr.on('data', (chunk) => (stderr += chunk))

async function debuggerUrl() {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`)
      return (await res.json()).webSocketDebuggerUrl
    } catch {
      await sleep(200)
    }
  }
  throw new Error(`Chrome never opened a debugging port\n${stderr}`)
}

const ws = new WebSocket(await debuggerUrl())
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})

let nextId = 0
const pending = new Map()
const events = []
const logs = []

ws.onmessage = (message) => {
  const msg = JSON.parse(message.data)
  if (msg.id !== undefined) {
    const call = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) {
      call.reject(new Error(`${msg.error.message} (${msg.method})`))
    } else {
      call.resolve(msg.result)
    }
    return
  }
  events.push(msg)
  if (msg.method === 'Runtime.consoleAPICalled') {
    const args = msg.params.args.map(
      (arg) => arg.value ?? arg.description ?? arg.type,
    )
    logs.push(`${msg.params.type}: ${args.join(' ')}`)
  }
  if (msg.method === 'Log.entryAdded') {
    logs.push(`log: ${msg.params.entry.text}`)
  }
  // a dialog left open blocks the renderer, and with it every command below
  if (msg.method === 'Page.javascriptDialogOpening') {
    void send('Page.handleJavaScriptDialog', { accept: true }, msg.sessionId)
  }
}

/**
 * A page whose main thread is wedged answers nothing, so every command gives up rather than hanging the run
 */
function send(method, params = {}, sessionId) {
  const id = ++nextId
  ws.send(JSON.stringify({ id, method, params, sessionId }))
  return Promise.race([
    new Promise((resolve, reject) => pending.set(id, { resolve, reject })),
    sleep(15000).then(() => {
      throw new Error(`timed out: ${method}`)
    }),
  ])
}

const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', {
  targetId,
  flatten: true,
})
await send('Page.enable', {}, sessionId)
await send('Runtime.enable', {}, sessionId)
await send('Log.enable', {}, sessionId)
if (process.env.INIT_SCRIPT) {
  await send(
    'Page.addScriptToEvaluateOnNewDocument',
    { source: process.env.INIT_SCRIPT },
    sessionId,
  )
}

console.log(`→ loading ${url}`)
await send('Page.navigate', { url }, sessionId)
await sleep(SETTLE)

// the entry to come back to, which a client-side redirect may have moved on from
const history = await send('Page.getNavigationHistory', {}, sessionId)
const entry = history.entries[history.currentIndex]

console.log(`→ navigating away to ${away}`)
await send('Page.navigate', { url: away }, sessionId)
await sleep(3000)

console.log(`→ going back to ${entry.url}`)
const mark = events.length
await send('Page.navigateToHistoryEntry', { entryId: entry.id }, sessionId)
await sleep(5000)

const notUsed = events
  .slice(mark)
  .filter((event) => event.method === 'Page.backForwardCacheNotUsed')
  .flatMap((event) => event.params.notRestoredExplanations)

console.log()
if (notUsed.length === 0) {
  console.log('✅ restored from the back/forward cache')
} else {
  console.log('❌ not restored:')
  for (const reason of notUsed) {
    console.log(
      `   ${reason.reason} (${reason.type})${reason.context ? ` — ${reason.context}` : ''}`,
    )
  }
  // `IgnoreEventAndEvict` is Chrome evicting a frozen page that did something a cached page may not. The reason id behind it is only in this histogram, and maps to Chromium's `DisallowActivationReasonId`
  const { histograms } = await send('Browser.getHistograms', {
    query: 'BackForwardCache',
  })
  for (const histogram of histograms) {
    if (
      histogram.count &&
      /NotRestoredReason|DisallowActivationReason|BlocklistedFeature/.test(
        histogram.name,
      )
    ) {
      console.log(
        `   ${histogram.name}: ${histogram.buckets.map((b) => b.low).join(', ')}`,
      )
    }
  }
}

if (logs.length) {
  console.log('\nconsole:')
  console.log(
    logs
      .slice(-20)
      .map((line) => `   ${line}`)
      .join('\n'),
  )
}

ws.close()
chrome.kill()
process.exit(notUsed.length === 0 ? 0 : 1)
