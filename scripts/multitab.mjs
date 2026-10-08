/**
 * Drive two tabs through a leader change and report what the app does about it
 *
 * The tab holding the local database is the leader, and every other tab sends it their queries. Losing that tab costs the others their live query subscriptions, since the views and temporary tables behind them live in the leader's own database, and rejects whatever they had in flight with PGlite's `LeaderChangedError`. This runs the case that found those: two tabs on one page, the first sent through the back/forward cache, then closed
 *
 * Usage:
 *
 *     cd frontend && pnpm generate --envName dev
 *     node scripts/serve-static.mjs frontend/.output/public 34180 &
 *     node scripts/multitab.mjs http://localhost:34180/wallets/<id>/accounts
 *
 * What the counts mean:
 *
 * - `Channel is closed` and `Failed to unsubscribe` must stay at 0. Each means a subscription was torn down on a connection that could not carry it
 * - `Prepared statement gone` is expected a handful of times at a leader change and never again: dropping a subscription against the leader that replaced the one holding it is how its notification listener is taken off the tab, and PGlite deallocates by name without an `if exists`, so the drop itself fails. One per subscription, once. Growing with every write afterwards is the bug it prevents — a dead subscription answering writes by querying views that are not there
 * - `Leader changed` is a query that was in flight when the leader went away. Nothing retries one, so each is a promise the app abandoned — check whether any view stayed stuck before deciding it is only noise
 * - `Failed query` is the same thing with a Drizzle query behind it, which names the statement that was lost
 *
 * `INIT_SCRIPT` runs in every tab before anything else. `window.Worker=function(){throw new Error("x")}` keeps PGlite out of the way, which is how to tell an app-level problem from one in the local database
 *
 * Needs Node 22 for its global `WebSocket`
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2]
const away = process.argv[3] ?? 'https://example.com/'
if (!url) {
  console.error(
    'Usage: node scripts/multitab.mjs <url> [url to navigate away to]',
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

const PORT = Number(process.env.PORT ?? 9223)
const SETTLE = Number(process.env.SETTLE ?? 8000)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const profile = mkdtempSync(join(tmpdir(), 'multitab-'))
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
const tabs = new Map()
const seen = []

// what a leader change costs, and the crash that used to come with it
const WATCHED = [
  ['Channel is closed', /Channel is closed|InvalidStateError/],
  ['Failed to unsubscribe', /Failed to unsubscribe/],
  ['Prepared statement gone', /prepared statement .* does not exist/],
  ['Relation gone', /relation .* does not exist/],
  ['Failed query', /Failed query/],
  ['Leader changed', /Leader changed|indeterminate state/],
  ['Kept undecoded row', /until it can be opened/],
]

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
  const who = tabs.get(msg.sessionId) ?? '?'
  let text
  if (msg.method === 'Runtime.consoleAPICalled') {
    text = `${msg.params.type}: ${msg.params.args.map((arg) => arg.value ?? arg.description ?? arg.type).join(' ')}`
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const { exception, text: thrown } = msg.params.exceptionDetails
    text = `uncaught: ${exception?.description ?? thrown}`
  }
  if (msg.method === 'Log.entryAdded') {
    text = `log: ${msg.params.entry.text}`
  }
  if (!text) {
    return
  }
  for (const [name, pattern] of WATCHED) {
    if (pattern.test(text)) {
      seen.push({ tab: who, name, text })
    }
  }
  if (process.env.VERBOSE) {
    console.log(`   [${who}] ${text.replace(/\s+at .*/gs, '').slice(0, 200)}`)
  }
}

function send(method, params = {}, sessionId) {
  const id = ++nextId
  ws.send(JSON.stringify({ id, method, params, sessionId }))
  return Promise.race([
    new Promise((resolve, reject) => pending.set(id, { resolve, reject })),
    sleep(20000).then(() => {
      throw new Error(`timed out: ${method}`)
    }),
  ])
}

async function openTab(name) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', {
    targetId,
    flatten: true,
  })
  tabs.set(sessionId, name)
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
  await send('Page.navigate', { url }, sessionId)
  return { name, targetId, sessionId }
}

/**
 * Whether a tab still answers, which a wedged main thread does not
 */
async function alive(tab) {
  try {
    const res = await send(
      'Runtime.evaluate',
      {
        expression: 'document.readyState + " " + location.pathname',
        returnByValue: true,
      },
      tab.sessionId,
    )
    return res.result.value
  } catch (err) {
    return `unresponsive (${err.message})`
  }
}

console.log(`→ tab A loads ${url}, and becomes the leader`)
const a = await openTab('A')
await sleep(SETTLE)
console.log('→ tab B joins, as a follower')
const b = await openTab('B')
await sleep(SETTLE)

const history = await send('Page.getNavigationHistory', {}, a.sessionId)
const entry = history.entries[history.currentIndex]

console.log(
  `→ tab A goes to ${away} and back, which freezes it and ends its leadership`,
)
await send('Page.navigate', { url: away }, a.sessionId)
await sleep(4000)
const mark = events.length
await send('Page.navigateToHistoryEntry', { entryId: entry.id }, a.sessionId)
await sleep(6000)

const notUsed = events
  .slice(mark)
  .filter((event) => event.method === 'Page.backForwardCacheNotUsed')
  .flatMap((event) => event.params.notRestoredExplanations)
console.log(
  `   tab A bfcache: ${notUsed.length ? '❌ ' + notUsed.map((r) => r.reason).join(', ') : '✅ restored'}`,
)
console.log(`   tab A: ${await alive(a)}`)
console.log(`   tab B: ${await alive(b)}`)

console.log('→ closing tab B, which is the leader now')
await send('Target.closeTarget', { targetId: b.targetId })
await sleep(6000)
console.log(`   tab A: ${await alive(a)}`)

console.log('\nwhat the tabs reported:')
for (const [name] of WATCHED) {
  const hits = seen.filter((hit) => hit.name === name)
  const where = hits.length
    ? ` (${[...new Set(hits.map((hit) => hit.tab))].sort().join(', ')})`
    : ''
  console.log(
    `   ${hits.length === 0 ? '✅' : '•'} ${name}: ${hits.length}${where}`,
  )
}
const first =
  seen.find((hit) => hit.name === 'Failed query') ??
  seen.find((hit) => hit.name === 'Leader changed')
if (first) {
  console.log(`\nfirst one in full:\n${first.text.slice(0, 900)}`)
}

ws.close()
chrome.kill()
// a closed connection's teardown throwing is a regression, the rest is for reading
const REGRESSIONS = ['Channel is closed', 'Failed to unsubscribe']
process.exit(seen.some((hit) => REGRESSIONS.includes(hit.name)) ? 1 : 0)
