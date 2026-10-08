import { describe, expect, it } from 'vitest'
import { uuidv5 } from './uuid'

// RFC 9562's example namespaces
const DNS = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'
const WALLET = '00000000-0000-4000-8000-000000000001'

describe('uuidv5', () => {
  it('answers the name-based identifier the standard specifies', () => {
    // the published vector for the DNS namespace and "www.example.com", which pins both the hash and how the namespace is read
    expect(uuidv5(DNS, 'www.example.com')).toBe(
      '2ed6657d-e927-568b-95e1-2665a8aea6a2',
    )
  })

  it('marks the identifier as version 5 and an RFC 4122 variant', () => {
    const id = uuidv5(WALLET, 'category:Food')

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    )
  })

  it('answers the same identifier every time, which is the point of it', () => {
    expect(uuidv5(WALLET, 'category:Food')).toBe(
      uuidv5(WALLET, 'category:Food'),
    )
  })

  it('answers a different identifier for a different name', () => {
    expect(uuidv5(WALLET, 'category:Food')).not.toBe(
      uuidv5(WALLET, 'category:Drink'),
    )
  })

  it('answers a different identifier for the same name in another namespace', () => {
    const other = '00000000-0000-4000-8000-000000000002'

    expect(uuidv5(WALLET, 'category:Food')).not.toBe(
      uuidv5(other, 'category:Food'),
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
