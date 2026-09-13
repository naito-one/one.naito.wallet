import { computed, ref, shallowRef } from 'vue'
import type { WalletAccess } from '../db/schema'
import type { sessions } from './client'
import {
  deriveAccountKeys,
  resolveAccountSuite,
  type AccountKeys,
} from './crypto/account'
import {
  grantMessage,
  grantSuite,
  unwrapDomainKey,
  wrapDomainKey,
  type AccessLevel,
  type Grant,
  type SignedGrant,
} from './crypto/grant'
import { PRG } from './crypto/primitives'
import getRequestClient from './getRequestClient'
import { fromBase64, toBase64 } from '../utils'

export interface Session {
  token: string
  userId: string
  username: string
}

const STORAGE_KEY = 'nt1:wallet:session'

function read(): Session | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

function persist(value: Session | null) {
  try {
    if (value) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    // no storage outside a browser
  }
}

/**
 * Survives a reload, unlike the keys
 */
const stored = ref<Session | null>(read())

// in memory only, so a reload requires the password again
// TODO: think about storing in local storage, maybe only if user said "trust this device" or something
const accountKeys = shallowRef<AccountKeys | null>(null)

/**
 * Unwrapped wallet domain keys by wallet id (docs/security-whitepaper.md, Section 6.1)
 */
const domainKeys = new Map<string, Uint8Array>()

/**
 * The logged-in user, `null` until their keys are derived, even when a token survived a reload
 */
export const session = computed(() => (accountKeys.value ? stored.value : null))

function unlocked() {
  if (!stored.value || !accountKeys.value) {
    throw new Error('Not logged in')
  }
  return { userId: stored.value.userId, keys: accountKeys.value }
}

/**
 * The request client, sending the current session's token
 */
export function authenticatedClient() {
  return getRequestClient().with({
    auth: () =>
      stored.value
        ? { authorization: `Bearer ${stored.value.token}` }
        : undefined,
  })
}

/**
 * Adopt a session the server issued, with the keys derived for it
 */
export function startSession(
  issued: sessions.IssuedSession,
  username: string,
  keys: AccountKeys,
) {
  domainKeys.clear()
  stored.value = { token: issued.token, userId: issued.userId, username }
  persist(stored.value)
  accountKeys.value = keys
}

/**
 * Forget the session and every key on this device, without telling the server
 */
export function endSession() {
  stored.value = null
  persist(null)
  accountKeys.value = null
  domainKeys.clear()
}

/**
 * Register an account and log into it (docs/security-whitepaper.md, Section 5.2)
 */
export async function signup(username: string, password: string) {
  const salt = PRG(32)
  const keys = deriveAccountKeys(new TextEncoder().encode(password), salt)
  const { suite, crypt, sign } = keys
  const issued = await getRequestClient().users.signup({
    username,
    authKey: toBase64(keys.authKey),
    cipherSuite: suite.cipherSuite,
    encryptionPublicKey: toBase64(crypt.publicKey),
    signingPublicKey: toBase64(sign.publicKey),
    encryptionPublicKeySignature: toBase64(
      suite.sign.Sign(crypt.publicKey, sign.secretKey),
    ),
    salt: toBase64(salt),
  })
  startSession(issued, username, keys)
}

/**
 * Log in, deriving the keys under the account's own cipher suite (docs/security-whitepaper.md, Section 5.3)
 */
export async function login(username: string, password: string) {
  const client = getRequestClient()
  const { salt, cipherSuite } = await client.users.getSalt(username)
  const keys = deriveAccountKeys(
    new TextEncoder().encode(password),
    fromBase64(salt),
    resolveAccountSuite(cipherSuite),
  )
  const issued = await client.sessions.login({
    username,
    authKey: toBase64(keys.authKey),
  })
  startSession(issued, username, keys)
}

/**
 * End the session on the server, and forget it here even if the server can't be reached
 */
export async function logout() {
  try {
    if (stored.value) {
      await authenticatedClient().sessions.logout()
    }
  } catch (err) {
    console.error('Failed to end the session on the server', err)
  } finally {
    endSession()
  }
}

export function getDomainKey(walletId: string): Uint8Array | undefined {
  return domainKeys.get(walletId)
}

export function setDomainKey(walletId: string, key: Uint8Array) {
  domainKeys.set(walletId, key)
}

/**
 * The key `known_user` rows are sealed under (docs/security-whitepaper.md, Section 7.3)
 */
