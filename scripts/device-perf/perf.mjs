// profiling harness for the Android app, over adb and the DevTools protocol. Every command but `serve`, `reset`, `time` and `eval` without --worker needs the app built with the instrumentation in instrumentation.patch
//
// node perf.mjs serve                     serve frontend/.output/public on :3000 with no HTTP cache, for the APK built with `scripts/android.sh --live`
// node perf.mjs reset                     clear the app's data, local database and session included, and start it again
// node perf.mjs setup <records>           sign up, give the account ten years of paid time, create a wallet with 3 accounts and <records> records plus an empty one, wait for the upload
// node perf.mjs time <username> <value>   set an account's paid time in the local backend, in days from now, negative for the past
// node perf.mjs cold [runs] [--offline]   force-stop and start the app, wait for the home list, report boot timings
// node perf.mjs nav <path>                navigate in the running app, wait for the page's list
// node perf.mjs back <path> [runs] [--hurry]  go from home to a wallet page and back, timing the wallet's list and home's live list. --hurry goes back as soon as the wallet's list shows
// node perf.mjs trace [path]              reload with a DevTools trace, save it and summarise it
// node perf.mjs queries [run.json]        group the SQL of a cold run, the last one by default, by statement
// node perf.mjs op <js>                   time an expression over window.__perf in the running app, then until the outbox is empty
// node perf.mjs eval <js> [--worker]      evaluate in the page or in the database worker
// node perf.mjs net boot|idle <s>|op <js>  record the backend traffic of a reload until sync settles, an idle window, or an expression
//
// every run's raw data goes to $PERF_RUNS, by default naito-perf-runs in the system's temporary folder
import { execFileSync, spawnSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { inflateRawSync } from 'node:zlib'
import { extname, join, normalize, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const APP = 'one.naito.wallet.oss'
const PORT = 9333
const here = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(here, '../..')
const runs = process.env.PERF_RUNS ?? join(tmpdir(), 'naito-perf-runs')
mkdirSync(runs, { recursive: true })
const ROOT = join(REPO, 'frontend/.output/public')
const PASSWORD = 'perf-harness-password'

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8' }).trim()
const adbQuiet = (...args) =>
  spawnSync('adb', args, { encoding: 'utf8' }).stdout.trim()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const median = (xs) => {
  const s = xs.filter((x) => x != null).sort((a, b) => a - b)
  return s.length ? s[Math.floor((s.length - 1) / 2)] : null
}
const save = (name, data) => {
  const file = join(
    runs,
    `${new Date().toISOString().replace(/[:.]/g, '-')}-${name}.json`,
  )
  writeFileSync(file, JSON.stringify(data, null, 1))
  return file
}

// --- DevTools protocol -------------------------------------------------------

class Cdp {
  static async connect(url) {
    const cdp = new Cdp()
    cdp.ws = new WebSocket(url)
    cdp.id = 0
    cdp.pending = new Map()
    cdp.listeners = []
    cdp.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && cdp.pending.has(msg.id)) {
        const { resolve, reject } = cdp.pending.get(msg.id)
        cdp.pending.delete(msg.id)
        msg.error
          ? reject(new Error(`${msg.error.message} ${msg.error.data ?? ''}`))
          : resolve(msg.result)
      } else if (msg.method) {
        for (const listener of cdp.listeners) listener(msg)
      }
    }
    await new Promise((resolve, reject) => {
      cdp.ws.onopen = resolve
      cdp.ws.onerror = reject
    })
    return cdp
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id
    this.ws.send(JSON.stringify({ id, method, params, sessionId }))
    return new Promise((resolve, reject) =>
      this.pending.set(id, { resolve, reject }),
    )
  }
  on(listener) {
    this.listeners.push(listener)
  }
  next(predicate) {
    return new Promise((resolve) => {
      const listener = (msg) => {
        if (predicate(msg)) {
          this.listeners.splice(this.listeners.indexOf(listener), 1)
          resolve(msg)
        }
      }
      this.on(listener)
    })
  }
  async eval(expression, sessionId, timeout = 120_000) {
    const result = await this.send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true, timeout },
      sessionId,
    )
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ??
          result.exceptionDetails.text,
      )
    }
    return result.result.value
  }
  close() {
    this.ws.close()
  }
}

function appPid() {
  return adbQuiet('shell', 'pidof', APP).split(/\s+/)[0] || undefined
}

// the WebView opens its DevTools socket once the page starts. nothing announces it, so we look for it
async function devtoolsSocket(pid) {
  const name = `webview_devtools_remote_${pid}`
  const deadline = Date.now() + 30_000
  while (!adbQuiet('shell', 'cat', '/proc/net/unix').includes(name)) {
    if (Date.now() > deadline)
      throw new Error(`No ${name} after 30 s. Is it a debug build?`)
    await sleep(100)
  }
  return name
}

/**
 * Connect to the app's page, auto-attached to its database worker
 *
 * @param instrumented False to wait only for the page to load, in an app built without the instrumentation
 */
