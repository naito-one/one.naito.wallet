// serve a `nuxt generate` build like the backend does, for the other debugging scripts
// a client-side route gets `200.html` with a 200, like `backend/spa/spa.controller.ts`. a 404 would keep every page out of the back/forward cache
// `nuxt preview` can't do this: it runs `npx serve`, which refuses our Node version and answers client-side routes with a 404
//
// usage:
//   cd frontend && pnpm generate --envName dev
//   node scripts/serve-static.mjs frontend/.output/public 34180
//
// `pnpm generate` without `--envName` fails, because the sitemap module has no site URL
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
      // a missing hashed asset is a 404, not a route, like in the backend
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
