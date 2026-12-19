import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest'
import { watch } from 'vue'
import type {
  ImportTemplate,
  SeenTip,
  KeySource,
  KnownUser,
  WalletGrant,
} from '../db/schema'
import { decode } from '../sync/codec'
import { syncTables } from '../sync/registry'
import { fromBase64 } from '../utils'
import { APIError, ErrCode, type users } from './client'
import { NetworkError } from './errors'
import { accountSuite, resolveAccountSuite } from './crypto/account'
import { decodeGreeting, encodeGreeting } from './crypto/greeting'
import {
  grantMessage,
  grantSuite,
  wrapDomainKey,
  type SignedGrant,
} from './crypto/grant'
import {
  acceptGreeting,
  accountDeleted,
  attachLocalData,
  authenticatedFetch,
  checkPeer,
  checkSession,
  changePassword,
  deleteAndSwitchToOffline,
  claimWallet,
  discardUntrusted,
  endRefusedSession,
  endSession,
  greetingLink,
  issuedFor,
  KeysChangedError,
  lockedSession,
  loggedOutElsewhere,
  login,
  logout,
  nextAccountKeys,
  onStorage,
  PeerCheck,
  rewrapGrants,
  session,
  shareWallet,
  signup,
  unlock,
  unloadLosesChanges,
  type VerifiedPeer,
} from './session'
import {
  forgetDomainKey,
  getDomainKey,
  getUserKey,
  latestPeers,
  setRotatingKey,
  unverifiedIssuer,
  unwrapHeldGrants,
} from './keyring'
import { saveHomeSnapshot } from './homeSnapshot'
import { followSubscription } from './subscription'
import { recordFirstData, syncReminderDue } from './syncReminder'
import { PRG, SCRYPT } from './crypto/primitives'
import { MAX_CLOCK_SKEW } from './shared'
import { DateTime, Duration } from 'luxon'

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

// fake of the phone's secure storage. Its items survive a module reload, like the real ones
const deviceItems = vi.hoisted(() => new Map<string, string>())
vi.mock('@aparajita/capacitor-secure-storage', () => ({
  SecureStorage: {
    get: async (key: string) => {
      const item = deviceItems.get(key)
      return item === undefined ? null : JSON.parse(item)
    },
    set: async (key: string, value: unknown) => {
      deviceItems.set(key, JSON.stringify(value))
    },
    remove: async (key: string) => deviceItems.delete(key),
  },
}))

vi.mock('./getRequestClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./getRequestClient')>()),
  default: () => server.client,
}))

// scrypt at its real cost takes about 300 ms per call, and these tests call it many times
// crypto.test.ts covers the real parameters
vi.mock('@noble/hashes/scrypt.js', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@noble/hashes/scrypt.js')>()
  return {
    ...actual,
    scrypt: (...[password, salt, options]: Parameters<typeof actual.scrypt>) =>
      actual.scrypt(password, salt, { ...options, N: 2 ** 10 }),
  }
})

type Account = users.SignupParams & { userId: string }

/**
 * Create a fake of backend/users and backend/sessions. A login needs the authentication key registered at signup
 */