async function attach(instrumented = true) {
  // reversed again each time, because adb over wifi forgets them when it reconnects
  adb('reverse', 'tcp:3000', 'tcp:3000')
  const pid = appPid()
  if (!pid) throw new Error('The app is not running')
  adb('forward', `tcp:${PORT}`, `localabstract:${await devtoolsSocket(pid)}`)
  let page
  while (!page) {
    const targets = await fetch(`http://localhost:${PORT}/json`).then((r) =>
      r.json(),
    )
    page = targets.find((t) => t.type === 'page')
    if (!page) await sleep(100)
  }
  const cdp = await Cdp.connect(page.webSocketDebuggerUrl)
  cdp.workers = new Map()
  cdp.console = []
  cdp.on((msg) => {
    if (
      msg.method === 'Target.attachedToTarget' &&
      msg.params.targetInfo.type === 'worker'
    ) {
      cdp.workers.set(msg.params.sessionId, msg.params.targetInfo)
      void cdp.send('Runtime.enable', {}, msg.params.sessionId)
      void cdp.send('Runtime.runIfWaitingForDebugger', {}, msg.params.sessionId)
    }
    if (msg.method === 'Target.detachedFromTarget')
      cdp.workers.delete(msg.params.sessionId)
    if (msg.method === 'Runtime.consoleAPICalled') {
      cdp.console.push({
        from: msg.sessionId ? 'worker' : 'page',
        type: msg.params.type,
        text: msg.params.args
          .map((a) => a.value ?? a.description ?? '')
          .join(' ')
          .slice(0, 500),
      })
    }
  })
  await cdp.send('Runtime.enable')
  await cdp.send('Page.enable')
  await cdp.send('Target.setAutoAttach', {
    autoAttach: true,
    waitForDebuggerOnStart: false,
    flatten: true,
  })
  await waitApp(cdp, instrumented)
  return cdp
}

// a WebView just started shows about:blank until the app's page loads, and a reload destroys the context too
async function waitApp(cdp, instrumented = true) {
  const ready = instrumented
    ? 'typeof __perf === "object"'
    : 'location.href !== "about:blank" && document.readyState === "complete"'
  const deadline = Date.now() + 30_000
  while (!(await cdp.eval(ready).catch(() => false))) {
    if (Date.now() > deadline)
      throw new Error(`The app never answered ${ready}`)
    await sleep(100)
  }
}

/**
 * Session of the worker holding the database: the one that exposes `__perf`
 */
async function dbWorker(cdp) {
  const holding = async () => {
    for (const sessionId of cdp.workers.keys()) {
      if (
        await cdp
          .eval('typeof self.__perf === "object"', sessionId)
          .catch(() => false)
      )
        return sessionId
    }
  }
  const deadline = Date.now() + 30_000
  let found
  while (!(found = await holding())) {
    if (Date.now() > deadline) throw new Error('No worker holds the database')
    await sleep(100)
  }
  return found
}

// resolves once a `listed` mark for `path` exists after `since`. the mark is pushed by the page, so this waits on a fact
const waitListed = (path, since = 0) => `new Promise((resolve) => {
  const match = (e) => e.name === 'listed' && e.detail?.path === ${JSON.stringify(path)} && e.startTime >= ${since}
  const found = performance.getEntriesByName('listed').find(match)
  if (found) return resolve(found.startTime)
  new PerformanceObserver((list, observer) => {
    const entry = list.getEntries().find(match)
    if (entry) { observer.disconnect(); resolve(entry.startTime) }
  }).observe({ type: 'mark', buffered: true })
})`

const ENTRIES = `({
  timeOrigin: performance.timeOrigin,
  entries: performance.getEntries().map((e) => ({
    type: e.entryType, name: e.name, start: e.startTime, duration: e.duration,
    detail: e.detail ?? undefined,
    transfer: e.transferSize, decoded: e.decodedBodySize,
  })),
  heap: performance.memory ? { used: performance.memory.usedJSHeapSize, total: performance.memory.totalJSHeapSize } : undefined,
})`

const WORKER_FACTS = `(() => {
  const { pg } = self.__perf
  const FS = pg.Module.FS
  let files = 0, bytes = 0
  // the database's own files, which IndexedDB stores. the rest of the memory file system is PGlite's install
  // Postgres may delete a file or a folder while we walk, such as a temporary table's
  const walk = (path) => {
    let names
    try { names = FS.readdir(path) } catch { return }
    for (const name of names) {
      if (name === '.' || name === '..') continue
      const full = path + '/' + name
      let stat
      try { stat = FS.stat(full) } catch { continue }
      if (FS.isDir(stat.mode)) walk(full)
      else { files++; bytes += stat.size }
    }
  }
  for (const name of FS.readdir('/pglite')) if (name !== '.' && name !== '..') walk('/pglite/' + name)
  return { files, bytes, wasmHeap: pg.Module.wasmMemory.buffer.byteLength }
})()`

function memory() {
  const pid = appPid()
  const out = adbQuiet('shell', 'dumpsys', 'meminfo', pid ?? APP)
  const total = out.match(/TOTAL PSS:\s+(\d+)/) ?? out.match(/TOTAL\s+(\d+)/)
  // the WebView renders in an isolated process of its own
  const renderers = adbQuiet('shell', 'ps', '-A', '-o', 'PID,NAME')
    .split('\n')
    .filter((l) => l.includes('sandboxed_process'))
    .map((l) => l.trim().split(/\s+/)[0])
  const renderer = renderers.map((p) => {
    const m = adbQuiet('shell', 'dumpsys', 'meminfo', p).match(
      /TOTAL PSS:\s+(\d+)/,
    )
    return m ? Number(m[1]) : 0
  })
  return { appPssKb: total ? Number(total[1]) : null, rendererPssKb: renderer }
}

// --- reports -----------------------------------------------------------------

/**
 * Boot timeline in ms from the page's navigation start, page and worker entries aligned
 */
