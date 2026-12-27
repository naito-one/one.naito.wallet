import { api } from 'encore.dev/api'

// Encore reads `headers` from the source code. It ignores a spread and fails on a variable
// so both endpoints write out `securityHeaders` from lib/headers.ts, and spa.test.ts checks they match

// Nuxt's built assets. a missing hashed file is not a client-side route, so we answer 404 instead of the app's HTML
export const assets = api.static({
  expose: true,
  path: '/_nuxt/!path',
  dir: './dist/_nuxt',
  notFound: './dist/404.html',
  // a hashed file never changes, so browsers keep it for a year without asking again
  // Encore sends these headers with the 404 too. The proxy's sticky cookie keeps a rolling update from causing such a 404 (docs/self-hosting.md, step 5.3)
  headers: {
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy':
      "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  },
})

// fallback route serving the generated frontend from ./dist under the root path
export const spa = api.static({
  expose: true,
  path: '/!path',
  dir: './dist',
  // every wallet page is a client-side route with no file on disk, so the app's shell answers for it
  // with a 404, Chrome would keep the page out of the back/forward cache, and crawlers would drop it
  notFound: './dist/200.html',
  notFoundStatus: 200,
  headers: {
    // these files keep their names across deploys, so browsers check for a new version every time
    'Cache-Control': 'no-cache',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy':
      "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  },
})

// iOS opens these links in the app once it verified that the site names the app here. Android reads assetlinks.json from the frontend's files instead
// Encore's static files skip a file without an extension. iOS asks for this file without one, so we send it ourselves
const appleAppSiteAssociation = JSON.stringify({
  applinks: {
    details: [
      {
        appIDs: ['Q5VT5M7NFA.one.naito.wallet'],
        components: [
          { '/': '/greeting' },
          { '/': '/signup' },
          { '/': '/signup/' },
          { '/': '/subscription/' },
        ],
      },
    ],
  },
})

export const appleAppSite = api.raw(
  {
    expose: true,
    method: 'GET',
    path: '/.well-known/apple-app-site-association',
  },
  (_req, resp) => {
    resp.writeHead(200, { 'Content-Type': 'application/json' })
    resp.end(appleAppSiteAssociation)
  },
)
