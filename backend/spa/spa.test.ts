import { describe, expect, test, vi } from 'vitest'
import { securityHeaders } from '../lib/headers'
import { assets, spa } from './spa.controller'

// the real module needs the Encore runtime, and `npm test` doesn't start it
vi.mock('encore.dev/api', () => ({
  api: { static: (options: unknown) => ({ options }), raw: () => ({}) },
  middleware: () => {},
}))

describe('static files', () => {
  test('carry the same security headers as the API', () => {
    expect(assets.options.headers).toMatchObject(securityHeaders)
    expect(spa.options.headers).toMatchObject(securityHeaders)
  })
})
