/**
 * Serve a `nuxt generate` build the way the backend serves it, for the debugging scripts beside this one
 *
 * A client-side route is no file on disk, so it is answered with `200.html` and a 200 — what `backend/spa/spa.controller.ts` does with `notFoundStatus`. Serving it as a 404 instead would make every page ineligible for the back/forward cache, which is a confusing thing to debug on top of whatever is being debugged. `nuxt preview` can't be used for this: it shells out to `npx serve`, which refuses to run on a Node that `devEngines` doesn't allow, and answers a client-side route with a 404 anyway
 *
 * Usage:
 *
 *     cd frontend && pnpm generate --envName dev
 *     node scripts/serve-static.mjs frontend/.output/public 34180
 *
 * `pnpm generate` with no `--envName` fails, since the sitemap module has no site URL to prerender with
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const root = process.argv[2]
const port = Number(process.argv[3] ?? 34180)
if (!root) {
  console.error('Usage: node scripts/serve-static.mjs <directory> [port]')
  process.exit(2)
}

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.gz': 'application/gzip',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.map': 'application/json',
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  let path = join(root, normalize(decodeURIComponent(pathname)))
  try {
    if ((await stat(path).catch(() => null))?.isDirectory()) {
      path = join(path, 'index.html')
    }
    let body
    try {
      body = await readFile(path)
    } catch {
      // a hashed asset that isn't here is missing rather than a route, the same distinction the backend makes
      if (pathname.startsWith('/_nuxt/')) {
        res.writeHead(404)
        return res.end('not found')
      }
      path = join(root, '200.html')
      body = await readFile(path)
    }
    const type = extname(path)
    res.writeHead(200, {
      'content-type': TYPES[type] ?? 'application/octet-stream',
      'cache-control':
        type === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
    })
    res.end(body)
  } catch (err) {
    res.writeHead(500)
    res.end(String(err))
  }
}).listen(port, () =>
  console.log(`serving ${root} on http://localhost:${port}`),
)