function timeline(page, worker) {
  const shift = worker ? worker.timeOrigin - page.timeOrigin : 0
  const at = (list, name, s = 0) =>
    list?.entries.find((e) => e.name === name)?.start + s
  const measure = (list, name) =>
    list?.entries.filter((e) => e.type === 'measure' && e.name === name) ?? []
  const listed = page.entries.filter((e) => e.name === 'listed')
  const home = listed.find((e) => e.detail?.path === '/')?.start
  const wasm = measure(worker, 'wasm:instantiateStreaming').concat(
    measure(worker, 'wasm:instantiate'),
    measure(worker, 'wasm:compile'),
    measure(worker, 'wasm:compileStreaming'),
  )
  const sql = measure(worker, 'sql:execProtocol').concat(
    measure(worker, 'sql:execProtocolRaw'),
    measure(worker, 'sql:execProtocolStream'),
    measure(worker, 'sql:execProtocolRawStream'),
  )
  const beforeHome = sql.filter((e) => e.start + shift <= (home ?? Infinity))
  const resources = (worker?.entries ?? []).filter(
    (e) => e.type === 'resource' && /\.(wasm|data)$/.test(e.name),
  )
  return {
    'worker:script': at(worker, 'worker:script', shift),
    'worker:init': at(worker, 'worker:init', shift),
    'fetch wasm+data (ms, in parallel)': Math.max(
      0,
      ...resources.map((r) => r.duration),
    ),
    'wasm compile (ms, sum)': wasm.reduce((a, e) => a + e.duration, 0),
    'pglite:waitReady (ms)': measure(worker, 'pglite:waitReady')[0]?.duration,
    'pglite:upgrade (ms)': measure(worker, 'pglite:upgrade')[0]?.duration,
    'pglite:migrate (ms)': measure(worker, 'pglite:migrate')[0]?.duration,
    'worker:ready': at(worker, 'worker:ready', shift),
    'db:connected': at(page, 'db:connected'),
    'home rows': at(page, 'home:rows'),
    'home listed': home,
    'queries before home': beforeHome.length,
    'sql ms before home': beforeHome.reduce((a, e) => a + e.duration, 0),
    'last live first answer': Math.max(
      0,
      ...page.entries
        .filter(
          (e) =>
            e.name === 'live:first' &&
            e.start + e.duration <= (home ?? Infinity),
        )
        .map((e) => e.start + e.duration),
    ),
    'live queries answered before home': page.entries.filter(
      (e) =>
        e.name === 'live:first' && e.start + e.duration <= (home ?? Infinity),
    ).length,
  }
}

function slowest(worker, shift, limit = 12) {
  return (worker?.entries ?? [])
    .filter((e) => e.type === 'measure' && e.name.startsWith('sql:'))
    .sort((a, b) => b.duration - a.duration)
    .slice(0, limit)
    .map(
      (e) =>
        `${e.duration.toFixed(0).padStart(6)} ms @${(e.start + shift).toFixed(0).padStart(6)}  ${e.detail?.sql?.replace(/\s+/g, ' ').slice(0, 140)}`,
    )
}

function printTable(rows) {
  const keys = Object.keys(rows[0])
  const width = Math.max(...keys.map((k) => k.length))
  for (const key of keys) {
    const values = rows.map((r) => r[key])
    const cells = values.map((v) =>
      (v == null || Number.isNaN(v) ? '-' : Math.round(v))
        .toString()
        .padStart(7),
    )
    console.log(
      `${key.padEnd(width)} ${cells.join(' ')}   median ${Math.round(median(values) ?? NaN)}`,
    )
  }
}

// --- commands ----------------------------------------------------------------

async function cold(count = 3, offline = false) {
  if (offline) adbQuiet('reverse', '--remove', 'tcp:4000')
  else adb('reverse', 'tcp:4000', 'tcp:4000')
  const results = []
  for (let i = 0; i < count; i++) {
    adb('reverse', 'tcp:3000', 'tcp:3000')
    await settle()
    const launch = await restart()
    const cdp = await attach()
    const listedAt = await Promise.race([
      cdp.eval(waitListed('/')),
      sleep(60_000).then(() => null),
    ])
    const page = await cdp.eval(ENTRIES)
    const workerSession = await dbWorker(cdp)
    const worker = await cdp.eval(ENTRIES, workerSession)
    const facts = await cdp.eval(WORKER_FACTS, workerSession)
    const shift = worker.timeOrigin - page.timeOrigin
    const row = {
      ...timeline(page, worker),
      'wasm heap MB': facts.wasmHeap / 2 ** 20,
      'pgdata files': facts.files,
      'pgdata MB': facts.bytes / 2 ** 20,
    }
    const mem = memory()
    row['app PSS MB'] = mem.appPssKb / 1024
    row['max renderer PSS MB'] = Math.max(0, ...mem.rendererPssKb) / 1024
    row['page JS heap MB'] = page.heap ? page.heap.used / 2 ** 20 : null
    results.push(row)
    const file = save(`cold${offline ? '-offline' : ''}`, {
      launch,
      listedAt,
      page,
      worker,
      facts,
      mem,
      console: cdp.console,
    })
    console.log(
      `run ${i + 1}: home listed at ${listedAt?.toFixed(0) ?? 'never (60 s)'} ms  →  ${file}`,
    )
    if (i === 0) console.log(slowest(worker, shift).join('\n'))
    cdp.close()
  }
  printTable(results)
}

/**
 * Let a running app finish syncing and write the database to disk, so a force-stop loses nothing the next start would redo
 */
async function settle() {
  if (!appPid()) return
  const cdp = await attach().catch(() => undefined)
  if (!cdp) return
  const flushed = await cdp.eval(
    '__perf.sync().idle().then(() => __perf.drain?.() ?? true)',
    undefined,
    300_000,
  )
  if (!flushed)
    console.log('warning: the database did not flush before the stop')
  cdp.close()
}

