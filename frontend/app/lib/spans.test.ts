import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SPAN,
  DURATION_SPANS,
  PERIOD_SPANS,
  SPANS,
  spanIndexFromKey,
  spanKey,
} from './spans'

describe('spanKey', () => {
  it('names a duration by how long it is and a period by its unit', () => {
    expect(spanKey(DURATION_SPANS[1]!)).toBe('30days')
    expect(spanKey(SPANS[DEFAULT_SPAN]!)).toBe('year')
  })

  it('gives no two spans the same name', () => {
    const keys = SPANS.map(spanKey)

    expect(new Set(keys).size).toBe(SPANS.length)
  })

  it('tells a duration apart from a period, so one name can never read as the other', () => {
    // a key goes in a URL, and a link has to mean the same span whatever order SPANS is written in
    for (const span of DURATION_SPANS) {
      expect(spanKey(span)).toMatch(/\d/)
    }
    for (const span of PERIOD_SPANS) {
      expect(spanKey(span)).not.toMatch(/\d/)
    }
  })
})

describe('spanIndexFromKey', () => {
  it('finds every span back by its own name', () => {
    for (const [index, span] of SPANS.entries()) {
      expect(spanIndexFromKey(spanKey(span))).toBe(index)
    }
  })

  it('finds no span for a name none of them carries', () => {
    expect(spanIndexFromKey('fortnight')).toBe(null)
    expect(spanIndexFromKey('')).toBe(null)
    expect(spanIndexFromKey('3')).toBe(null)
  })
})
