import { describe, expect, it } from 'vitest'
import { uuidv5 } from './uuid'

// RFC 9562's DNS namespace
const DNS = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'

describe('uuidv5', () => {
  it('answers the name-based identifier the standard specifies', () => {
    // published test vector of RFC 9562
    expect(uuidv5(DNS, 'www.example.com')).toBe(
      '2ed6657d-e927-568b-95e1-2665a8aea6a2',
    )
  })

  it('reads a namespace whatever case it is written in', () => {
    expect(uuidv5(DNS.toUpperCase(), 'www.example.com')).toBe(
      uuidv5(DNS, 'www.example.com'),
    )
  })

  it('refuses a namespace that is not a UUID, rather than hashing the mistake', () => {
    expect(() => uuidv5('not-a-uuid', 'x')).toThrow()
  })
})