async function nav(path) {
  const cdp = await attach()
  const since = await cdp.eval('performance.now()')
  await cdp.eval(`__perf.router.push(${JSON.stringify(path)}).then(() => 0)`)
  const listedAt = await cdp.eval(waitListed(path, since))
  console.log(`${path} listed after ${(listedAt - since).toFixed(0)} ms`)
  const page = await cdp.eval(ENTRIES)
  const workerSession = await dbWorker(cdp)
  const worker = await cdp.eval(ENTRIES, workerSession)
  const shift = worker.timeOrigin - page.timeOrigin
  const during = worker.entries.filter(
    (e) =>
      e.name.startsWith('sql:') &&
      e.start + shift >= since &&
      e.start + shift <= listedAt,
  )
  console.log(
    `${during.length} queries, ${during.reduce((a, e) => a + e.duration, 0).toFixed(0)} ms of SQL`,
  )
  console.log(
    during
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 12)
      .map(
        (e) =>
          `${e.duration.toFixed(0).padStart(6)} ms  ${e.detail?.sql?.replace(/\s+/g, ' ').slice(0, 140)}`,
      )
      .join('\n'),
  )
  save('nav', { path, since, listedAt, page, worker, console: cdp.console })
  cdp.close()
}

// resolves once a mark named `name` exists after `since`
const waitMark = (name, since) => `new Promise((resolve) => {
  const match = (e) => e.name === ${JSON.stringify(name)} && e.startTime >= ${since}
  const found = performance.getEntriesByName(${JSON.stringify(name)}).find(match)
  if (found) return resolve(found.startTime)
  new PerformanceObserver((list, observer) => {
    const entry = list.getEntries().find(match)
    if (entry) { observer.disconnect(); resolve(entry.startTime) }
  }).observe({ type: 'mark', buffered: true })
})`

// evaluated in the database worker: resolves once it ran no SQL for `ms`
const waitQuiet = (ms) => `new Promise((resolve) => {
  const done = () => { observer.disconnect(); resolve(performance.now()) }
  let timer = setTimeout(done, ${ms})
  const observer = new PerformanceObserver((list) => {
    if (list.getEntries().some((e) => e.name.startsWith('sql:'))) {
      clearTimeout(timer)
      timer = setTimeout(done, ${ms})
    }
  })
  observer.observe({ type: 'measure' })
})`

/**
 * Go from the home page to a wallet page and back, `runs` times, and time both ways
 *
 * Each way starts once the worker ran no SQL for a second, or with `hurry` the way home starts as soon as the wallet's list shows. The way home ends when its live list answers, at the `home:live` mark
 */
async function back(walletPath, runs, hurry) {
  const cdp = await attach()
  const workerSession = await dbWorker(cdp)
  const quiet = () => cdp.eval(waitQuiet(1000), workerSession)
  await quiet()
  const results = []
  for (let i = 0; i < runs; i++) {
    const toWallet = await cdp.eval('performance.now()')
    await cdp.eval(
      `__perf.router.push(${JSON.stringify(walletPath)}).then(() => 0)`,
    )
    const listedAt = await cdp.eval(waitListed(walletPath, toWallet))
    if (!hurry) await quiet()
    const toHome = await cdp.eval('performance.now()')
    await cdp.eval(`__perf.router.push('/').then(() => 0)`)
    const liveAt = await cdp.eval(waitMark('home:live', toHome))
    await quiet()
    const end = await cdp.eval('performance.now()')
    const page = await cdp.eval(ENTRIES)
    const worker = await cdp.eval(ENTRIES, workerSession)
    const shift = worker.timeOrigin - page.timeOrigin
    const within = (prefix, from, to) =>
      worker.entries.filter(
        (e) =>
          e.name.startsWith(prefix) &&
          e.start + shift >= from &&
          e.start + shift <= to,
      )
    const ms = (entries) => entries.reduce((a, e) => a + e.duration, 0)
    const sqlToWallet = within('sql:', toWallet, listedAt)
    const sqlToHome = within('sql:', toHome, liveAt)
    const sqlAfter = within('sql:', liveAt, end)
    results.push({
      'wallet listed ms': listedAt - toWallet,
      'wallet SQL count': sqlToWallet.length,
      'wallet SQL ms': ms(sqlToWallet),
      'home live ms': liveAt - toHome,
      'home SQL count': sqlToHome.length,
      'home SQL ms': ms(sqlToHome),
      'home flushes': within('flush', toHome, liveAt).length,
      'SQL after home live': sqlAfter.length,
      'SQL ms after home live': ms(sqlAfter),
    })
    const file = save('back', {
      walletPath,
      toWallet,
      listedAt,
      toHome,
      liveAt,
      end,
      page,
      worker,
    })
    console.log(
      `run ${i + 1}: wallet listed after ${(listedAt - toWallet).toFixed(0)} ms, home live after ${(liveAt - toHome).toFixed(0)} ms  →  ${file}`,
    )
  }
  printTable(results)
  cdp.close()
}

// resolves once the engine is idle and the outbox is empty. the outbox is read in SQL, because `status.pending` follows it through a live query that lags the write
const SETTLE_SYNC = `(async () => {
  const s = __perf.sync()
  const outbox = async () => (await __perf.pg().query('select count(*)::int n from sync_outbox')).rows[0].n
  while (s.status.starting || s.status.working || (await outbox()) > 0) {
    // an account without paid time never uploads, so the outbox would never empty
    if (s.status.accountInactive) throw new Error('The account is inactive. Give it time with: node perf.mjs time <username> 3650')
    await new Promise((r) => setTimeout(r, 200))
  }
})()`