export function getKnownUserKey(): Uint8Array | undefined {
  return accountKeys.value?.knownUserKey
}

/**
 * A grant to ourselves on a new wallet under a fresh domain key, which claims it on the server (docs/security-whitepaper.md, Sections 6.1 and 8.1). The key is kept for sealing the wallet's rows
 */
export function claimWallet(walletId: string): SignedGrant {
  const { userId, keys } = unlocked()
  const DOM_KEY_W = PRG(32)
  const grant: Grant = {
    walletId,
    userId,
    grantedBy: userId,
    accessLevel: 'write',
    grantedAt: new Date(),
  }
  const claim = {
    ...grant,
    ...wrapDomainKey(
      DOM_KEY_W,
      walletId,
      keys.crypt.publicKey,
      grantSuite(keys.suite.crypt),
    ),
    signature: keys.suite.sign.Sign(
      grantMessage(grant, keys.sign.publicKey),
      keys.sign.secretKey,
    ),
  }
  setDomainKey(walletId, DOM_KEY_W)
  return claim
}

/**
 * Derive the keys again for a session that survived a reload, without logging in anew (docs/security-whitepaper.md, Section 5.3)
 *
 * TODO: nothing to check the password against locally, so a wrong one would derive keys that silently open nothing. Could store `PK_S` beside the token and compare
 */
export async function unlock(password: string): Promise<void> {
  throw new Error('Not implemented')
}

/**
 * Verify each grant the current user holds and unwrap its domain key, forgetting the key of a dropped grant (docs/security-whitepaper.md, Sections 8.1 and 8.3). A grant that fails is logged and leaves no key behind
 *
 * TODO: a grant issued by someone else is refused until the known-users list can vouch for the granter's `PK_S` (Section 7.4), since the key the server publishes for them proves nothing by itself
 */
export async function unwrapHeldGrants(grants: WalletAccess[]): Promise<void> {
  const { userId, keys } = unlocked()
  for (const grant of grants) {
    // remove the potential existing key
    domainKeys.delete(grant.walletId)
    // skip deleted grants
    if (grant.deleted) {
      continue
    }
    try {
      if (grant.grantedBy !== userId) {
        throw new Error('Grants issued by someone else are not accepted yet')
      }
      const PK_S = keys.sign.publicKey
      // casting because the signature is what vouches for the access level
      const message = grantMessage(grant as Grant, PK_S)
      if (!keys.suite.sign.Verify(grant.signature, message, PK_S)) {
        throw new Error('Invalid signature')
      }
      domainKeys.set(
        grant.walletId,
        unwrapDomainKey(grant, keys.crypt.secretKey),
      )
    } catch (err) {
      console.error(
        `Skipping unreadable grant ${grant.id} on wallet ${grant.walletId}`,
        err,
      )
    }
  }
}

/**
 * A grant to a verified peer on a wallet we hold, after re-verifying their published keys (docs/security-whitepaper.md, Sections 7.4 and 8.1)
 *
 * TODO: needs the published keys endpoint and the known-users list
 */
export async function shareWallet(
  walletId: string,
  userId: string,
  accessLevel: AccessLevel,
): Promise<SignedGrant> {
  throw new Error('Not implemented')
}

/**
 * Replace a wallet's domain key, re-encrypt every row under the new one and rewrap it for each remaining user (docs/security-whitepaper.md, Section 8.3)
 *
 * TODO: needs the server's rotation flag, and the published keys endpoint to re-verify each user
 */
export async function rotateDomainKey(walletId: string): Promise<void> {
  throw new Error('Not implemented')
}

/**
 * Derive new keys from `newPassword`, rotate every held domain key (for now, of wallets we own. Will need a mechanism to tell the owner of wallets shared with us to rotate the domain keys) and the known-users list under them, and re-sign every issued grant (docs/security-whitepaper.md, Section 5.4)
 *
 * If we change our password, it's because we believe it was breached. Therefore, an attacker (which we assume holds an older copy of the database), will be able to access the domain keys. rewrapping them is therefore not enough to guarantee post compromise security
 *
 * This will be a heavy function that will need to be able to report it's progress to the caller (and eventually the UI)
 *
 * TODO: needs an endpoint replacing the account's salt, `AK` and published keys
 */
export async function changePassword(
  password: string,
  newPassword: string,
): Promise<void> {
  throw new Error('Not implemented')
}
