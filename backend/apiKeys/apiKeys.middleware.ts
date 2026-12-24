import { APIError, middleware } from 'encore.dev/api'
import { getAuthData } from '~encore/auth'

/**
 * Refuse an API key on every endpoint not tagged `sdk`, so a key reaches only what the SDK needs (docs/security-whitepaper.md, Section 8.4)
 *
 * Encore has no global middleware, so every service whose endpoints read the caller lists it. `apiKeys.middleware.test.ts` checks that they do
 */
export const apiKeysMiddleware = middleware(async (req, next) => {
  const meta = req.requestMeta
  const sdk = meta?.type === 'api-call' && meta.api.tags.includes('sdk')
  if (getAuthData()?.apiKeyId && !sdk) {
    throw APIError.permissionDenied('an API key can only call SDK endpoints')
  }
  return next(req)
})