async function op(expression) {
  const cdp = await attach()
  const result = await cdp.eval(
    `(async () => {
    const start = performance.now()
    const value = await (${expression})
    const done = performance.now()
    await ${SETTLE_SYNC}
    return { value: JSON.stringify(value)?.slice(0, 500), ms: done - start, idleMs: performance.now() - start }
  })()`,
    undefined,
    1_800_000,
  )
  console.log(
    `done in ${result.ms.toFixed(0)} ms, sync settled after ${result.idleMs.toFixed(0)} ms`,
    result.value ?? '',
  )
  save('op', { expression, result, console: cdp.console })
  cdp.close()
  return result
}

async function setup(records) {
  adb('reverse', 'tcp:4000', 'tcp:4000')
  const username = `perf${Date.now().toString(36)}`
  console.log(`signing up ${username}`)
  const cdp0 = await attach()
  await cdp0.eval(
    `__perf.signup(${JSON.stringify(username)}, ${JSON.stringify(PASSWORD)}, true)`,
  )
  cdp0.close()
  // a server taking payments gives a new account no time, and an inactive account never syncs
  time(username, 3650)
  // the engine only reads the paid time when it starts, and every plugin then starts as it would for a returning user
  await restart()
  const cdp = await attach()
  const walletId = await cdp.eval(`(async () => {
    const id = await __perf.createWallet({ name: 'Perf ${records}', currency: 'CHF', decimals: 2 })
    for (const name of ['Checking', 'Savings', 'Cash']) {
      await __perf.createAccount(id, { name, color: '#3b82f6', currency: 'CHF', rate: 1, decimals: 2 }, null)
    }
    // the app opens a user's only wallet at boot. a second one keeps the boot on the home list
    await __perf.createWallet({ name: 'Perf empty', currency: 'CHF', decimals: 2 })
    return id
  })()`)
  cdp.close()
  console.log(`wallet ${walletId}`)
  await op(`__perf.seed(${JSON.stringify(walletId)}, ${records})`)
  console.log(`username ${username}, password ${PASSWORD}, wallet ${walletId}`)
}

async function trace(path = '/') {
  const cdp = await attach()
  const chunks = []
  cdp.on(
    (msg) =>
      msg.method === 'Tracing.dataCollected' &&
      chunks.push(...msg.params.value),
  )
  await cdp.send('Tracing.start', {
    traceConfig: {
      recordMode: 'recordContinuously',
      includedCategories: [
        'devtools.timeline',
        'v8',
        'v8.execute',
        'v8.wasm',
        'blink',
        'loading',
        'toplevel',
        'disabled-by-default-devtools.timeline',
        'disabled-by-default-v8.cpu_profiler',
        'disabled-by-default-v8.gc',
        'IndexedDB',
      ],
    },
  })
  await cdp.send('Page.reload', { ignoreCache: true })
  await cdp.next((m) => m.method === 'Page.domContentEventFired')
  const listedAt = await cdp.eval(waitListed(path))
  const complete = cdp.next((m) => m.method === 'Tracing.tracingComplete')
  await cdp.send('Tracing.end')
  await complete
  const file = save('trace', { traceEvents: chunks })
  console.log(
    `${path} listed at ${listedAt.toFixed(0)} ms, trace with ${chunks.length} events → ${file} (opens in DevTools' Performance panel or ui.perfetto.dev)`,
  )
  summariseTrace(chunks)
  busyTimeline(chunks)
  cdp.close()
}

// how busy the page's main thread and the database worker are, per 250 ms from the page request, to tell work from waiting
function busyTimeline(events, step = 250) {
  const threads = new Map()
  for (const e of events)
    if (e.ph === 'M' && e.name === 'thread_name')
      threads.set(`${e.pid}:${e.tid}`, e.args.name)
  const t0 = Math.min(
    ...events.filter((e) => e.name === 'ResourceSendRequest').map((e) => e.ts),
  )
  const busy = { CrRendererMain: [], 'DedicatedWorker thread': [] }
  for (const e of events) {
    const thread = busy[threads.get(`${e.pid}:${e.tid}`)]
    if (
      !thread ||
      e.ph !== 'X' ||
      e.name !== 'ThreadControllerImpl::RunTask' ||
      !e.dur
    )
      continue
    let at = (e.ts - t0) / 1000
    let left = e.dur / 1000
    while (left > 0) {
      const bucket = Math.floor(at / step)
      const take = Math.min(left, (bucket + 1) * step - at)
      thread[bucket] = (thread[bucket] ?? 0) + take
      at += take
      left -= take
    }
  }
  console.log(`\nBusy ms per ${step} ms, from the page request`)
  const length = Math.max(
    busy.CrRendererMain.length,
    busy['DedicatedWorker thread'].length,
  )
  for (let i = 0; i < length; i++) {
    console.log(
      `  ${String(i * step).padStart(6)}  main ${String(Math.round(busy.CrRendererMain[i] ?? 0)).padStart(4)}  worker ${String(Math.round(busy['DedicatedWorker thread'][i] ?? 0)).padStart(4)}`,
    )
  }
}

