// the build prepends VERSION and PRECACHE (index.ts)
// PRECACHE maps the path of every file the app needs offline to the SHA-256 of its content
/* global VERSION, PRECACHE */

const CACHE = `app-${VERSION}`

// useServiceWorker installs us as `/sw.js?webcat` when the browser has WEBCAT's extension. The extension empties every file a service worker answers with, except pages (docs/living/webcat.md)
// so we only answer page loads, and only offline. The browser's HTTP cache holds the other files
const WEBCAT = location.search === '?webcat'

self.addEventListener('install', (event) => event.waitUntil(precache()))

// every open tab reloads into the new version, so no tab needs the files of the old one any more
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name !== CACHE) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  ),
)

// sent by the page when the user accepts the update
self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  // online, the extension checks the page against the signed manifest
  if (WEBCAT && (event.request.mode !== 'navigate' || navigator.onLine)) return
  const path = cachedPath(event.request)
  if (!path) return
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(path))
      // the browser may have evicted the cache
      .then((response) => response ?? fetch(event.request)),
  )
})

/**
 * Get the path of the precached file that answers `request`, as the server would. Returns undefined when the network must answer, such as for the API
 */
function cachedPath(request) {
  const url = new URL(request.url)
  if (url.origin !== location.origin) return undefined
  if (url.pathname in PRECACHE) return url.pathname
  const isFile = /\.[^/]*$/.test(url.pathname)
  if (
    request.mode !== 'navigate' ||
    url.pathname.startsWith('/api/') ||
    isFile
  ) {
    return undefined
  }
  // a client-side route has no file of its own, so the app's shell answers for it
  const page = `${url.pathname.replace(/\/$/, '')}/index.html`
  return page in PRECACHE ? page : '/200.html'
}

/**
 * Store every file of this version. One failed file fails the whole install, so a version never runs offline with a file missing
 */
async function precache() {
  const cache = await caches.open(CACHE)
  await Promise.all(
    Object.entries(PRECACHE).map(async ([path, hash]) => {
      // most files didn't change since the previous version, and PGlite alone is 16 MB, so we reuse what we already hold
      // with WEBCAT we download them all, which also stores them in the HTTP cache
      const previous = WEBCAT ? undefined : await caches.match(path)
      const response =
        (await verified(previous, hash)) ?? (await download(path, hash))
      await cache.put(path, response)
    }),
  )
}

/**
 * Fetch `path` and check that its content has the SHA-256 `hash`. Throws if it doesn't
 */
async function download(path, hash) {
  // a rolling deploy can answer from a container running the other version, and the server marks a hashed file's 404 as immutable
  // so after a mismatch we try again past the HTTP cache
  for (const cacheMode of ['default', 'reload']) {
    const response = await verified(
      await fetch(path, { cache: cacheMode }),
      hash,
    )
    if (response) return response
  }
  throw new Error(`${path} doesn't match the version ${VERSION} was built with`)
}

/**
 * Returns a copy of `response` we can store, or undefined if its body doesn't have the SHA-256 `hash`
 */
async function verified(response, hash) {
  if (!response?.ok) return undefined
  const body = await response.arrayBuffer()
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', body))
  const hex = Array.from(digest, (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
  if (hex !== hash) return undefined
  // a page served from the cache takes its Content-Security-Policy from these headers
  const headers = new Headers(response.headers)
  // the body is already decoded, so a compressing proxy's headers no longer describe it
  headers.delete('Content-Encoding')
  headers.delete('Content-Length')
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}
