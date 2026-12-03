import { currentRequest } from 'encore.dev'
import { APIError } from 'encore.dev/api'
import log from 'encore.dev/log'
import { Duration } from 'luxon'
import { isIPv4, isIPv6 } from 'node:net'
import { translated } from '../lib/errors'

/**
 * Header holding the client's IP address, set by the reverse proxy. Coolify's Traefik replaces any value the client sent
 */
const CLIENT_ADDRESS_HEADER = 'x-real-ip'

interface Count {
  count: number
  /**
   * When the window ends, in ms since the epoch. The next request after it starts a new window
   */
  resetsAt: number
}

// held in memory only, so we never write an IP address anywhere. This needs Encore's worker pooling off, since every worker would count on its own
const counts = new Map<string, Count>()
let warnedUnlimited = false

// forget every client whose window ended, so the privacy policy can promise when an address is gone
setInterval(
  () => {
    const now = Date.now()
    for (const [key, { resetsAt }] of counts) {
      if (resetsAt <= now) {
        counts.delete(key)
      }
    }
  },
  Duration.fromObject({ minutes: 1 }).toMillis(),
).unref()

/**
 * Share of a limit an IPv6 /48 gets, as a multiple of the limit of one client
 *
 * One client usually holds a /64, but anyone can get a whole /48 for free, such as from a tunnel broker. Without a limit on the /48, its 65,536 /64s would each get the full limit
 */
const IPV6_48_SHARE = 16

/**
 * A key we count a client's requests under
 */
interface CounterKey {
  key: string
  /**
   * How many times the limit this key may use
   */
  share: number
}

/**
 * Get the keys we count a client's requests under, from the broadest
 *
 * That is the IPv4 address, or the /48 and the /64 network of an IPv6 address. Returns undefined if `address` isn't an IP address
 */
export function counterKeys(address: string): CounterKey[] | undefined {
  const trimmed = address.trim()
  const mapped = trimmed.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (mapped) {
    return [{ key: mapped[1]!, share: 1 }]
  }
  if (isIPv4(trimmed)) {
    return [{ key: trimmed, share: 1 }]
  }
  if (!isIPv6(trimmed)) {
    return undefined
  }
  // expand `::` so the first four groups are always the /64 network
  const [head, tail] = trimmed.toLowerCase().split('::')
  const headGroups = head ? head.split(':') : []
  const tailGroups = tail === undefined ? [] : tail ? tail.split(':') : []
  const groups = [
    ...headGroups,
    ...Array(8 - headGroups.length - tailGroups.length).fill('0'),
    ...tailGroups,
  ].map((group) => Number.parseInt(group, 16).toString(16))
  return [
    { key: `${groups.slice(0, 3).join(':')}::/48`, share: IPV6_48_SHARE },
    { key: `${groups.slice(0, 4).join(':')}::/64`, share: 1 },
  ]
}

/**
 * Count a request of `client` in `bucket`, and return false if it goes over `limit` in the current window
 *
 * @param window Length of a window, in ms
 * @param now Current time, in ms since the epoch
 */
export function countRequest(
  bucket: string,
  client: string,
  limit: number,
  window: number,
  now = Date.now(),
): boolean {
  const key = `${bucket} ${client}`
  let current = counts.get(key)
  if (!current || current.resetsAt <= now) {
    current = { count: 0, resetsAt: now + window }
    counts.set(key, current)
  }
  current.count++
  return current.count <= limit
}

/**
 * Limit how often one client may call an endpoint, counted per IP address in memory
 *
 * @param bucket Names the limit. Endpoints sharing a bucket share their count
 * @param limit Requests a client may make in one window
 * @param window Length of a window, in ms
 */
export function rateLimiter(bucket: string, limit: number, window: number) {
  /**
   * Count the current request against the limit
   *
   * Nothing is limited without an IP address in the header, such as in local development
   *
   * @throws APIError resource_exhausted if its client is over the limit
   */
  function check() {
    const request = currentRequest()
    const header =
      request?.type === 'api-call'
        ? request.headers[CLIENT_ADDRESS_HEADER]
        : undefined
    const address = Array.isArray(header) ? header[0] : header
    const keys = address === undefined ? undefined : counterKeys(address)
    if (!keys) {
      if (!warnedUnlimited) {
        warnedUnlimited = true
        log.warn(
          `Requests are not rate limited: they need an IP address in a ${CLIENT_ADDRESS_HEADER} header, which the reverse proxy must set`,
        )
      }
      return
    }
    // `every` stops at the first key over its limit, so a /48 over its share stops adding a /64 to the map
    const allowed = keys.every(({ key, share }) =>
      countRequest(bucket, key, limit * share, window),
    )
    if (!allowed) {
      throw translated(
        APIError.resourceExhausted('too many requests, try again later'),
        'tooManyRequests',
      )
    }
  }

  return { check }
}