// time per thread and event name, and the self time of the sampled functions per thread
function summariseTrace(events) {
  const threads = new Map()
  for (const e of events)
    if (e.ph === 'M' && e.name === 'thread_name')
      threads.set(`${e.pid}:${e.tid}`, e.args.name)
  const byThread = new Map()
  for (const e of events) {
    if (e.ph !== 'X' || !e.dur) continue
    const thread = threads.get(`${e.pid}:${e.tid}`) ?? `${e.pid}:${e.tid}`
    const names = byThread.get(thread) ?? new Map()
    names.set(e.name, (names.get(e.name) ?? 0) + e.dur / 1000)
    byThread.set(thread, names)
  }
  for (const [thread, names] of byThread) {
    const top = [...names].sort((a, b) => b[1] - a[1]).slice(0, 10)
    if (top[0][1] < 50) continue
    console.log(`\n${thread}`)
    for (const [name, ms] of top)
      console.log(`  ${ms.toFixed(0).padStart(7)} ms  ${name}`)
  }
  // CPU samples: ProfileChunk events carry nodes and samples per profile id
  const profiles = new Map()
  for (const e of events) {
    if (e.name !== 'ProfileChunk') continue
    const key = `${e.pid}:${e.id}`
    const p = profiles.get(key) ?? {
      thread: threads.get(`${e.pid}:${e.tid}`) ?? e.tid,
      nodes: new Map(),
      samples: [],
      deltas: [],
    }
    const data = e.args.data
    for (const node of data.cpuProfile?.nodes ?? [])
      p.nodes.set(node.id, node.callFrame)
    p.samples.push(...(data.cpuProfile?.samples ?? []))
    p.deltas.push(...(data.timeDeltas ?? []))
    profiles.set(key, p)
  }
  for (const p of profiles.values()) {
    const self = new Map()
    p.samples.forEach((id, i) => {
      const f = p.nodes.get(id)
      const name = f
        ? `${f.functionName || '(anonymous)'} ${f.url?.split('/').pop() ?? ''}`
        : '?'
      self.set(name, (self.get(name) ?? 0) + (p.deltas[i] ?? 0) / 1000)
    })
    const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 15)
    console.log(`\nCPU self time, ${p.thread}`)
    for (const [name, ms] of top)
      console.log(`  ${ms.toFixed(0).padStart(7)} ms  ${name}`)
  }
}

// --- network ------------------------------------------------------------------

/**
 * Record every HTTP request and WebSocket frame of the page while `during` runs
 */
async function recordNetwork(cdp, during) {
  const requests = new Map()
  const sockets = new Map()
  const frames = []
  const t0 = Date.now()
  cdp.on((msg) => {
    const p = msg.params
    switch (msg.method) {
      case 'Network.requestWillBeSent':
        requests.set(p.requestId, {
          url: p.request.url,
          method: p.request.method,
          sent: p.request.postData?.length ?? 0,
          at: Date.now() - t0,
        })
        break
      case 'Network.responseReceived': {
        const r = requests.get(p.requestId)
        if (r) r.status = p.response.status
        break
      }
      case 'Network.loadingFinished': {
        const r = requests.get(p.requestId)
        if (r) r.received = p.encodedDataLength
        break
      }
      case 'Network.webSocketCreated':
        sockets.set(p.requestId, { url: p.url, at: Date.now() - t0 })
        break
      case 'Network.webSocketHandshakeResponseReceived': {
        const s = sockets.get(p.requestId)
        if (s)
          s.extensions =
            p.response.headers['Sec-WebSocket-Extensions'] ??
            p.response.headers['sec-websocket-extensions'] ??
            'none'
        break
      }
      case 'Network.webSocketClosed': {
        const s = sockets.get(p.requestId)
        if (s) s.closedAt = Date.now() - t0
        break
      }
      case 'Network.webSocketFrameSent':
      case 'Network.webSocketFrameReceived':
        frames.push({
          socket: p.requestId,
          dir: msg.method.endsWith('Sent') ? 'up' : 'down',
          at: Date.now() - t0,
          opcode: p.response.opcode,
          payload: p.response.payloadData,
        })
        break
    }
  })
  await cdp.send('Network.enable', {
    maxTotalBufferSize: 200_000_000,
    maxResourceBufferSize: 50_000_000,
  })
  await during()
  await cdp.send('Network.disable')
  return {
    requests: [...requests.values()],
    sockets: Object.fromEntries(sockets),
    frames,
    ms: Date.now() - t0,
  }
}

/**
 * Parse a sync message, inflating it when it travelled deflated. Its size stays the size on the wire
 */
function readMessage(payload) {
  const m = JSON.parse(payload)
  return m.deflated
    ? {
        ...JSON.parse(
          inflateRawSync(Buffer.from(m.deflated, 'base64')).toString(),
        ),
        deflated: true,
      }
    : m
}

const short = (id) => (id ?? '').slice(0, 8)

