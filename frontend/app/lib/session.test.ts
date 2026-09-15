import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest'
import type { KnownUser, WalletAccess } from '../db/schema'
import { decode } from '../sync/codec'
import { syncTables } from '../sync/registry'
import { fromBase64 } from '../utils'
import type { users } from './client'
import { resolveAccountSuite } from './crypto/account'
import { decodeGreeting, encodeGreeting } from './crypto/greeting'
import { grantMessage, type SignedGrant } from './crypto/grant'
import {
  acceptGreeting,
  attachLocalData,
  changePassword,
  claimWallet,
  discardUntrusted,
  endSession,
  getDomainKey,
  getKnownUserKey,
  greetingLink,
  issuedFor,
  KeysChangedError,
  login,
  logout,
  rewrapGrants,
  session,
  setRotatingKey,
  shareWallet,
  signup,
  unlock,
  unwrapHeldGrants,
  type VerifiedPeer,
} from './session'
import { PRG } from './crypto/primitives'

/**
 * Runs the real session against a fake accounts server and an in-memory `localStorage`
 */

// every signup, login and greeting stretches its input with scrypt, and some tests do several
vi.setConfig({ testTimeout: 30 * 1000 })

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

type Account = users.NewUser & { userId: string }

/**
 * Stands in for backend/users and backend/sessions, accepting a login only with the authentication key its account registered
 */
