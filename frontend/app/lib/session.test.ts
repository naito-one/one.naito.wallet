import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WalletAccess } from '../db/schema'
import { fromBase64 } from '../utils'
import type { users } from './client'
import { resolveAccountSuite } from './crypto/account'
import { grantMessage, type SignedGrant } from './crypto/grant'
import {
  claimWallet,
  endSession,
  getDomainKey,
  getKnownUserKey,
  login,
  logout,
  session,
  signup,
  unwrapHeldGrants,
} from './session'

/**
 * Runs the real session against a fake accounts server and an in-memory `localStorage`
 */

// Node has no localStorage, and session.ts reads it on import
const storage = vi.hoisted(() => {
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  })
  return items
})

vi.mock('./getRequestClient', () => ({ default: () => server.client }))

/**
 * Stands in for backend/users and backend/sessions, accepting a login only with the authentication key its account registered
 */
function fakeServer() {
  const accounts = new Map<string, users.NewUser & { userId: string }>()
  // token to user id
  const tokens = new Map<string, string>()
  let reachable = true

  function issue(userId: string) {
    const token = crypto.randomUUID()
    tokens.set(token, userId)
    return { token, userId }
  }

  function reach() {
    if (!reachable) {
      throw new TypeError('Failed to fetch')
    }
  }

  function client(auth?: () => { authorization: string } | undefined) {
    return {
      with: (options: { auth: typeof auth }) => client(options.auth),
      users: {
        async signup(params: users.NewUser) {
          reach()
          const userId = crypto.randomUUID()
          accounts.set(params.username, { ...params, userId })
          return issue(userId)
        },
        async getSalt(username: string) {
          reach()
          const { salt, cipherSuite } = accounts.get(username)!
          return { salt, cipherSuite }
        },
      },
      sessions: {
        async login(params: { username: string; authKey: string }) {
          reach()
          const account = accounts.get(params.username)
          if (account?.authKey !== params.authKey) {
            throw new Error('invalid username or authentication key')
          }
          return issue(account.userId)
        },
        async logout() {
          reach()
          const token = auth?.()?.authorization.replace(/^Bearer /, '')
          if (!token || !tokens.delete(token)) {
            throw new Error('unauthenticated')
          }
        },
      },
    }
  }

  return {
    accounts,
    tokens,
    client: client(),
    goOffline: () => {
      reachable = false
    },
  }
}

let server: ReturnType<typeof fakeServer>

const USERNAME = 'brave-otter-42'
const PASSWORD = 'correct horse battery staple'
const WALLET = '22222222-2222-4222-8222-222222222222'

// a claim as the local database holds it once synced
function held(
  claim: SignedGrant,
  overrides: Partial<WalletAccess> = {},
): WalletAccess {
  return {
    id: crypto.randomUUID(),
    ...claim,
    opTime: new Date(),
    deleted: false,
    ...overrides,
  }
}

beforeEach(() => {
  server = fakeServer()
})

afterEach(() => {
  endSession()
  storage.clear()
  vi.restoreAllMocks()
})

describe('logout', () => {
  it('leaves no session, key or token behind', async () => {
    await signup(USERNAME, PASSWORD)
    claimWallet(WALLET)
    expect(session.value?.username).toBe(USERNAME)
    expect(storage.size).toBe(1)

    await logout()

    expect(session.value).toBeNull()
    expect(storage.size).toBe(0)
    expect(getKnownUserKey()).toBeUndefined()
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(server.tokens.size).toBe(0)
  })

  it('leaves nothing behind on the device when the server cannot be reached', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await signup(USERNAME, PASSWORD)
    server.goOffline()

    await logout()

    expect(session.value).toBeNull()
    expect(storage.size).toBe(0)
    expect(getKnownUserKey()).toBeUndefined()
    expect(error).toHaveBeenCalled()
  })
})

describe('login', () => {
  it('derives the same keys signup registered', async () => {
    await signup(USERNAME, PASSWORD)
    const { userId } = session.value!
    await logout()

    await login(USERNAME, PASSWORD)

    expect(session.value?.userId).toBe(userId)
  })

  it('keeps nothing from a wrong password', async () => {
    await signup(USERNAME, PASSWORD)
    await logout()

    await expect(login(USERNAME, 'wrong')).rejects.toThrow(/authentication key/)

    expect(session.value).toBeNull()
    expect(storage.size).toBe(0)
    expect(getKnownUserKey()).toBeUndefined()
  })

  it('stays closed after a reload, until the keys are derived again', async () => {
    await signup(USERNAME, PASSWORD)

    vi.resetModules()
    const reloaded = await import('./session')

    expect(storage.size).toBe(1)
    expect(reloaded.session.value).toBeNull()
  })
})

describe('signup', () => {
  it('publishes an encryption key its signing key vouches for', async () => {
    await signup(USERNAME, PASSWORD)

    const account = server.accounts.get(USERNAME)!
    const { sign } = resolveAccountSuite(account.cipherSuite)
    expect(
      sign.Verify(
        fromBase64(account.encryptionPublicKeySignature),
        fromBase64(account.encryptionPublicKey),
        fromBase64(account.signingPublicKey),
      ),
    ).toBe(true)
  })
})

describe('claimWallet', () => {
  it('signs a grant to ourselves with our published signing key', async () => {
    await signup(USERNAME, PASSWORD)
    const { userId } = session.value!

    const claim = claimWallet(WALLET)

    expect(claim).toMatchObject({
      walletId: WALLET,
      userId,
      grantedBy: userId,
      accessLevel: 'write',
    })
    const account = server.accounts.get(USERNAME)!
    const suite = resolveAccountSuite(account.cipherSuite)
    const PK_S = fromBase64(account.signingPublicKey)
    expect(
      suite.sign.Verify(claim.signature, grantMessage(claim, PK_S), PK_S),
    ).toBe(true)
  })

  it('refuses while logged out', () => {
    expect(() => claimWallet(WALLET)).toThrow(/Not logged in/)
  })
})

describe('unwrapHeldGrants', () => {
  it('recovers the key of a wallet claimed on another device', async () => {
    await signup(USERNAME, PASSWORD)
    const claim = claimWallet(WALLET)
    const key = getDomainKey(WALLET)
    await logout()
    await login(USERNAME, PASSWORD)
    expect(getDomainKey(WALLET)).toBeUndefined()

    await unwrapHeldGrants([held(claim)])

    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('refuses a grant whose signed fields were altered, or that someone else issued', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await signup(USERNAME, PASSWORD)

    await unwrapHeldGrants([held(claimWallet(WALLET), { accessLevel: 'read' })])
    expect(getDomainKey(WALLET)).toBeUndefined()

    await unwrapHeldGrants([
      held(claimWallet(WALLET), { grantedBy: crypto.randomUUID() }),
    ])
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(error).toHaveBeenCalledTimes(2)
  })

  it('forgets the key of a dropped grant', async () => {
    await signup(USERNAME, PASSWORD)

    await unwrapHeldGrants([held(claimWallet(WALLET), { deleted: true })])

    expect(getDomainKey(WALLET)).toBeUndefined()
  })
})
