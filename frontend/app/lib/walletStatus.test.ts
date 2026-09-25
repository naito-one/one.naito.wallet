import { describe, expect, it } from 'vitest'
import {
  canModify,
  walletStatus,
  WalletStatus,
  type WalletFacts,
} from './walletStatus'

/**
 * `walletStatus` decides what the wallet list shows and what it lets the user do, from facts gathered in several places. It is pure, so every combination is worth pinning here rather than through a page
 */

const usable: WalletFacts = {
  ready: true,
  stuck: false,
  rotating: false,
  revoked: false,
  rotatingElsewhere: false,
  unverified: false,
  held: true,
  hasKey: true,
}

describe('a wallet the server reports another session rotating', () => {
  it('reads as rotating elsewhere', () => {
    expect(walletStatus({ ...usable, rotatingElsewhere: true })).toBe(
      WalletStatus.rotatingElsewhere,
    )
  })

  it('reads as rotating on the device running the rotation', () => {
    expect(
      walletStatus({ ...usable, rotatingElsewhere: true, rotating: true }),
    ).toBe(WalletStatus.rotating)
  })

  it('reads as resumable on the device whose rotation waits to be taken over', () => {
    expect(
      walletStatus({ ...usable, rotatingElsewhere: true, stuck: true }),
    ).toBe(WalletStatus.resumable)
  })

  it('reads as revoked once our own grant on it is dropped', () => {
    expect(
      walletStatus({ ...usable, rotatingElsewhere: true, revoked: true }),
    ).toBe(WalletStatus.revoked)
  })

  it('offers no action that changes it', () => {
    expect(canModify({ ...usable, rotatingElsewhere: true })).toBe(false)
  })
})

describe('a wallet nobody is rotating', () => {
  it('reads as usable', () => {
    expect(walletStatus(usable)).toBe(WalletStatus.ok)
    expect(canModify(usable)).toBe(true)
  })

  it('reads as usable while the session is locked, and offers no action', () => {
    const locked = { ...usable, ready: false, rotatingElsewhere: true }
    expect(walletStatus(locked)).toBe(WalletStatus.ok)
    expect(canModify(locked)).toBe(false)
  })

  it('keeps telling the user to verify its issuer while it is rotated elsewhere', () => {
    expect(
      walletStatus({ ...usable, rotatingElsewhere: true, unverified: true }),
    ).toBe(WalletStatus.unverified)
  })

  it('keeps reading as unreadable while it is rotated elsewhere', () => {
    expect(
      walletStatus({ ...usable, rotatingElsewhere: true, hasKey: false }),
    ).toBe(WalletStatus.unreadable)
  })
})
