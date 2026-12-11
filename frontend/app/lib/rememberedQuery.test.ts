import { describe, expect, it } from 'vitest'
import { queryToRestore } from './rememberedQuery'

// the memory lives for the whole module, so each test uses pages of its own
describe('queryToRestore', () => {
  it('restores the query a page had when the user comes back to it without one', () => {
    queryToRestore('/a/records', { kind: 'income' }, '/a')

    expect(queryToRestore('/a/accounts', {}, '/a/records')).toBe(null)
    expect(queryToRestore('/a/records', {}, '/a/accounts')).toEqual({
      kind: 'income',
    })
  })

  it('keeps the query of a link that names one', () => {
    queryToRestore('/b/records', { kind: 'income' }, '/b')

    expect(
      queryToRestore('/b/records', { kind: 'expense' }, '/b/accounts'),
    ).toBe(null)
    expect(queryToRestore('/b/records', {}, '/b/accounts')).toEqual({
      kind: 'expense',
    })
  })

  it('leaves a page cleared when the user cleared it before leaving', () => {
    queryToRestore('/c/records', { kind: 'income' }, '/c')
    queryToRestore('/c/records', {}, '/c/records')

    expect(queryToRestore('/c/records', {}, '/c/accounts')).toBe(null)
  })

  it('remembers each page and each wallet apart', () => {
    queryToRestore('/d/records', { kind: 'income' }, '/d')

    expect(queryToRestore('/d/planned', {}, '/d/records')).toBe(null)
    expect(queryToRestore('/e/records', {}, '/d/planned')).toBe(null)
  })
})
