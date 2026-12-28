import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { writeServiceWorker } from '.'

const ORIGIN = 'https://wallet.example'

let publicDir: string

beforeEach(async () => {
  publicDir = await mkdtemp(join(tmpdir(), 'service-worker-'))
  await mkdir(join(publicDir, 'login'))
  for (const page of ['index.html', 'login/index.html', '200.html']) {
    await writeFile(join(publicDir, page), page)
  }
})

afterEach(() => rm(publicDir, { recursive: true }))

/**
 * Send a request for `path` through the built service worker. Its cache holds the path of each file as the content. Returns undefined if it leaves the request to the browser
 */
async function request(
  path: string,
  { mode = 'navigate', search = '', onLine = true } = {},
) {
  await writeServiceWorker(publicDir)
  const listeners = new Map<string, (event: unknown) => void>()
  runInNewContext(await readFile(join(publicDir, 'sw.js'), 'utf8'), {
    self: {
      addEventListener: (type: string, listener: (event: unknown) => void) =>
        listeners.set(type, listener),
    },
    caches: {
      open: async () => ({ match: async (file: string) => new Response(file) }),
    },
    location: { origin: ORIGIN, search },
    navigator: { onLine },
    URL,
    Response,
  })
  let response: Promise<Response> | undefined
  listeners.get('fetch')!({
    request: { method: 'GET', mode, url: `${ORIGIN}${path}` },
    respondWith: (answer: Promise<Response>) => (response = answer),
  })
  return response
}

it.each([
  ['/', '/index.html'],
  ['/login', '/login/index.html'],
  ['/login/', '/login/index.html'],
  ['/wallets/x', '/200.html'],
])('answers %s with %s from the cache', async (path, file) => {
  const response = await request(path)
  expect(await response?.text()).toBe(file)
})

it("with WEBCAT's extension, answers only page loads, and only offline", async () => {
  const webcat = { search: '?webcat' }
  const offline = { ...webcat, onLine: false }
  expect(await request('/', webcat)).toBeUndefined()
  expect(
    await request('/200.html', { ...offline, mode: 'cors' }),
  ).toBeUndefined()
  expect(await (await request('/', offline))?.text()).toBe('/index.html')
})