function summariseNetwork({ requests, sockets, frames, ms }) {
  const kb = (n) => (n / 1024).toFixed(1).padStart(8) + ' KB'
  const http = new Map()
  for (const r of requests) {
    if (r.url.includes(':3000/')) continue
    const path = new URL(r.url).pathname.replace(
      /[0-9a-f]{8}-[0-9a-f-]{27}/g,
      ':id',
    )
    const key = `${r.method} ${path}`
    const g = http.get(key) ?? { n: 0, up: 0, down: 0, statuses: new Set() }
    g.n++
    g.up += r.sent
    g.down += r.received ?? 0
    g.statuses.add(r.status)
    http.set(key, g)
  }
  console.log(`\nwindow ${(ms / 1000).toFixed(1)} s\n\nHTTP (to the backend)`)
  for (const [key, g] of [...http].sort((a, b) => b[1].down - a[1].down))
    console.log(
      `  ${String(g.n).padStart(4)}x ${kb(g.up)} up ${kb(g.down)} down  ${key}  [${[...g.statuses].join(',')}]`,
    )

  console.log('\nWebSockets')
  const perSocket = new Map()
  for (const f of frames) {
    const g = perSocket.get(f.socket) ?? { up: 0, down: 0, nUp: 0, nDown: 0 }
    if (f.dir === 'up') {
      g.up += f.payload.length
      g.nUp++
    } else {
      g.down += f.payload.length
      g.nDown++
    }
    perSocket.set(f.socket, g)
  }
  for (const [id, s] of Object.entries(sockets)) {
    const u = new URL(s.url)
    const q = Object.fromEntries(u.searchParams)
    const g = perSocket.get(id) ?? { up: 0, down: 0, nUp: 0, nDown: 0 }
    console.log(
      `  ${u.pathname} ${q.domainType ?? ''} ${short(q.domainId)} opened @${s.at}ms, extensions ${s.extensions}${s.closedAt ? ` closed @${s.closedAt}ms` : ''}  url ${s.url.length} B, cursors ${q.cursors?.length ?? 0} B${q.withDeleted ? ` withDeleted ${q.withDeleted}` : ''}  frames ${g.nUp} up ${kb(g.up)}, ${g.nDown} down ${kb(g.down)}`,
    )
  }

  // messages by kind and table, and rows seen more than once
  const kinds = new Map()
  const seen = new Map()
  const add = (key, bytes, rows) => {
    const g = kinds.get(key) ?? { n: 0, bytes: 0, rows: 0 }
    g.n++
    g.bytes += bytes
    g.rows += rows
    kinds.set(key, g)
  }
  for (const f of frames) {
    let m
    try {
      m = readMessage(f.payload)
    } catch {
      add(`${f.dir} <not JSON, opcode ${f.opcode}>`, f.payload.length, 0)
      continue
    }
    const socket = sockets[f.socket]
      ? new URL(sockets[f.socket].url).searchParams.get('domainType')
      : '?'
    if (f.dir === 'up') {
      const segments = m.segments ?? []
      if (segments.length === 0)
        add(`up ${socket} empty${m.batch ? ' batch' : ''}`, f.payload.length, 0)
      for (const seg of segments) {
        add(
          `up ${socket} ${seg.table}`,
          JSON.stringify(seg).length,
          seg.rows.length,
        )
        for (const row of seg.rows) {
          const k = `up ${seg.table} ${row.id}`
          seen.set(k, (seen.get(k) ?? 0) + 1)
        }
      }
    } else {
      const flags = [
        m.deflated && 'deflated',
        m.initial && 'initial',
        m.ack && 'ack',
        m.refused?.length && `refused`,
        m.error && `error:${m.error.code}`,
      ]
        .filter(Boolean)
        .join('+')
      add(
        `down ${socket} ${m.table ?? '-'} ${flags}`,
        f.payload.length,
        m.rows?.length ?? 0,
      )
      for (const row of m.rows ?? []) {
        const k = `down ${m.table} ${row.id}`
        seen.set(k, (seen.get(k) ?? 0) + 1)
      }
    }
  }
  console.log('\nMessages by kind (count, bytes, rows, bytes per row)')
  for (const [key, g] of [...kinds].sort((a, b) => b[1].bytes - a[1].bytes))
    console.log(
      `  ${String(g.n).padStart(5)}x ${kb(g.bytes)} ${String(g.rows).padStart(6)} rows ${g.rows ? (g.bytes / g.rows).toFixed(0).padStart(6) + ' B/row' : ''.padStart(12)}  ${key}`,
    )
  const dupes = [...seen].filter(([, n]) => n > 1)
  const dupeTables = new Map()
  for (const [k, n] of dupes) {
    const t = k.split(' ').slice(0, 2).join(' ')
    dupeTables.set(t, (dupeTables.get(t) ?? 0) + n - 1)
  }
  console.log(
    `\nRows carried more than once: ${dupes.length} rows, ${[...dupeTables].map(([t, n]) => `${t} +${n}`).join(', ') || 'none'}`,
  )
  // one sample row per table, to see the wire form
  const samples = new Map()
  for (const f of frames) {
    try {
      const m = readMessage(f.payload)
      for (const seg of m.segments ?? [{ table: m.table, rows: m.rows ?? [] }])
        if (seg.rows?.[0] && !samples.has(`${f.dir} ${seg.table}`))
          samples.set(`${f.dir} ${seg.table}`, seg.rows[0])
    } catch {}
  }
  console.log('\nSample rows')
  for (const [k, row] of samples)
    console.log(
      `  ${k}: ${JSON.stringify(row).slice(0, 400)} (${JSON.stringify(row).length} B)`,
    )
}

async function net(mode, arg) {
  const cdp = await attach()
  const settleSync = SETTLE_SYNC
  const data = await recordNetwork(cdp, async () => {
    if (mode === 'boot') {
      await cdp.send('Page.reload', {})
      await sleep(500)
      await waitApp(cdp)
      await cdp.eval(waitListed('/'))
      await cdp.eval(settleSync, undefined, 600_000)
      await sleep(Number(arg ?? 5) * 1000)
    } else if (mode === 'idle') {
      await sleep(Number(arg ?? 60) * 1000)
    } else if (mode === 'op') {
      const ms = await cdp.eval(
        `(async () => { const start = performance.now(); await (${arg}); return performance.now() - start })()`,
        undefined,
        1_800_000,
      )
      console.log(`expression done in ${ms.toFixed(0)} ms`)
      const settled = Date.now()
      await cdp.eval(settleSync, undefined, 1_800_000)
      console.log(`sync settled ${Date.now() - settled} ms later`)
      await sleep(3000)
    }
  })
  const file = save(`net-${mode}`, data)
  summariseNetwork(data)
  console.log(`\n→ ${file}`)
  cdp.close()
}

