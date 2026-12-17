import { afterEach, describe, expect, it, vi } from 'vitest'
import { openBetaEnd } from './openBeta'

const request = vi.hoisted(() => ({ origin: undefined as string | undefined }))

// the real module needs the Encore runtime, and `npm test` doesn't start it
vi.mock('encore.dev', () => ({
  currentRequest: () => ({
    type: 'api-call',
    headers: { origin: request.origin },
  }),
}))

const END = '2027-04-01T12:00:00Z'
const BEFORE_END = new Date('2027-03-01T00:00:00Z')

function stubOpenBeta(settings: Record<string, string | undefined> = {}) {
  const all = {
    OPEN_BETA: 'true',
    OPEN_BETA_END_DATE: END,
    OPEN_BETA_SEATS: '13',
    OPEN_BETA_FREE_MONTHS: '3',
    ...settings,
  }
  for (const [name, value] of Object.entries(all)) {
    vi.stubEnv(name, value)
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
  request.origin = undefined
})

describe('openBetaEnd', () => {
  it('is the end date during the open beta', () => {
    stubOpenBeta()

    expect(openBetaEnd(BEFORE_END)).toEqual(new Date(END))
  })

  it('is the end date for the web app', () => {
    stubOpenBeta()
    request.origin = 'https://wallet.naito.one'

    expect(openBetaEnd(BEFORE_END)).toEqual(new Date(END))
  })

  it.each(['capacitor://localhost', 'https://localhost'])(
    'is null for a native app sending the origin %s',
    (origin) => {
      stubOpenBeta()
      request.origin = origin

      expect(openBetaEnd(BEFORE_END)).toBeNull()
    },
  )

  it('is null outside the open beta, even with its settings', () => {
    stubOpenBeta({ OPEN_BETA: undefined })

    expect(openBetaEnd(BEFORE_END)).toBeNull()
  })

  it('is null once the end date passed', () => {
    stubOpenBeta()

    expect(openBetaEnd(new Date(END))).toBeNull()
  })

  it.each([
    ['OPEN_BETA_END_DATE', undefined],
    ['OPEN_BETA_END_DATE', 'next spring'],
    ['OPEN_BETA_SEATS', undefined],
    ['OPEN_BETA_SEATS', '0'],
    ['OPEN_BETA_SEATS', '12abc'],
    ['OPEN_BETA_FREE_MONTHS', '-1'],
    ['OPEN_BETA_FREE_MONTHS', '1.5'],
  ])('throws during the open beta when %s is %s', (name, value) => {
    stubOpenBeta({ [name]: value })

    expect(() => openBetaEnd(BEFORE_END)).toThrow(name)
  })
})
