import { describe, expect, it, vi } from 'vitest'
import { counterKeys, countRequest, rateLimiter } from './rateLimit'

const WINDOW = 60_000

const request = vi.hoisted(() => ({ address: '' }))

// the real modules need the Encore runtime, and `npm test` doesn't start it
vi.mock('encore.dev', () => ({
  currentRequest: () => ({
    type: 'api-call',
    headers: { 'x-real-ip': request.address },
  }),
}))
vi.mock('encore.dev/api', () => ({
  APIError: {
    resourceExhausted: (message: string) => ({
      withDetails: (details: object) =>
        Object.assign(new Error(message), { details }),
    }),
  },
}))
vi.mock('encore.dev/log', () => ({}))

/**
 * Returns true if `check` lets a request from `address` through
 */
function allows(check: () => void, address: string): boolean {
  request.address = address
  try {
    check()
    return true
  } catch (err) {
    expect(err).toMatchObject({ details: { i18n: 'tooManyRequests' } })
    return false
  }
}

describe('countRequest', () => {
  it('refuses a client once it used up its window, and allows it again in the next one', () => {
    const count = (client: string, ms: number, bucket = 'test') =>
      countRequest(bucket, client, 2, WINDOW, ms)

    expect(count('203.0.113.1', 0)).toBe(true)
    expect(count('203.0.113.1', 1)).toBe(true)
    expect(count('203.0.113.1', 2)).toBe(false)
    expect(count('203.0.113.2', 3)).toBe(true)
    expect(count('203.0.113.1', 4, 'other bucket')).toBe(true)
    expect(count('203.0.113.1', WINDOW)).toBe(true)
  })
})

describe('rateLimiter', () => {
  it('counts every address of an IPv6 /64 as one client', () => {
    const { check } = rateLimiter('one /64', 2, WINDOW)

    expect(allows(check, '2001:db8:1:2::1')).toBe(true)
    expect(allows(check, '2001:0db8:0001:0002:ffff::9')).toBe(true)
    expect(allows(check, '2001:db8:1:2::3')).toBe(false)
    expect(allows(check, '2001:db8:1:3::1')).toBe(true)
  })

  it('lets the /64s of one IPv6 /48 make 16 times the limit together', () => {
    const { check } = rateLimiter('one /48', 1, WINDOW)

    for (let network = 0; network < 16; network++) {
      expect(allows(check, `2001:db8:1:${network.toString(16)}::1`)).toBe(true)
    }
    expect(allows(check, '2001:db8:1:ff::1')).toBe(false)
    expect(allows(check, '2001:db8:2:ff::1')).toBe(true)
  })

  it('counts an IPv4-mapped IPv6 address as its IPv4 address', () => {
    const { check } = rateLimiter('mapped', 1, WINDOW)

    expect(allows(check, '203.0.113.1')).toBe(true)
    expect(allows(check, '::ffff:203.0.113.1')).toBe(false)
  })
})

describe('counterKeys', () => {
  it("gives no key for a value that isn't an IP address", () => {
    expect(counterKeys('anything')).toBeUndefined()
  })
})