function fakeServer() {
  const accounts = new Map<string, Account>()
  // token to user id
  const tokens = new Map<string, string>()
  const replaced: users.ReplaceKeysParams[] = []
  let failure: unknown
  // how many payment streams were opened, and who waits for that count to grow
  let streamsOpened = 0
  const streamWaiters = new Set<() => void>()

  function issue(userId: string) {
    const token = crypto.randomUUID()
    tokens.set(token, userId)
    return { token, userId }
  }

  function reach() {
    if (failure) {
      throw failure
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
        async signup(params: users.SignupParams) {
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
            throw new APIError(404, {
              code: ErrCode.NotFound,
              message: 'user not found',
              details: { i18n: 'userNotFound' },
            })
          }
          return {
            encryptionPublicKey: account.encryptionPublicKey,
            signingPublicKey: account.signingPublicKey,
            encryptionPublicKeySignature: account.encryptionPublicKeySignature,
            cipherSuite: account.cipherSuite,
          }
        },
        // closes at once without a message, as the server does when the handshake is refused or the session has ended
        async watchCurrent() {
          reach()
          streamsOpened++
          for (const waiter of streamWaiters) {
            waiter()
          }
          return {
            close() {},
            async *[Symbol.asyncIterator]() {},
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
        async getCurrentSession() {
          reach()
          const userId = caller()
          if (!userId) {
            throw new APIError(401, {
              code: ErrCode.Unauthenticated,
              message: 'invalid or expired session',
            })
          }
          return { userId }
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
      failure = new NetworkError(new TypeError('Failed to fetch'))
    },
    /**
     * Resolves once `count` payment streams were opened in all
     */
    async untilStreamsOpened(count: number) {
      while (streamsOpened < count) {
        await new Promise<void>((resolve) => {
          const waiter = () => {
            streamWaiters.delete(waiter)
            resolve()
          }
          streamWaiters.add(waiter)
        })
      }
    },
    /**
     * Answer every call with `error` from now on
     */
    failWith: (error: unknown) => {
      failure = error
    },
  }
}

let server: ReturnType<typeof fakeServer>
let local: {
  pending: number
  revoked: number
  unflushed: boolean
  clear: Mock<() => Promise<void>>
  detachFromAccount: Mock<() => Promise<void>>
}

const USERNAME = 'brave-otter-42'
const PASSWORD = 'correct horse battery staple'
const NEW_PASSWORD = 'staple battery horse correct'
const PEER_USERNAME = 'quiet-heron-7'
const WALLET = '22222222-2222-4222-8222-222222222222'

// a grant as stored in the local database after sync
function held(
  grant: SignedGrant,
  overrides: Partial<WalletGrant> = {},
): WalletGrant {
  return {
    id: crypto.randomUUID(),
    ...grant,
    opTime: new Date(),
    deleted: false,
    ...overrides,
  }
}

const NO_ROWS = {
  grants: [],
  knownUsers: [],
  importTemplates: [],
  seenTips: [],
}

// a known-users entry as stored in the local database
function known(peer: VerifiedPeer): KnownUser {
  return {
    id: crypto.randomUUID(),
    ...peer,
    opTime: new Date(),
    deleted: false,
  }
}

/**
 * Apply the key sources changed by `unwrapHeldGrants` over `sources`, like the engine stores them
 */
function recorded(sources: KeySource[], changed: KeySource[]): KeySource[] {
  const byWallet = new Map(sources.map((source) => [source.walletId, source]))
  for (const source of changed) {
    byWallet.set(source.walletId, source)
  }
  return [...byWallet.values()]
}

/**
 * Sign up as the peer, run `during` as them, then log out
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
  local = {
    pending: 0,
    revoked: 0,
    unflushed: false,
    clear: vi.fn(async () => {}),
    detachFromAccount: vi.fn(async () => {}),
  }
  attachLocalData({
    pending: () => local.pending,
    revoked: () => local.revoked,
    unflushed: () => local.unflushed,
    clear: local.clear,
    detachFromAccount: local.detachFromAccount,
  })
})

afterEach(async () => {
  await endSession()
  // the app resets them after telling the user
  loggedOutElsewhere.value = false
  accountDeleted.value = false
  storage.clear()
  vi.restoreAllMocks()
})

/**
 * How many items the account keeps in `localStorage`. The debug log outlives a session the server ended, so it can tell support why
 */
function accountItems(): number {
  return [...storage.keys()].filter(
    (key) => !key.startsWith('nt1:wallet:debugLog'),
  ).length
}

describe('logout', () => {
  it('clears the session, the keys, the server token, local data and the home list snapshot', async () => {
    await signup(USERNAME, PASSWORD)
    claimWallet(WALLET)
    saveHomeSnapshot('build', session.value!.userId, [])
    expect(session.value?.username).toBe(USERNAME)
    expect(accountItems()).toBe(2)

    await logout()

    expect(session.value).toBeNull()
    expect(accountItems()).toBe(0)
    expect(getUserKey()).toBeUndefined()
    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(server.tokens.size).toBe(0)
    expect(local.clear).toHaveBeenCalledOnce()
  })

  it('clears the device even when the server is unreachable', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await signup(USERNAME, PASSWORD)
    server.goOffline()

    await logout()

    expect(session.value).toBeNull()
    expect(accountItems()).toBe(0)
    expect(getUserKey()).toBeUndefined()
    expect(local.clear).toHaveBeenCalledOnce()
    expect(error).toHaveBeenCalled()
  })

  // the stored session lets the user try logging out again
  it('keeps the stored session but forgets the keys when clearing local data fails', async () => {
    await signup(USERNAME, PASSWORD)
    local.clear.mockRejectedValueOnce(new Error('worker gone'))

    await expect(logout()).rejects.toThrow(/worker gone/)

    expect(accountItems()).toBe(1)
    expect(session.value).toBeNull()
    expect(getUserKey()).toBeUndefined()
  })

  it('forgets the keys when another tab logs out', async () => {
    await signup(USERNAME, PASSWORD)
    claimWallet(WALLET)
    storage.clear()

    onStorage({ key: 'nt1:wallet:session', newValue: null })

    expect(session.value).toBeNull()
    expect(getUserKey()).toBeUndefined()
    expect(getDomainKey(WALLET)).toBeUndefined()
  })
})

describe('login', () => {
  // the fake server accepts only the registered authentication key
  // the unwrapHeldGrants tests cover the encryption and signing keys
  it('derives the same keys that signup registered', async () => {
    await signup(USERNAME, PASSWORD)
    const { userId } = session.value!
    const userKey = getUserKey()
    await logout()

    await login(USERNAME, PASSWORD)

    expect(session.value?.userId).toBe(userId)
    expect(getUserKey()).toEqual(userKey)
  })

  it('stores nothing after a wrong password', async () => {
    await signup(USERNAME, PASSWORD)
    await logout()

    await expect(login(USERNAME, 'wrong')).rejects.toThrow(/authentication key/)

    expect(session.value).toBeNull()
    expect(accountItems()).toBe(0)
    expect(getUserKey()).toBeUndefined()
  })

  it('refuses a salt of the wrong length from the server', async () => {
    await signup(USERNAME, PASSWORD)
    await logout()
    const account = server.accounts.get(USERNAME)!
    server.accounts.set(USERNAME, { ...account, salt: 'AAAA' })

    await expect(login(USERNAME, PASSWORD)).rejects.toThrow(/salt/)
    expect(session.value).toBeNull()
  })

  it('refuses an account suite given by the server that is not hybrid', async () => {
    await signup(USERNAME, PASSWORD)
    await logout()
    const account = server.accounts.get(USERNAME)!

    for (const cipherSuite of [
      'scrypt_hkdf-sha512_ml-kem1024_ml-dsa87-p521-concat',
      'scrypt_hkdf-sha512_p521_ml-dsa87-p521-concat',
      'scrypt_hkdf-sha512_ml-kem1024-p521-qsf_ml-dsa87',
      'scrypt_hkdf-sha512_ml-kem1024-p521-qsf_p521',
    ]) {
      server.accounts.set(USERNAME, { ...account, cipherSuite })
      await expect(login(USERNAME, PASSWORD)).rejects.toThrow(
        /Unsupported (KEM|signer) cipher suite/,
      )
      expect(session.value).toBeNull()
    }
  })

  it('restarts the sync reminder from the next data stored without an account', async () => {
    recordFirstData()
    const later = DateTime.now().plus({ years: 3 }).toMillis()
    expect(syncReminderDue(later)).toBe(true)

    await signup(USERNAME, PASSWORD)

    expect(syncReminderDue(later)).toBe(false)
  })

  it("clears local data when the user logging in differs from the stored session's user", async () => {
    await asPeer()
    await signup(USERNAME, PASSWORD)
    local.clear.mockClear()
    // a reload keeps only the stored session
    vi.resetModules()
    const reloaded = await import('./session')
    reloaded.attachLocalData({
      pending: () => 0,
      revoked: () => 0,
      unflushed: () => false,
      clear: local.clear,
      detachFromAccount: local.detachFromAccount,
    })

    await reloaded.login(PEER_USERNAME, PASSWORD)

    expect(local.clear).toHaveBeenCalledOnce()
  })
})

describe('unlock', () => {
  it('unlocks a stored session offline, with the right password only', async () => {
    await signup(USERNAME, PASSWORD)
    vi.resetModules()
    const reloaded = await import('./session')
    expect(reloaded.session.value).toBeNull()
    expect(reloaded.lockedSession.value?.username).toBe(USERNAME)
    server.goOffline()

    await expect(reloaded.unlock('wrong')).rejects.toMatchObject({
      i18n: 'wrongPassword',
    })
    expect(reloaded.session.value).toBeNull()

    await reloaded.unlock(PASSWORD)
    expect(reloaded.session.value?.username).toBe(USERNAME)
    // the keyring the reloaded session imported
    const reloadedKeys = await import('./keyring')
    expect(reloadedKeys.getUserKey()).toEqual(getUserKey())
  })

  it('refuses without a stored session', async () => {
    await expect(unlock(PASSWORD)).rejects.toThrow(/No session/)
  })

  it('locks a session again when another tab of the same browser changed the password', async () => {
    await signup(USERNAME, PASSWORD)
    vi.resetModules()
    // a second tab, with keys derived from the current password
    const other = await import('./session')
    await other.unlock(PASSWORD)
    other.claimWallet(WALLET)

    // the first tab changes the password and stores the new keys under the shared token
    await changePassword(PASSWORD, nextAccountKeys(NEW_PASSWORD), NO_ROWS)
    other.onStorage({
      key: 'nt1:wallet:session',
      newValue: storage.get('nt1:wallet:session')!,
    })

    expect(other.session.value).toBeNull()
    expect(other.lockedSession.value?.username).toBe(USERNAME)
    expect((await import('./keyring')).getDomainKey(WALLET)).toBeUndefined()
    await other.unlock(NEW_PASSWORD)
    expect(other.session.value?.username).toBe(USERNAME)
  })
})

describe('in the apps', () => {
  // vitest.config.ts makes import.meta.native read this global
  beforeEach(() => {
    vi.stubGlobal('nativeBuild', 'ios')
  })

  afterEach(() => {
    vi.stubGlobal('nativeBuild', undefined)
    deviceItems.clear()
  })

  /**
   * Start the app again after the system cleared the browser storage, then unlock like the app's plugin does
   */
  async function restartWithoutBrowserStorage() {
    storage.clear()
    vi.resetModules()
    const reloaded = await import('./session')
    await reloaded.restoreSession()
    await reloaded.unlockFromDevice()
    return reloaded
  }

  it('unlocks the session kept in the phone after the system cleared the browser storage', async () => {
    await signup(USERNAME, PASSWORD)
    const { token } = session.value!

    const reloaded = await restartWithoutBrowserStorage()

    expect(reloaded.session.value?.token).toBe(token)
    const reloadedKeys = await import('./keyring')
    expect(reloadedKeys.getUserKey()).toEqual(getUserKey())
    expect(storage.has('nt1:wallet:session')).toBe(true)
  })

  it('unlocks with the keys of the new password after a password change', async () => {
    await signup(USERNAME, PASSWORD)
    await changePassword(PASSWORD, nextAccountKeys(NEW_PASSWORD), NO_ROWS)

    const reloaded = await restartWithoutBrowserStorage()

    const reloadedKeys = await import('./keyring')
    expect(reloaded.session.value?.username).toBe(USERNAME)
    expect(reloadedKeys.getUserKey()).toEqual(getUserKey())
  })

  it('keeps a copy of the session in the phone once the app unlocked from it', async () => {
    await signup(USERNAME, PASSWORD)
    // installs older than the copy only hold the secret
    deviceItems.delete('nt1:wallet:session')
    vi.resetModules()
    await (await import('./session')).unlockFromDevice()

    const reloaded = await restartWithoutBrowserStorage()

    expect(reloaded.session.value?.username).toBe(USERNAME)
  })

  it('keeps the stored session when the phone fails to delete its copy at logout', async () => {
    await signup(USERNAME, PASSWORD)
    const { SecureStorage } =
      await import('@aparajita/capacitor-secure-storage')
    vi.spyOn(SecureStorage, 'remove').mockRejectedValueOnce(
      new Error('keychain locked'),
    )

    await expect(logout()).rejects.toThrow(/keychain locked/)

    expect(storage.has('nt1:wallet:session')).toBe(true)
    expect(session.value).toBeNull()
  })

  it('restores nothing after logout', async () => {
    await signup(USERNAME, PASSWORD)
    await logout()

    const reloaded = await restartWithoutBrowserStorage()

    expect(reloaded.lockedSession.value).toBeNull()
    expect(deviceItems.size).toBe(0)
  })
})

describe('authenticatedFetch', () => {
  it('ends the session when the server answers any request as unauthenticated', async () => {
    await signup(USERNAME, PASSWORD)
    const requested: string[] = []
    vi.stubGlobal('fetch', async (input: string) => {
      requested.push(input)
      return new Response(null, { status: 401 })
    })
    // the session ends in the background, so the refused request can still return
    const told = new Promise<void>((resolve) => {
      const stop = watch(loggedOutElsewhere, () => {
        stop()
        resolve()
      })
    })

    const response = await authenticatedFetch('/api/wallets')

    expect(requested).toEqual(['/api/wallets'])
    expect(response.status).toBe(401)
    await told
    expect(session.value).toBeNull()
    expect(accountItems()).toBe(0)
    expect(local.clear).toHaveBeenCalledOnce()
  })
})

describe('endRefusedSession', () => {
  it('ends the session once when two refused requests report it at the same time', async () => {
    await signup(USERNAME, PASSWORD)

    await Promise.all([endRefusedSession(), endRefusedSession()])

    expect(session.value).toBeNull()
    expect(loggedOutElsewhere.value).toBe(true)
    expect(local.clear).toHaveBeenCalledOnce()
  })

  it('keeps the wallets of a trusted device whose account no longer exists', async () => {
    await signup(USERNAME, PASSWORD)
    server.accounts.delete(USERNAME)

    await endRefusedSession()

    expect(local.detachFromAccount).toHaveBeenCalledOnce()
    expect(local.clear).not.toHaveBeenCalled()
    expect(session.value).toBeNull()
    expect(lockedSession.value).toBeNull()
    expect(accountItems()).toBe(0)
    expect(accountDeleted.value).toBe(true)
    expect(loggedOutElsewhere.value).toBe(false)
  })

  it('clears an untrusted device whose account no longer exists', async () => {
    await signup(USERNAME, PASSWORD, false) // not trusted
    server.accounts.delete(USERNAME)

    await endRefusedSession()

    expect(local.clear).toHaveBeenCalledOnce()
    expect(local.detachFromAccount).not.toHaveBeenCalled()
    expect(session.value).toBeNull()
  })

  it.each([
    [
      'a proxy answers 404 in its place',
      new APIError(404, { code: ErrCode.NotFound, message: 'Not Found' }),
    ],
    [
      'it cannot be reached',
      new NetworkError(new TypeError('Failed to fetch')),
    ],
  ])(
    'keeps the session and the local data while the server cannot say whether the account exists, such as when %s',
    async (_, error) => {
      await signup(USERNAME, PASSWORD)
      server.failWith(error)

      await endRefusedSession()

      expect(session.value?.username).toBe(USERNAME)
      expect(local.clear).not.toHaveBeenCalled()
      expect(local.detachFromAccount).not.toHaveBeenCalled()
      expect(loggedOutElsewhere.value).toBe(false)
    },
  )
})

describe('deleteAndSwitchToOffline', () => {
  it('switches once, without telling the user their account was deleted, when the deletion ends the session meanwhile', async () => {
    await signup(USERNAME, PASSWORD)

    await deleteAndSwitchToOffline(async () => {
      server.accounts.delete(USERNAME)
      // like the sync stream the deletion ends
      await endRefusedSession()
    })

    expect(local.detachFromAccount).toHaveBeenCalledOnce()
    expect(accountDeleted.value).toBe(false)
    expect(session.value).toBeNull()
  })
})

describe('checkSession', () => {
  it('forgets a locked session the server refuses, without its keys being derived', async () => {
    await signup(USERNAME, PASSWORD)
    vi.resetModules()
    const reloaded = await import('./session')
    reloaded.attachLocalData({
      pending: () => 0,
      revoked: () => 0,
      unflushed: () => false,
      clear: local.clear,
      detachFromAccount: local.detachFromAccount,
    })
    expect(reloaded.lockedSession.value?.username).toBe(USERNAME)
    // another device ended the session by replacing the account keys
    // the reloaded session checks against the reloaded client module's error class
    const { APIError: ReloadedAPIError } = await import('./client')
    server.failWith(
      new ReloadedAPIError(401, {
        code: ErrCode.Unauthenticated,
        message: 'invalid or expired session',
      }),
    )
    // the account still exists
    vi.spyOn(server.client.users, 'getPublishedKeys').mockResolvedValue(
      server.accounts.get(USERNAME)!,
    )

    await expect(reloaded.checkSession()).resolves.toBe(false)

    expect(reloaded.lockedSession.value).toBeNull()
    expect(reloaded.loggedOutElsewhere.value).toBe(true)
    expect(accountItems()).toBe(0)
    expect(local.clear).toHaveBeenCalledOnce()
  })

  it('keeps a session whose server cannot be reached, so an offline device can still work', async () => {
    await signup(USERNAME, PASSWORD)
    server.goOffline()

    await expect(checkSession()).resolves.toBe(true)

    expect(session.value?.username).toBe(USERNAME)
    expect(loggedOutElsewhere.value).toBe(false)
  })
})

describe('followSubscription', () => {
  it('logs the user out when the payment stream closes because the session has ended', async () => {
    await signup(USERNAME, PASSWORD)
    // another device ended the session
    server.tokens.clear()

    const stop = followSubscription(session.value!.userId)
    await new Promise<void>((resolve) => {
      const stopWatching = watch(loggedOutElsewhere, (value) => {
        if (value) {
          stopWatching()
          resolve()
        }
      })
    })
    stop()

    expect(session.value).toBeNull()
  })

  it('keeps the session and opens the payment stream again when it closes while the session is valid', async () => {
    await signup(USERNAME, PASSWORD)

    const stop = followSubscription(session.value!.userId)
    await server.untilStreamsOpened(2)
    stop()

    expect(session.value?.username).toBe(USERNAME)
  })
})

describe('discardUntrusted', () => {
  it('logs out an untrusted session and clears its local data', async () => {
    await signup(USERNAME, PASSWORD, false) // not trusted
    vi.resetModules()
    const reloaded = await import('./session')
    reloaded.attachLocalData({
      pending: () => 0,
      revoked: () => 0,
      unflushed: () => false,
      clear: local.clear,
      detachFromAccount: local.detachFromAccount,
    })

    await reloaded.discardUntrusted()

    expect(accountItems()).toBe(0)
    expect(server.tokens.size).toBe(0)
    expect(local.clear).toHaveBeenCalledOnce()
  })

  it('keeps a trusted session', async () => {
    await signup(USERNAME, PASSWORD)

    await discardUntrusted()

    expect(session.value?.username).toBe(USERNAME)
  })
})

describe('unloadLosesChanges', () => {
  it('is true for a stored revoked wallet on an untrusted device only', async () => {
    await signup(USERNAME, PASSWORD, false) // not trusted
    expect(unloadLosesChanges()).toBe(false)

    local.revoked = 1
    expect(unloadLosesChanges()).toBe(true)

    await logout()
    await signup(USERNAME, PASSWORD)
    expect(unloadLosesChanges()).toBe(false)
  })

  it('is true for changes still waiting to upload', async () => {
    await signup(USERNAME, PASSWORD, false) // not trusted
    local.pending = 3

    expect(unloadLosesChanges()).toBe(true)
  })

  it('is true for unflushed writes on a trusted device too', async () => {
    await signup(USERNAME, PASSWORD) // trusted
    expect(unloadLosesChanges()).toBe(false)

    local.unflushed = true

    expect(unloadLosesChanges()).toBe(true)
  })

  it('is true for unflushed writes without a session', async () => {
    local.unflushed = true

    expect(unloadLosesChanges()).toBe(true)
  })
})

describe('signup', () => {
  it("publishes an encryption key signed by the account's signing key", async () => {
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
  it('signs a write grant to the user with the published signing key', async () => {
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

describe('acceptGreeting', () => {
  it('records the keys the server publishes for the user the link introduces', async () => {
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

  it("refuses when the link doesn't match the published keys", async () => {
    const peer = await asPeer()
    const impostor = await signup('sly-fox-1', PASSWORD).then(() => {
      const {
        encryptionPublicKey,
        signingPublicKey,
        encryptionPublicKeySignature,
      } = server.accounts.get('sly-fox-1')!
      return {
        encryptionPublicKey,
        signingPublicKey,
        encryptionPublicKeySignature,
      }
    })
    await logout()
    await signup(USERNAME, PASSWORD)

    // the link was altered
    const altered = encodeGreeting({
      ...decodeGreeting(peer.link),
      nickname: 'Fox',
    })
    await expect(acceptGreeting(altered)).rejects.toMatchObject({
      i18n: 'greetingKeysMismatch',
    })

    // the server publishes the peer's keys under another account suite
    const account = server.accounts.get(PEER_USERNAME)!
    const { pbkdf, crypt, sign } = resolveAccountSuite(account.cipherSuite)
    server.accounts.set(PEER_USERNAME, {
      ...account,
      cipherSuite: accountSuite(pbkdf, SCRYPT, crypt, sign).cipherSuite,
    })
    await expect(acceptGreeting(peer.link)).rejects.toMatchObject({
      i18n: 'greetingKeysMismatch',
    })

    // the server publishes another account's keys for the peer
    server.accounts.set(PEER_USERNAME, { ...account, ...impostor })
    await expect(acceptGreeting(peer.link)).rejects.toMatchObject({
      i18n: 'greetingKeysMismatch',
    })
  })

  it('refuses a published encryption key that the published signing key did not sign', async () => {
    const peer = await asPeer()
    await signup('sly-fox-1', PASSWORD)
    const { encryptionPublicKey } = server.accounts.get('sly-fox-1')!
    await logout()
    await signup(USERNAME, PASSWORD)
    const account = server.accounts.get(PEER_USERNAME)!
    server.accounts.set(PEER_USERNAME, { ...account, encryptionPublicKey })

    await expect(acceptGreeting(peer.link)).rejects.toMatchObject({
      i18n: 'publishedKeysInvalid',
    })
  })

  it('refuses a link that introduces the current user', async () => {
    await signup(USERNAME, PASSWORD)

    await expect(acceptGreeting(greetingLink('Me'))).rejects.toMatchObject({
      i18n: 'greetingIntroducesYou',
    })
  })

  it("gives an entry the version after the peer's highest one, deleted entries included", async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)

    const first = known(await acceptGreeting(peer.link))
    expect(first.version).toBe(1)

    const replaced = await acceptGreeting(peer.link, undefined, [
      first,
      { ...first, id: crypto.randomUUID(), version: 3, deleted: true },
      // another user's entry. Its version doesn't count
      { ...first, userId: crypto.randomUUID(), version: 7 },
    ])
    expect(replaced.version).toBe(4)
  })
})

describe('latestPeers', () => {
  it('treats a peer as unknown when their highest version is deleted', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const first = known(await acceptGreeting(peer.link))
    const replaced = {
      ...first,
      id: crypto.randomUUID(),
      version: 2,
      deleted: true,
    }

    expect(latestPeers([first, replaced]).has(peer.userId)).toBe(false)
    expect(latestPeers([first]).get(peer.userId)).toEqual(first)
  })
})

describe('checkPeer', () => {
  async function entry() {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    return known(await acceptGreeting(peer.link))
  }

  it('confirms a peer whose published keys are still the ones they were verified with', async () => {
    expect(await checkPeer(await entry())).toBe(PeerCheck.VERIFIED)
  })

  it('reports a peer whose published keys changed', async () => {
    const peer = await entry()

    expect(
      await checkPeer({ ...peer, signingPublicKey: new Uint8Array(8) }),
    ).toBe(PeerCheck.CHANGED)
    expect(await checkPeer({ ...peer, accountSuite: 'other' })).toBe(
      PeerCheck.CHANGED,
    )
  })

  it('reports a peer whose keys it could not ask the server for', async () => {
    const peer = await entry()
    server.goOffline()

    expect(await checkPeer(peer)).toBe(PeerCheck.UNREACHABLE)
  })

  it('reports a peer whose keys the server failed to answer for', async () => {
    const peer = await entry()
    server.failWith(
      new APIError(503, { code: ErrCode.Unavailable, message: 'down' }),
    )

    expect(await checkPeer(peer)).toBe(PeerCheck.UNREACHABLE)

    server.failWith(
      new APIError(500, { code: ErrCode.Internal, message: 'broken' }),
    )

    expect(await checkPeer(peer)).toBe(PeerCheck.UNREACHABLE)
  })

  it('reports a peer as changed when the server denies their keys', async () => {
    const peer = await entry()
    server.failWith(
      new APIError(404, { code: ErrCode.NotFound, message: 'user not found' }),
    )

    expect(await checkPeer(peer)).toBe(PeerCheck.CHANGED)
  })
})

describe('sharing', () => {
  it('opens a shared grant only once the recipient has verified the owner', async () => {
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
    // no known-users entry for the peer yet
    await unwrapHeldGrants([held(grant!)], [])
    expect(getDomainKey(WALLET)).toBeUndefined()

    expect(error).toHaveBeenCalledOnce()

    await unwrapHeldGrants(
      [held(grant!)],
      [known(await acceptGreeting(peer.link))],
    )
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('marks a wallet shared by someone not verified yet with their user id, until they are verified', async () => {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    let grant: SignedGrant | undefined
    const peer = await asPeer(async () => {
      grant = await shareWallet(
        held(claimWallet(WALLET)),
        known(await acceptGreeting(ours)),
        'read',
      )
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await login(USERNAME, PASSWORD)

    await unwrapHeldGrants([held(grant!)], [])
    expect(unverifiedIssuer(WALLET)).toBe(peer.userId)

    await unwrapHeldGrants(
      [held(grant!)],
      [known(await acceptGreeting(peer.link))],
    )
    expect(unverifiedIssuer(WALLET)).toBeUndefined()
  })

  it("refuses a peer whose entry no longer matches the peer's published keys", async () => {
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

  it('refuses to share a wallet another user owns', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET), { grantedBy: peer.userId })

    await expect(
      shareWallet(own, known(await acceptGreeting(peer.link)), 'read'),
    ).rejects.toThrow(/Only the owner/)
  })

  it('dates a reissued grant after the one it replaces, even when the device clock is behind', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const entry = known(await acceptGreeting(peer.link))
    const existing = held(await shareWallet(own, entry, 'read'), {
      grantedAt: DateTime.utc().plus({ hours: 1 }).toJSDate(),
    })

    const again = await shareWallet(own, entry, 'write', existing)

    expect(again.grantedAt > existing.grantedAt).toBe(true)
  })

  it("tells whether a grant was issued for the peer's current signing key", async () => {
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
  it('rewraps the new key for the owner and each confirmed peer, and drops a peer whose keys changed', async () => {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    const stranger = await asPeer()
    await signup('sly-fox-1', PASSWORD)
    const foxLink = greetingLink('Fox')
    await logout()

    // Heron owns the wallet and shares it with Otter and Fox
    await login(PEER_USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const toOtter = known(await acceptGreeting(ours))
    const toFox = known(await acceptGreeting(foxLink))
    const shared = [
      own,
      held(await shareWallet(own, toOtter, 'write')),
      held(await shareWallet(own, toFox, 'read')),
    ]
    // Fox's published keys changed since Heron verified them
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
    const rewrapped = await rewrapGrants(
      WALLET,
      shared,
      [toOtter, toFox],
      [
        { id: shared[1]!.id, userId: toOtter.userId, accessLevel: 'write' },
        { id: shared[2]!.id, userId: toFox.userId, accessLevel: 'read' },
      ],
    )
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

describe('rewrapGrants with a confirmed list', () => {
  /**
   * Share Heron's wallet with Otter and Fox, log in as Heron and set a new rotation key
   */
  async function sharedTwice() {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    await signup('sly-fox-1', PASSWORD)
    const foxLink = greetingLink('Fox')
    await logout()
    await signup(PEER_USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const toOtter = known(await acceptGreeting(ours))
    const toFox = known(await acceptGreeting(foxLink))
    const otter = held(await shareWallet(own, toOtter, 'write'))
    const fox = held(await shareWallet(own, toFox, 'read'))
    setRotatingKey(WALLET, PRG(32))
    return { own, otter, fox, peers: [toOtter, toFox] }
  }

  it('rewraps for the confirmed user even when the server swapped the grantee', async () => {
    const { own, otter, fox, peers } = await sharedTwice()
    // the server serves Otter's grant with Fox as its grantee, and Fox was not confirmed
    const swapped = { ...otter, userId: fox.userId }

    const rewrapped = await rewrapGrants(WALLET, [own, swapped, fox], peers, [
      { id: otter.id, userId: otter.userId, accessLevel: 'write' },
    ])

    const live = rewrapped.filter((g) => !g.deleted && g.userId !== own.userId)
    expect(live.map((g) => [g.id, g.userId])).toEqual([
      [otter.id, otter.userId],
    ])
    expect(rewrapped.find((g) => g.id === fox.id)?.deleted).toBe(true)
  })

  it('regrants the new key to a confirmed user whose grant was deleted', async () => {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    const heron = await asPeer()
    await login(PEER_USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const toOtter = known(await acceptGreeting(ours))
    // the server empties the signature of a deleted grant
    const deleted = held(await shareWallet(own, toOtter, 'read'), {
      deleted: true,
      signature: new Uint8Array(),
    })
    const DOM_KEY_W = PRG(32)
    setRotatingKey(WALLET, DOM_KEY_W)

    const rewrapped = await rewrapGrants(
      WALLET,
      [own, deleted],
      [toOtter],
      [{ id: deleted.id, userId: toOtter.userId, accessLevel: 'write' }],
    )

    const regranted = rewrapped.find((g) => g.id === deleted.id)!
    expect(regranted).toMatchObject({ deleted: false, accessLevel: 'write' })
    await logout()
    await login(USERNAME, PASSWORD)
    await unwrapHeldGrants(
      [regranted],
      [known(await acceptGreeting(heron.link))],
    )
    expect(getDomainKey(WALLET)).toEqual(DOM_KEY_W)
  })

  it("rewraps the owner's grant with write access, whatever access level the server sent", async () => {
    const { own, peers } = await sharedTwice()

    const [rewrapped] = await rewrapGrants(
      WALLET,
      [{ ...own, accessLevel: 'read' }],
      peers,
      [],
    )

    expect(rewrapped).toMatchObject({ id: own.id, accessLevel: 'write' })
  })

  it('dates each rewrapped grant after the one it replaces', async () => {
    const { own, otter, peers } = await sharedTwice()

    const rewrapped = await rewrapGrants(WALLET, [own, otter], peers, [
      { id: otter.id, userId: otter.userId, accessLevel: 'write' },
    ])

    for (const grant of rewrapped) {
      const before = [own, otter].find((g) => g.id === grant.id)!
      expect(grant.grantedAt > before.grantedAt).toBe(true)
    }
  })
})

describe('unwrapHeldGrants', () => {
  it('recovers the key of a wallet claimed in an earlier session', async () => {
    await signup(USERNAME, PASSWORD)
    const claim = claimWallet(WALLET)
    const key = getDomainKey(WALLET)
    await logout()
    await login(USERNAME, PASSWORD)
    expect(getDomainKey(WALLET)).toBeUndefined()

    await unwrapHeldGrants([held(claim)], [])

    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('refuses an altered grant and a grant from an unknown issuer', async () => {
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

  it('forgets the key when its grant is deleted', async () => {
    await signup(USERNAME, PASSWORD)

    await unwrapHeldGrants([held(claimWallet(WALLET), { deleted: true })], [])

    expect(getDomainKey(WALLET)).toBeUndefined()
  })

  it("checks a peer's grant against the peer's highest-version entry, whatever its date", async () => {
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
    // a replayed entry for another key, dated later but with a lower version
    const replayed: KnownUser = {
      ...current,
      id: crypto.randomUUID(),
      signingPublicKey: new Uint8Array(8),
      verifiedAt: DateTime.utc().plus({ minutes: 1 }).toJSDate(),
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

describe('unwrapHeldGrants with recorded key sources', () => {
  /**
   * Share Heron's wallet with Otter three times, under `K1`, `K2` and `K3`
   *
   * `K2` rotates the first grant. `K3` is a new grant. Otter is logged in and has verified Heron
   */
  async function sharedAndRotated() {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    let first: WalletGrant | undefined
    let second: WalletGrant | undefined
    let third: WalletGrant | undefined
    let K1: Uint8Array | undefined
    const K2 = PRG(32)
    const K3 = PRG(32)
    const peer = await asPeer(async () => {
      const own = held(claimWallet(WALLET))
      K1 = getDomainKey(WALLET)
      const entry = known(await acceptGreeting(ours))
      first = held(await shareWallet(own, entry, 'read'))
      setRotatingKey(WALLET, K2)
      second = held(await shareWallet(own, entry, 'read', first), {
        id: first.id,
      })
      setRotatingKey(WALLET, K3)
      // a new row id, like when Heron shares the wallet again after Otter left it
      third = held(await shareWallet(own, entry, 'read', second))
      setRotatingKey(WALLET)
    })
    await login(USERNAME, PASSWORD)
    const peers = [known(await acceptGreeting(peer.link))]
    return {
      first: first!,
      second: second!,
      third: third!,
      K1: K1!,
      K2,
      K3,
      peers,
    }
  }

  // the server replays an old grant with a newer opTime, so last-write-wins stores it
  const replayed = (grant: WalletGrant) => ({
    ...grant,
    opTime: DateTime.utc().plus({ seconds: 1 }).toJSDate(),
  })

  it('keeps the newer key when the server replays an older grant', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, second, K2, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([second], peers)

    await unwrapHeldGrants([replayed(first)], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(K2)
  })

  it('keeps the newer key after a restart when the server replays an older grant', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, second, K2, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([second], peers)
    await logout()
    await login(USERNAME, PASSWORD)

    await unwrapHeldGrants([replayed(first)], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(K2)
  })

  it('forgets the key and refuses a replayed older grant once the recorded grant is deleted', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, second, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([second], peers)

    const dropped = await unwrapHeldGrants(
      [
        {
          ...second,
          deleted: true,
          opTime: DateTime.utc().plus({ seconds: 1 }).toJSDate(),
        },
      ],
      peers,
      sources,
    )
    expect(getDomainKey(WALLET)).toBeUndefined()

    await unwrapHeldGrants([replayed(first)], peers, recorded(sources, dropped))
    expect(getDomainKey(WALLET)).toBeUndefined()
  })

  it('forgets the key when the issuer of the recorded grant is no longer a known user', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { second, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([second], peers)

    await unwrapHeldGrants([second], [], sources)

    expect(getDomainKey(WALLET)).toBeUndefined()
  })

  // the grant after Heron signed it again with keys Otter hasn't verified, like after a password change
  const reissued = (grant: WalletGrant) => ({
    ...grant,
    signature: grant.signature.map((byte, i) => (i === 0 ? byte ^ 1 : byte)),
  })

  // the grant after Otter changed their password. Otter no longer holds the keys it was wrapped and signed for
  const wrappedToOldKeys = (grant: WalletGrant) => ({
    ...reissued(grant),
    encDomainKey: grant.encDomainKey.map((byte, i) =>
      i === 0 ? byte ^ 1 : byte,
    ),
  })

  it('keeps the old key and marks the wallet when its owner reissues the grant under keys not verified yet', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, second, K1, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([first], peers)

    await unwrapHeldGrants([reissued(second)], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(K1)
    expect(unverifiedIssuer(WALLET)).toBe(peers[0]!.userId)
  })

  it("does not mark a wallet the user owns when a peer's newer grant on it fails its signature check", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { second, peers } = await sharedAndRotated()
    const own = held(claimWallet(WALLET))

    await unwrapHeldGrants(
      [
        own,
        {
          ...reissued(second),
          grantedAt: DateTime.utc().plus({ minutes: 1 }).toJSDate(),
        },
      ],
      peers,
    )

    expect(unverifiedIssuer(WALLET)).toBeUndefined()
  })

  it('forgets every mark on logout', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, second, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([first], peers)
    await unwrapHeldGrants([reissued(second)], peers, sources)

    await logout()

    expect(unverifiedIssuer(WALLET)).toBeUndefined()
  })

  it('marks a wallet without a key when its only grant unwraps but fails its signature check', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { second, peers } = await sharedAndRotated()

    await unwrapHeldGrants([reissued(second)], peers)

    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(unverifiedIssuer(WALLET)).toBe(peers[0]!.userId)
  })

  it('does not mark a wallet whose only grant no longer unwraps', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { second, peers } = await sharedAndRotated()

    await unwrapHeldGrants([wrappedToOldKeys(second)], peers)

    expect(getDomainKey(WALLET)).toBeUndefined()
    expect(unverifiedIssuer(WALLET)).toBeUndefined()
  })

  it('does not mark a wallet when the server replays an older grant that fails its signature check', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, second, K2, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([second], peers)

    await unwrapHeldGrants([replayed(reissued(first))], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(K2)
    expect(unverifiedIssuer(WALLET)).toBeUndefined()
  })

  it('clears the mark and takes the new key once the newer grant opens', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, second, third, K3, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([first], peers)
    await unwrapHeldGrants([reissued(second)], peers, sources)

    await unwrapHeldGrants([reissued(second), third], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(K3)
    expect(unverifiedIssuer(WALLET)).toBeUndefined()
  })

  it('records a newer grant as the only source once the recorded one is deleted', async () => {
    const { second, third, K3, peers } = await sharedAndRotated()
    const sources = await unwrapHeldGrants([second], peers)

    const changed = await unwrapHeldGrants(
      [{ ...second, deleted: true }, third],
      peers,
      sources,
    )

    expect(changed.map((source) => [source.walletId, source.grantId])).toEqual([
      [WALLET, third.id],
    ])
    expect(getDomainKey(WALLET)).toEqual(K3)
  })

  /**
   * Create a grant from Heron on a wallet id Otter created. Otter is logged in and has verified Heron
   */
  async function intruded() {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    let intruding: WalletGrant | undefined
    const peer = await asPeer(async () => {
      const own = held(claimWallet(WALLET))
      intruding = held(
        await shareWallet(own, known(await acceptGreeting(ours)), 'write'),
      )
    })
    await login(USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const key = getDomainKey(WALLET)
    const peers = [known(await acceptGreeting(peer.link))]
    return { own, intruding: intruding!, key, peers }
  }

  it("refuses a verified peer's grant for a wallet the user created", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { own, intruding, key, peers } = await intruded()
    const sources = await unwrapHeldGrants([own], peers)

    await unwrapHeldGrants([intruding], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it("lets the user's own grant rule out a peer's grant even when the user's grant fails verification", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { own, intruding, peers } = await intruded()
    // a restart, so no key source is recorded yet
    await logout()
    await login(USERNAME, PASSWORD)

    await unwrapHeldGrants([{ ...own, accessLevel: 'read' }, intruding], peers)

    expect(getDomainKey(WALLET)).toBeUndefined()
  })

  it('refuses a grant whose wrapped key the server replaced', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await signup(USERNAME, PASSWORD)
    const own = held(claimWallet(WALLET))
    const account = server.accounts.get(USERNAME)!
    const forged = {
      ...own,
      ...wrapDomainKey(
        PRG(32),
        WALLET,
        fromBase64(account.encryptionPublicKey),
        grantSuite(resolveAccountSuite(account.cipherSuite).crypt),
      ),
    }
    await logout()
    await login(USERNAME, PASSWORD)

    await unwrapHeldGrants([forged], [])

    expect(getDomainKey(WALLET)).toBeUndefined()
  })
})

describe('unwrapHeldGrants with a grant dated ahead', () => {
  /**
   * Share Heron's wallet with Otter under `K1`, `K2` and `K3`
   *
   * `K2` is in a grant dated `ahead` ms in the future. `K3` comes from a device with a correct clock. Otter is logged in and has verified Heron
   */
  async function sharedDatedAhead(ahead: number) {
    await signup(USERNAME, PASSWORD)
    const ours = greetingLink('Otter')
    await logout()
    let first: WalletGrant | undefined
    let dated: WalletGrant | undefined
    let third: WalletGrant | undefined
    let K1: Uint8Array | undefined
    const K2 = PRG(32)
    const K3 = PRG(32)
    const peer = await asPeer(async () => {
      const own = held(claimWallet(WALLET))
      K1 = getDomainKey(WALLET)
      const entry = known(await acceptGreeting(ours))
      first = held(await shareWallet(own, entry, 'read'))
      // a rewrap is dated one millisecond after the grant it replaces
      // so this simulates a device whose clock runs `ahead` ms fast
      setRotatingKey(WALLET, K2)
      dated = held(
        await shareWallet(own, entry, 'read', {
          ...first,
          grantedAt: new Date(Date.now() + ahead),
        }),
        { id: first.id },
      )
      setRotatingKey(WALLET, K3)
      third = held(await shareWallet(own, entry, 'read', first), {
        id: first.id,
      })
      setRotatingKey(WALLET)
    })
    await login(USERNAME, PASSWORD)
    const peers = [known(await acceptGreeting(peer.link))]
    return {
      first: first!,
      dated: dated!,
      third: third!,
      K1: K1!,
      K2,
      K3,
      peers,
    }
  }

  it('refuses a grant dated further ahead than the clock allows', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, dated, K1, peers } = await sharedDatedAhead(
      MAX_CLOCK_SKEW + Duration.fromObject({ minutes: 1 }).toMillis(),
    )
    const sources = await unwrapHeldGrants([first], peers)

    const changed = await unwrapHeldGrants([dated], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(K1)
    expect(changed).toEqual([])
  })

  it('accepts a grant dated ahead within the allowance', async () => {
    const { first, dated, K2, peers } = await sharedDatedAhead(
      MAX_CLOCK_SKEW - Duration.fromObject({ minutes: 1 }).toMillis(),
    )
    const sources = await unwrapHeldGrants([first], peers)

    await unwrapHeldGrants([dated], peers, sources)

    expect(getDomainKey(WALLET)).toEqual(K2)
  })

  it('accepts the next valid grant after refusing one', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const { first, dated, third, K3, peers } = await sharedDatedAhead(
      MAX_CLOCK_SKEW + Duration.fromObject({ minutes: 1 }).toMillis(),
    )
    const sources = await unwrapHeldGrants([first], peers)
    const refused = await unwrapHeldGrants([dated], peers, sources)

    await unwrapHeldGrants([third], peers, recorded(sources, refused))

    expect(getDomainKey(WALLET)).toEqual(K3)
  })
})

describe('changePassword', () => {
  it('moves the login, the owned wallets and the known users to keys from the new password', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const claim = held(claimWallet(WALLET))
    const key = getDomainKey(WALLET)
    const entry = known(await acceptGreeting(peer.link))

    const rekeyed = await changePassword(
      PASSWORD,
      nextAccountKeys(NEW_PASSWORD),
      { ...NO_ROWS, grants: [claim], knownUsers: [entry] },
    )

    const [sent] = server.replaced
    expect(sent!.grants).toHaveLength(1)
    expect(
      await decode(syncTables.known_users, sent!.knownUsers[0]!),
    ).toMatchObject({ id: entry.id, nickname: 'Heron' })
    expect(rekeyed.knownUsers[0]!.opTime > entry.opTime).toBe(true)

    await logout()
    await expect(login(USERNAME, PASSWORD)).rejects.toThrow()
    await login(USERNAME, NEW_PASSWORD)
    await unwrapHeldGrants(rekeyed.grants, rekeyed.knownUsers)
    // changing the password keeps the domain key. Rotating it is a separate step
    expect(getDomainKey(WALLET)).toEqual(key)
  })

  it('moves the import templates to the key from the new password, deleted ones included', async () => {
    await signup(USERNAME, PASSWORD)
    const template: ImportTemplate = {
      id: crypto.randomUUID(),
      ownerId: session.value!.userId,
      signature: 'date valeur|montant',
      mapping: {} as ImportTemplate['mapping'],
      usedAt: new Date(),
      opTime: new Date(),
      deleted: false,
    }
    const gone = { ...template, id: crypto.randomUUID(), deleted: true }

    const rekeyed = await changePassword(
      PASSWORD,
      nextAccountKeys(NEW_PASSWORD),
      { ...NO_ROWS, importTemplates: [template, gone] },
    )

    const sent = await Promise.all(
      server.replaced[0]!.importTemplates.map((wire) =>
        decode(syncTables.import_templates, wire),
      ),
    )
    expect(sent).toMatchObject([
      { id: template.id, signature: 'date valeur|montant' },
      { id: gone.id, deleted: true },
    ])
    expect(rekeyed.importTemplates[0]!.opTime > template.opTime).toBe(true)
  })

  it('moves the seen tips to the key from the new password, deleted ones included', async () => {
    await signup(USERNAME, PASSWORD)
    const tip: SeenTip = {
      id: crypto.randomUUID(),
      ownerId: session.value!.userId,
      tip: 'statistics',
      opTime: new Date(),
      deleted: false,
    }
    const gone = { ...tip, id: crypto.randomUUID(), deleted: true }

    const rekeyed = await changePassword(
      PASSWORD,
      nextAccountKeys(NEW_PASSWORD),
      { ...NO_ROWS, seenTips: [tip, gone] },
    )

    const sent = await Promise.all(
      server.replaced[0]!.seenTips.map((wire) =>
        decode(syncTables.seen_tips, wire),
      ),
    )
    expect(sent).toMatchObject([
      { id: tip.id, tip: 'statistics' },
      { id: gone.id, deleted: true },
    ])
    expect(rekeyed.seenTips[0]!.opTime > tip.opTime).toBe(true)
  })

  it('refuses a wrong current password before contacting the server', async () => {
    await signup(USERNAME, PASSWORD)

    await expect(
      changePassword('wrong', nextAccountKeys(NEW_PASSWORD), NO_ROWS),
    ).rejects.toMatchObject({ i18n: 'wrongPassword' })
    expect(server.replaced).toHaveLength(0)
  })

  // rewrapping the grant needs the key. Going ahead would lose the wallet
  it('refuses when the key of an owned wallet is missing', async () => {
    await signup(USERNAME, PASSWORD)
    const claim = held(claimWallet(WALLET))
    forgetDomainKey(WALLET)

    await expect(
      changePassword(PASSWORD, nextAccountKeys(NEW_PASSWORD), {
        ...NO_ROWS,
        grants: [claim],
      }),
    ).rejects.toThrow(/No key held/)
    expect(server.replaced).toHaveLength(0)
  })

  // signing them again would sign whatever key material the server sent
  it('sends grants to peers unchanged', async () => {
    const peer = await asPeer()
    await signup(USERNAME, PASSWORD)
    const claim = held(claimWallet(WALLET))
    const entry = known(await acceptGreeting(peer.link))
    const grant = held(await shareWallet(claim, entry, 'read'))

    const rekeyed = await changePassword(
      PASSWORD,
      nextAccountKeys(NEW_PASSWORD),
      { ...NO_ROWS, grants: [claim, grant], knownUsers: [entry] },
    )

    expect(rekeyed.grants.find((g) => g.id === grant.id)).toEqual(grant)
    expect(server.replaced[0]!.grants).toHaveLength(2)
  })

  it("reissues the user's own grant with write access and a later date", async () => {
    await signup(USERNAME, PASSWORD)
    const claim = held(claimWallet(WALLET), { accessLevel: 'read' })

    const rekeyed = await changePassword(
      PASSWORD,
      nextAccountKeys(NEW_PASSWORD),
      { ...NO_ROWS, grants: [claim] },
    )

    expect(rekeyed.grants[0]).toMatchObject({ accessLevel: 'write' })
    expect(rekeyed.grants[0]!.grantedAt > claim.grantedAt).toBe(true)
  })
})
