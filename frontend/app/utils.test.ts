import { describe, expect, it } from 'vitest'
import { fromBase64, toBase64Url } from './utils'

describe('base64url', () => {
  it('uses the URL safe alphabet without padding, and reads it back', () => {
    // "+/8=" in plain base64
    const bytes = new Uint8Array([0xfb, 0xff])

    expect(toBase64Url(bytes)).toBe('-_8')
    expect(fromBase64('-_8')).toEqual(bytes)
  })
})
