import { middleware } from 'encore.dev/api'

/**
 * Security headers we send with our responses, whatever proxy runs in front of us
 *
 * spa.controller.ts writes them out again, because Encore can't read a static endpoint's headers from a variable. Browsers ignore HSTS over plain HTTP, so it is safe on a server without TLS
 */
export const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // WEBCAT requires the same policy on every build. scripts can't run inline, so the frontend's build moves them into files with frontend/modules/externalScripts.ts
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
}

const apiHeaders = { ...securityHeaders, 'Cache-Control': 'no-store' }

/**
 * Add `Cache-Control: no-store` and the security headers to the responses of a service's endpoints. Every service with endpoints lists it, because Encore has no global middleware
 *
 * We can't add headers to an error response, such as a thrown `APIError` or the auth handler's 401. Encore sends those with only `Cache-Control: private, no-store`
 */
export const apiHeadersMiddleware = middleware(
  { target: { isStream: false } },
  async (req, next) => {
    // a raw endpoint writes its response itself, so we set the headers before it runs
    for (const [name, value] of Object.entries(apiHeaders)) {
      req.rawResponse?.setHeader(name, value)
    }
    const resp = await next(req)
    for (const [name, value] of Object.entries(apiHeaders)) {
      resp.header.set(name, value)
    }
    return resp
  },
)