/**
 * Start the app and wait until its activity is shown. Returns what `am start -W` printed
 */
function start() {
  return adb(
    'shell',
    'am',
    'start',
    '-W',
    '-n',
    `${APP}/one.naito.wallet.MainActivity`,
  )
}

/**
 * Stop the app and start it again. Returns what `am start -W` printed
 */
async function restart() {
  adb('shell', 'am', 'force-stop', APP)
  // let the system settle the killed process, so its teardown doesn't compete with the start
  await sleep(1500)
  return start()
}

function reset() {
  adb('shell', 'pm', 'clear', APP)
  adb('reverse', 'tcp:3000', 'tcp:3000')
  adb('reverse', 'tcp:4000', 'tcp:4000')
  start()
  console.log('cleared and started. sign up again with setup')
}

/**
 * Set an account's paid time in the local backend's database
 *
 * @param days Days from now, negative for the past
 */
function time(username, days) {
  const uri = execFileSync('encore', ['db', 'conn-uri', 'one.naito.wallet'], {
    cwd: join(REPO, 'backend'),
    encoding: 'utf8',
  }).trim()
  const out = execFileSync(
    'psql',
    [
      uri,
      '-tAc',
      `update users set paid_until = now() + interval '${Number(days)} days' where username = '${username.replace(/'/g, "''")}' returning paid_until`,
    ],
    { encoding: 'utf8' },
  ).trim()
  if (!out) throw new Error(`No account ${username}`)
  console.log(
    `${username}: paid_until = ${out}. restart the app, or wait for its next session check, for the engine to see it`,
  )
}

// group the SQL of a cold run by statement, the protocol messages of extended queries as <B>, <E>, <D> and <S>
function queries(file) {
  file ??= join(
    runs,
    readdirSync(runs)
      .filter(
        (f) => f.endsWith('-cold.json') || f.endsWith('-cold-offline.json'),
      )
      .sort()
      .at(-1),
  )
  const { worker, page } = JSON.parse(readFileSync(file, 'utf8'))
  const shift = worker.timeOrigin - page.timeOrigin
  const home =
    page.entries.find((e) => e.name === 'listed' && e.detail?.path === '/')
      ?.start ?? Infinity
  const groups = new Map()
  for (const e of worker.entries) {
    if (
      e.type !== 'measure' ||
      !e.name.startsWith('sql:') ||
      e.start + shift > home
    )
      continue
    const key = (e.detail?.sql ?? '')
      .replace(/live_query_[0-9a-f]+/g, 'live_query_X')
      .replace(/_\d+_\d+\b/g, '_X')
      .replace(/__\d+__\d+/g, '__X')
      .replace(/'[^']*'/g, "'?'")
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 130)
    const g = groups.get(key) ?? { n: 0, ms: 0 }
    g.n++
    g.ms += e.duration
    groups.set(key, g)
  }
  console.log(
    `${file}\nSQL before the home list, by statement (count, total ms)`,
  )
  for (const [key, g] of [...groups].sort((a, b) => b[1].ms - a[1].ms))
    console.log(
      `  ${String(g.n).padStart(4)}x ${g.ms.toFixed(0).padStart(6)} ms  ${key}`,
    )
}

function serve() {
  const TYPES = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.wasm': 'application/wasm',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.woff2': 'font/woff2',
  }
  createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    let path = join(ROOT, normalize(decodeURIComponent(pathname)))
    if (pathname.endsWith('/')) path = join(path, 'index.html')
    let body
    try {
      body = readFileSync(path)
    } catch {
      path = join(ROOT, 'index.html')
      body = readFileSync(path)
    }
    // no HTTP cache, like the app's own files, which Capacitor serves without one
    res.writeHead(200, {
      'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    })
    res.end(body)
  }).listen(3000, () => console.log(`serving ${ROOT} on :3000`))
}

const [command, ...args] = process.argv.slice(2)
const flags = new Set(args.filter((a) => a.startsWith('--')))
const positional = args.filter((a) => !a.startsWith('--'))
switch (command) {
  case 'serve':
    serve()
    break
  case 'reset':
    reset()
    break
  case 'setup':
    await setup(Number(positional[0] ?? 10000))
    break
  case 'time':
    time(positional[0], positional[1])
    break
  case 'queries':
    queries(positional[0])
    break
  case 'cold':
    await cold(Number(positional[0] ?? 3), flags.has('--offline'))
    break
  case 'nav':
    await nav(positional[0])
    break
  case 'back':
    await back(positional[0], Number(positional[1] ?? 6), flags.has('--hurry'))
    break
  case 'trace':
    await trace(positional[0])
    break
  case 'op':
    await op(positional[0])
    break
  case 'net':
    await net(positional[0], positional[1])
    break
  case 'eval': {
    // the worker is found through the instrumentation's `self.__perf`
    const cdp = await attach(flags.has('--worker'))
    const session = flags.has('--worker') ? await dbWorker(cdp) : undefined
    console.log(JSON.stringify(await cdp.eval(positional[0], session), null, 1))
    cdp.close()
    break
  }
  default:
    console.log(
      readFileSync(fileURLToPath(import.meta.url), 'utf8')
        .split('\n')
        .slice(0, 18)
        .join('\n'),
    )
}