function fakeServer() {
  const accounts = new Map<string, Account>()
  // token to user id
  const tokens = new Map<string, string>()
  const replaced: users.ReplaceKeysParams[] = []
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

  function byId(userId: string) {
    return [...accounts.values()].find((a) => a.userId === userId)
  }

  function client(auth?: () => { authorization: string } | undefined) {
    const caller = () => {
      const token = auth?.()?.authorization.replace(/^Bearer /, '')
      return token ? tokens.get(token) : undefined
    }
    return {
      with: (options: { auth: typeof auth }) => client(options.auth),
      users: {
        async signup(params: users.NewUser) {
          reach()
          const userId = crypto.randomUUID()
          accounts.set(params.username, { ...params, userId })
          return issue(userId)
        },
        async getKeyDerivation(username: string) {
          reach()
          const { salt, cipherSuite } = accounts.get(username)!
          return { salt, cipherSuite }
        },
        async getPublishedKeys(userId: string) {
          reach()
          const account = byId(userId)
          if (!account) {
            throw new Error('user not found')
          }
          return {
            encryptionPublicKey: account.encryptionPublicKey,
            signingPublicKey: account.signingPublicKey,
            encryptionPublicKeySignature: account.encryptionPublicKeySignature,
            cipherSuite: account.cipherSuite,
          }
        },
        async replaceKeys(params: users.ReplaceKeysParams) {
          reach()
          const account = byId(caller() ?? '')
          if (!account || account.authKey !== params.authKey) {
            throw new Error('invalid authentication key')
          }
          accounts.set(account.username, { ...account, ...params.keys })
          replaced.push(params)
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
    replaced,
    client: client(),
    goOffline: () => {
      reachable = false
    },
  }
}

let server: ReturnType<typeof fakeServer>
let local: { pending: number; clear: Mock<() => Promise<void>> }

const USERNAME = 'brave-otter-42'
const PASSWORD = 'correct horse battery staple'
const NEW_PASSWORD = 'staple battery horse correct'
const PEER_USERNAME = 'quiet-heron-7'
const WALLET = '22222222-2222-4222-8222-222222222222'

// a grant as the local database holds it once synced
function held(
  grant: SignedGrant,
  overrides: Partial<WalletAccess> = {},
): WalletAccess {
  return {
    id: crypto.randomUUID(),
    ...grant,
    opTime: new Date(),
    deleted: false,
    ...overrides,
  }
}

// a known-users entry as the local database holds it once stored
function known(peer: VerifiedPeer): KnownUser {
  return {
    id: crypto.randomUUID(),
    ...peer,
    opTime: new Date(),
    deleted: false,
  }
}

/**
 * Sign up as the peer, and log out again once `during` ran as them
 *
 * @returns The peer's user id and a greeting link from them
 */
async function asPeer(during?: () => Promise<void>) {
  await signup(PEER_USERNAME, PASSWORD)
  const peer = { userId: session.value!.userId, link: greetingLink('Heron') }
  await during?.()
  await logout()
  return peer
}

beforeEach(() => {
  server = fakeServer()
  local = { pending: 0, clear: vi.fn(async () => {}) }
  attachLocalData({ pending: () => local.pending, clear: local.clear })
})

afterEach(async () => {
  await endSession()
  storage.clear()
  vi.restoreAllMocks()
})

describe('logout', () => {
  it('leaves no session, key, token or local data behind', async () => {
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
    expect(local.clear).toHaveBeenCalledOnce()
  })

  it('leaves nothing behind on the device when the server cannot be reached', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await signup(USERNAME, PASSWORD)
    server.goOffline()

    await logout()

    expect(session.value).toBeNull()
    expect(storage.size).toBe(0)
    expect(getKnownUserKey()).toBeUndefined()
    expect(local.clear).toHaveBeenCalledOnce()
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

  it("clears the local database when someone else's session was stored", async () => {
    await asPeer()
    await signup(USERNAME, PASSWORD)
    local.clear.mockClear()
    vi.resetModules()
    const reloaded = await import('./session')
    reloaded.attachLocalData({ pending: () => 0, clear: local.clear })

    await reloaded.login(PEER_USERNAME, PASSWORD)

    expect(local.clear).toHaveBeenCalledOnce()
  })
})

describe('unlock', () => {
  it('opens a session that survived a reload with the right password only, without the server', async () => {
    await signup(USERNAME, PASSWORD)
    vi.resetModules()
    const reloaded = await import('./session')
    expect(reloaded.session.value).toBeNull()
    expect(reloaded.lockedSession.value?.username).toBe(USERNAME)
    server.goOffline()

    await expect(reloaded.unlock('wrong')).rejects.toThrow(/Wrong password/)
    expect(reloaded.session.value).toBeNull()

    await reloaded.unlock(PASSWORD)
    expect(reloaded.session.value?.username).toBe(USERNAME)
    expect(reloaded.getKnownUserKey()).toEqual(getKnownUserKey())
  })

  it('refuses without a stored session', async () => {
    await expect(unlock(PASSWORD)).rejects.toThrow(/No session/)
  })
})

describe('untrusted sessions', () => {
  it('are logged out on the next start, local data included', async () => {
    await signup(USERNAME, PASSWORD, false)
    vi.resetModules()
    const reloaded = await import('./session')
    reloaded.attachLocalData({ pending: () => 0, clear: local.clear })

    await reloaded.discardUntrusted()

    expect(storage.size).toBe(0)
    expect(server.tokens.size).toBe(0)
    expect(local.clear).toHaveBeenCalledOnce()
  })

  it('are kept on the next start when trusted', async () => {
    await signup(USERNAME, PASSWORD)

    await discardUntrusted()

    expect(session.value?.username).toBe(USERNAME)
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

describe('greeting links', () => {
  it('record the keys the server publishes for whoever they introduce', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)

    const entry = await acceptGreeting(peer.link)

    const account = server.accounts.get(PEER_USERNAME)!
    expect(entry).toMatchObject({
      ownerId: session.value!.userId,
      userId: peer.userId,
      nickname: 'Heron',
      accountSuite: account.cipherSuite,
    })
    expect(entry.signingPublicKey).toEqual(fromBase64(account.signingPublicKey))
  })

  it('refuse keys the server substituted, and a link altered on the way', async () => {
    const peer = await asPeer()
    const impostor = await signup('sly-fox-1', PASSWORD).then(() => {
      const { signingPublicKey, encryptionPublicKeySignature } =
        server.accounts.get('sly-fox-1')!
      return { signingPublicKey, encryptionPublicKeySignature }
    })
    await logout()
    await signup(USERNAME, PASSWORD)

    const altered = encodeGreeting({
      ...decodeGreeting(peer.link),
      nickname: 'Fox',
    })
    await expect(acceptGreeting(altered)).rejects.toThrow(/don't match/)

    const account = server.accounts.get(PEER_USERNAME)!
    server.accounts.set(PEER_USERNAME, { ...account, ...impostor })
    await expect(acceptGreeting(peer.link)).rejects.toThrow()
  })

  it('refuse one introducing ourselves', async () => {
    await signup(USERNAME, PASSWORD)

    await expect(acceptGreeting(greetingLink('Me'))).rejects.toThrow(
      /introduces you/,
    )
  })

  it('sets the version to 1 for a new greeting, otherwise +1 of the last version for the same user, including deleted versions', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)

    const first = known(await acceptGreeting(peer.link))
    expect(first.version).toBe(1)

    const replaced = await acceptGreeting(peer.link, undefined, [
      first,
      { ...first, id: crypto.randomUUID(), version: 3, deleted: true },
      { ...first, userId: crypto.randomUUID(), version: 7 },
    ])
    expect(replaced.version).toBe(4)
  })
})

describe('sharing', () => {
  it('hands a verified peer a grant they open once they verified us too', async () => {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()

    let grant: SignedGrant | undefined
    let key: Uint8Array | undefined
    const peer = await asPeer(async () => {
      const own = held(claimWallet(WALLET))
      key = getDomainKey(WALLET)
      grant = await shareWallet(own, known(await acceptGreeting(ours)), 'read')
    })

    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await login(USERNAME, PASSWORD)
    await unwrapHeldGrants([held(grant!)], [])
    expect(getDomainKey(WALLET)).toBeUndefined()

    expect(error).toHaveBeenCalledOnce()

    await unwrapHeldGrants(
      [held(grant!)],
      [known(await acceptGreeting(peer.link))],
    )
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('refuses a peer whose published keys changed since they were verified', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const entry = known(await acceptGreeting(peer.link))

    await expect(
      shareWallet(own, { ...entry, accountSuite: 'other' }, 'write'),
    ).rejects.toThrow(KeysChangedError)
    await expect(
      shareWallet(
        own,
        { ...entry, signingPublicKey: new Uint8Array(8) },
        'write',
      ),
    ).rejects.toThrow(KeysChangedError)
  })

  it('refuses a wallet someone else owns, since only its owner issues grants on it', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET), { grantedBy: peer.userId })

    await expect(
      shareWallet(own, known(await acceptGreeting(peer.link)), 'read'),
    ).rejects.toThrow(/Only the owner/)
  })

  it('tells a grant issued for the key a peer was verified with from one issued for an earlier key', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const entry = known(await acceptGreeting(peer.link))
    const grant = held(await shareWallet(own, entry, 'read'))

    expect(issuedFor(grant, entry)).toBe(true)
    expect(
      issuedFor(grant, { ...entry, signingPublicKey: new Uint8Array(8) }),
    ).toBe(false)
  })
})

describe('rewrapGrants', () => {
  it('wraps the new key for ourselves and every peer we shared with, and drops a peer whose keys changed', async () => {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    const stranger = await asPeer()
    await signup('sly-fox-1', PASSWORD)
    const foxLink = greetingLink('Fox')
    await logout()

    await login(PEER_USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const toOtter = known(await acceptGreeting(ours))
    const toFox = known(await acceptGreeting(foxLink))
    const shared = [
      own,
      held(await shareWallet(own, toOtter, 'write')),
      held(await shareWallet(own, toFox, 'read')),
    ]
    // Fox changed their password since
    const fox = server.accounts.get('sly-fox-1')!
    const {
      encryptionPublicKey,
      signingPublicKey,
      encryptionPublicKeySignature,
    } = server.accounts.get(USERNAME)!
    server.accounts.set('sly-fox-1', {
      ...fox,
      encryptionPublicKey,
      signingPublicKey,
      encryptionPublicKeySignature,
    })
    const DOM_KEY_W = PRG(32)
    setRotatingKey(WALLET, DOM_KEY_W)

    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const rewrapped = await rewrapGrants(WALLET, shared, [toOtter, toFox])
    expect(error).toHaveBeenCalledOnce()

    expect(rewrapped.map((g) => [g.id, g.deleted])).toEqual([
      [shared[0]!.id, false],
      [shared[1]!.id, false],
      [shared[2]!.id, true],
    ])
    await unwrapHeldGrants([rewrapped[0]!], [])
    setRotatingKey(WALLET)
    expect(getDomainKey(WALLET)).toEqual(DOM_KEY_W)

    await logout()
    await login(USERNAME, PASSWORD)
    await unwrapHeldGrants(
      [rewrapped[1]!],
      [known(await acceptGreeting(stranger.link))],
    )
    expect(getDomainKey(WALLET)).toEqual(DOM_KEY_W)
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

    await unwrapHeldGrants([held(claim)], [])

    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('refuses a grant whose signed fields were altered, or that someone unknown issued', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await signup(USERNAME, PASSWORD)

    await unwrapHeldGrants(
      [held(claimWallet(WALLET), { accessLevel: 'read' })],
      [],
    )
    expect(getDomainKey(WALLET)).toBeUndefined()

    await unwrapHeldGrants(
      [held(claimWallet(WALLET), { grantedBy: crypto.randomUUID() })],
      [],
    )
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(error).toHaveBeenCalledTimes(2)
  })

  it('forgets the key of a dropped grant', async () => {
    await signup(USERNAME, PASSWORD)

    await unwrapHeldGrants([held(claimWallet(WALLET), { deleted: true })], [])

    expect(getDomainKey(WALLET)).toBeUndefined()
  })

  it("verifies a peer's grant against their entry with the highest version, whatever its date", async () => {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    let grant: SignedGrant | undefined
    const peer = await asPeer(async () => {
      const own = held(claimWallet(WALLET))
      grant = await shareWallet(own, known(await acceptGreeting(ours)), 'read')
    })
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await login(USERNAME, PASSWORD)
    const current = known(await acceptGreeting(peer.link))
    // an entry for another key, dated later but with a lower version, such as a replay
    const replayed: KnownUser = {
      ...current,
      id: crypto.randomUUID(),
      signingPublicKey: new Uint8Array(8),
      verifiedAt: new Date(Date.now() + 60_000),
      version: 0,
    }

    await unwrapHeldGrants([held(grant!)], [replayed, current])
    expect(getDomainKey(WALLET)).toBeDefined()

    await unwrapHeldGrants(
      [held(grant!)],
      [{ ...replayed, version: 2 }, current],
    )
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(error).toHaveBeenCalledOnce()
  })
})

describe('changePassword', () => {
  it('replaces the keys we log in with, rewraps our own wallets and reseals our known users under them', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const claim = held(claimWallet(WALLET))
    const key = getDomainKey(WALLET)
    const entry = known(await acceptGreeting(peer.link))

    const rekeyed = await changePassword(
      PASSWORD,
      NEW_PASSWORD,
      [claim],
      [entry],
    )

    const [sent] = server.replaced
    expect(sent!.grants).toHaveLength(1)
    expect(
      await decode(syncTables.known_user, sent!.knownUsers[0]!),
    ).toMatchObject({ id: entry.id, nickname: 'Heron' })
    expect(rekeyed.knownUsers[0]!.opTime > entry.opTime).toBe(true)

    await logout()
    await expect(login(USERNAME, PASSWORD)).rejects.toThrow()
    await login(USERNAME, NEW_PASSWORD)
    await unwrapHeldGrants(rekeyed.grants, rekeyed.knownUsers)
    // rotating the domain keys is carried out separatly by the caller. not tested here
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('refuses a wrong current password without reaching the server', async () => {
    await signup(USERNAME, PASSWORD)

    await expect(changePassword('wrong', NEW_PASSWORD, [], [])).rejects.toThrow(
      /Wrong password/,
    )
    expect(server.replaced).toHaveLength(0)
  })
})
