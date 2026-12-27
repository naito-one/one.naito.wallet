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
 * Navigate to `path` with the built service worker in control. Its cache holds the path of each file as the content
 */
async function navigate(path: string) {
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
    location: { origin: ORIGIN },
    URL,
    Response,
  })
  return new Promise<Response>((resolve) =>
    listeners.get('fetch')!({
      request: { method: 'GET', mode: 'navigate', url: `${ORIGIN}${path}` },
      respondWith: resolve,
    }),
  )
}

it('redirects a prerendered page to its address with a slash, like the server', async () => {
  const response = await navigate('/login?next=1')
  expect(response.status).toBe(307)
  expect(response.headers.get('Location')).toBe(`${ORIGIN}/login/?next=1`)
})

it.each([
  ['/', '/index.html'],
  ['/login/', '/login/index.html'],
  ['/wallets/x', '/200.html'],
])('answers %s with %s from the cache', async (path, file) => {
  const response = await navigate(path)
  expect(await response.text()).toBe(file)
})
