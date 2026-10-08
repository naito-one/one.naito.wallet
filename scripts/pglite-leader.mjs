/**
 * Check what `PGliteWorker.onLeaderChange` actually announces, against the installed PGlite and nothing else
 *
 * `leaderEpoch` in `frontend/app/db/database.ts` counts leader changes, and gets two things from this script that are not in PGlite's documentation: the election every tab runs at startup announces a leader as well, with `ready` still false, and each change is announced twice a few milliseconds apart. The guard below is the one in `database.ts`, so running this says whether it still holds after a PGlite upgrade
 *
 * Expected, with the guard in place:
 *
 *     tab A alone, after its own startup   epoch 0
 *     tab B joins as a follower            epoch 0 and 0
 *     tab A, the leader, is closed         epoch 1   <- not 2, and not 0
 *
 * Usage:
 *
 *     node scripts/pglite-leader.mjs
 *
 * It serves a page of its own, so it needs no build. Needs Node 22 for its global `WebSocket`
 */
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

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

const dist = fileURLToPath(
  new URL(
    '../frontend/node_modules/@electric-sql/pglite/dist/',
    import.meta.url,
  ),
)
if (!existsSync(dist)) {
  console.error(`No PGlite at ${dist}. Run pnpm install in frontend/ first`)
  process.exit(2)
}

const PORT = Number(process.env.PORT ?? 9224)
const SERVE = Number(process.env.SERVE_PORT ?? 34191)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const pages = mkdtempSync(join(tmpdir(), 'pglite-leader-'))

// the guard is a copy of `watchLeader` in app/db/database.ts, with the epoch exposed so the runner can read it
writeFileSync(
  join(pages, 'index.html'),
  `<!doctype html><title>leader probe</title><body><script type="module">
import { PGliteWorker } from '/pglite/worker/index.js'
const tag = new URLSearchParams(location.search).get('tag') ?? '?'
const pg = await PGliteWorker.create(new Worker('/w.js', { type: 'module' }), { id: 'probe' })
let epoch = 0
let settling = false
pg.onLeaderChange(() => {
  console.log(\`\${tag}: announced  ready=\${pg.ready} isLeader=\${pg.isLeader}\`)
  if (!pg.ready || settling) return
  settling = true
  setTimeout(() => {
    void pg.waitReady.then(() => {
      settling = false
      epoch += 1
      console.log(\`\${tag}: counted once there was a leader again, epoch is now \${epoch}\`)
    })
  }, 100)
})
window.__epoch = () => epoch
await pg.waitReady
await pg.exec('create table if not exists t (id int primary key)')
console.log(\`\${tag}: ready\`)
</script></body>`,
)
writeFileSync(
  join(pages, 'w.js'),
  `import { PGlite } from '/pglite/index.js'
import { worker } from '/pglite/worker/index.js'
worker({ init: async () => new PGlite('idb://probe', { relaxedDurability: true }) })`,
)

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.gz': 'application/gzip',
  '.json': 'application/json',
  '.map': 'application/json',
}
const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  const file = pathname.startsWith('/pglite/')
    ? join(dist, pathname.slice('/pglite/'.length))
    : join(pages, pathname === '/' ? 'index.html' : pathname)
  try {
    const body = await readFile(file)
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('not found')
  }
})
await new Promise((resolve) => server.listen(SERVE, resolve))

const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pl-'))}`,
    '--no-first-run',
    '--no-sandbox',
    '--disable-gpu',
  ],
  { stdio: 'ignore' },
)
async function debuggerUrl() {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      return (
        await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()
      ).webSocketDebuggerUrl
    } catch {
      await sleep(200)
    }
  }
  throw new Error('Chrome never opened a debugging port')
}
const ws = new WebSocket(await debuggerUrl())
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})

let nextId = 0
const pending = new Map()
ws.onmessage = (message) => {
  const msg = JSON.parse(message.data)
  if (msg.id !== undefined) {
    const call = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error
      ? call.reject(new Error(msg.error.message))
      : call.resolve(msg.result)
    return
  }
  if (msg.method === 'Runtime.consoleAPICalled') {
    console.log(
      `      ${msg.params.args.map((arg) => arg.value ?? arg.description ?? arg.type).join(' ')}`,
    )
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
async function openTab(tag) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', {
    targetId,
    flatten: true,
  })
  await send('Page.enable', {}, sessionId)
  await send('Runtime.enable', {}, sessionId)
  await send(
    'Page.navigate',
    { url: `http://localhost:${SERVE}/?tag=${tag}` },
    sessionId,
  )
  return { targetId, sessionId }
}
const epochOf = async (tab) =>
  (
    await send(
      'Runtime.evaluate',
      { expression: 'window.__epoch()', returnByValue: true },
      tab.sessionId,
    )
  ).result.value

let failures = 0
const expect = (label, actual, wanted) => {
  const ok = actual === wanted
  if (!ok) failures += 1
  console.log(
    `   ${ok ? '✅' : '❌'} ${label}: epoch ${actual}, expected ${wanted}`,
  )
}

console.log('→ tab A alone')
const a = await openTab('A')
await sleep(6000)
expect('tab A after its own startup', await epochOf(a), 0)

console.log('→ tab B joins')
const b = await openTab('B')
await sleep(6000)
expect('tab A once a follower joined', await epochOf(a), 0)
expect('tab B after its own startup', await epochOf(b), 0)

console.log('→ closing tab A, the leader')
await send('Target.closeTarget', { targetId: a.targetId })
await sleep(6000)
expect('tab B once the leader went away', await epochOf(b), 1)

ws.close()
chrome.kill()
server.close()
process.exit(failures === 0 ? 0 : 1)
