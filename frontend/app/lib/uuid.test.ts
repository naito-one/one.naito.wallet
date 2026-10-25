import { describe, expect, it } from 'vitest'
import { derivedId } from './uuid'

const KEY = Uint8Array.from({ length: 32 }, (_, i) => i)

describe('derivedId', () => {
  it('returns HMAC-SHA256 of the name under the key, formatted as a version 8 UUID', () => {
    // computed with node:crypto's createHmac
    expect(derivedId(KEY, 'records:2026-01-15T10:00:00.000Z')).toBe(
      '4bca8a35-dce5-8527-a1c4-2a53d146f2dc',
    )
  })

  it('gives different ids for the same name under two keys', () => {
    const other = KEY.map((byte) => byte ^ 1)
    expect(derivedId(other, 'category:Others')).not.toBe(
      derivedId(KEY, 'category:Others'),
    )
  })
})
