import { equalBytes } from '@noble/ciphers/utils.js'
import { computed, ref, shallowReactive, shallowRef } from 'vue'
import type { KnownUser, WalletGrant } from '../db/schema'
import { encode } from '../sync/codec'
import { syncTables } from '../sync/registry'
import type { sessions, users } from './client'
import {
  deriveAccountKeys,
  resolveAccountSuite,
  type AccountKeys,
  type AccountSuite,
} from './crypto/account'
import {
  createGreeting,
  decodeGreeting,
  encodeGreeting,
  introduces,
} from './crypto/greeting'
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
import type { SignerSuite } from './crypto/publicKey'
import getRequestClient from './getRequestClient'
import { fromBase64, toBase64 } from '../utils'

export interface Session {
  token: string
  userId: string
  username: string
  /**
   * Whether the user trusts this device. An untrusted session is logged out, and the local database cleared, when the tab closes
   */
  trusted: boolean
  /**
   * What `unlock` derives the keys again with, and checks the password against, as base64. None of it is secret
   */
  salt: string
  cipherSuite: string
  signingPublicKey: string
}

/**
 * The local database as the session needs it, attached by the sync plugin so this module never imports it
 */
export interface LocalData {
  /**
   * Local changes the server hasn't acknowledged yet. Synchronous, so an unload handler can ask
   */
  pending(): number
  /**
   * Stop syncing, and delete every synced row, cursor and queued change
   */
  clear(): Promise<void>
}

/**
 * A known-users entry before it is stored
 */
export type VerifiedPeer = Omit<KnownUser, 'id' | 'opTime' | 'deleted'>

/**
 * The server publishes other keys for a peer than those they were verified with: either they changed their password or the server is substituting keys, and the two can't be told apart (docs/security-whitepaper.md, Section 7.4)
 */
export class KeysChangedError extends Error {
  constructor(readonly peer: KnownUser) {
    super(
      `The keys of ${peer.nickname} changed since they were verified, verify them again with a new greeting link`,
    )
  }
}

/**
 * Rows `changePassword` rewrote, as the server now holds them
 */
export interface Rekeyed {
  grants: WalletGrant[]
  knownUsers: KnownUser[]
}

interface PeerKeys {
  cipherSuite: string
  suite: AccountSuite
  PK_E: Uint8Array
  PK_S: Uint8Array
}

const STORAGE_KEY = 'nt1:wallet:session'

function read(): Session | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    const session = stored ? (JSON.parse(stored) as Session) : null
    // a session stored without signingPublicKey can't be unlocked, so the user has to log in again
    return session?.signingPublicKey ? session : null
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
// TODO: think about storing in local storage, maybe only if the session is trusted
const accountKeys = shallowRef<AccountKeys | null>(null)

/**
 * Unwrapped wallet domain keys by wallet id (docs/security-whitepaper.md, Section 6.1)
 */
// shallow, so the interface follows which keys are held without the keys themselves becoming proxies
const domainKeys = shallowReactive(new Map<string, Uint8Array>())

/**
 * The new domain keys of wallets this device is rotating, by wallet id. They take precedence over the keys unwrapped from grants until the rotation completes (docs/security-whitepaper.md, Section 8.3)
 */
const rotatingKeys = shallowReactive(new Map<string, Uint8Array>())

function clearDomainKeys() {
  domainKeys.clear()
  rotatingKeys.clear()
}

let localData: LocalData | undefined

/**
 * The logged-in user, `null` until their keys are derived, even when a token survived a reload
 */
export const session = computed(() => (accountKeys.value ? stored.value : null))

/**
 * A session that survived a reload without its keys, until `unlock` derives them again
 */
export const lockedSession = computed(() =>
  accountKeys.value ? null : stored.value,
)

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
 * Called by the sync plugin
 */
export function attachLocalData(data: LocalData) {
  localData = data
}

/**
 * Local changes the server hasn't acknowledged yet, which logging out loses if the device isn't trusted
 */
export function pendingChanges(): number {
  return localData?.pending() ?? 0
}

function remember(
  value: Pick<Session, 'token' | 'userId' | 'username' | 'trusted'>,
  keys: AccountKeys,
) {
  stored.value = {
    ...value,
    salt: toBase64(keys.salt),
    cipherSuite: keys.suite.cipherSuite,
    signingPublicKey: toBase64(keys.sign.publicKey),
  }
  persist(stored.value)
  accountKeys.value = keys
}

/**
 * Adopt a session the server issued, with the keys derived for it. The local database is cleared first if it holds another user's data
 */
export async function startSession(
  issued: sessions.IssuedSession,
  username: string,
  keys: AccountKeys,
  trusted = true,
) {
  if (stored.value && stored.value.userId !== issued.userId) {
    await localData?.clear()
  }
  clearDomainKeys()
  remember({ ...issued, username, trusted }, keys)
}

/**
 * Forget the session, every key and the local database on this device, without telling the server
 */
export async function endSession() {
  stored.value = null
  persist(null)
  accountKeys.value = null
  clearDomainKeys()
  await localData?.clear()
}

/**
 * What the server stores of an account's keys (docs/security-whitepaper.md, Section 5.2)
 */
function registration(keys: AccountKeys): users.AccountKeys {
  const { suite, crypt, sign } = keys
  return {
    salt: toBase64(keys.salt),
    authKey: toBase64(keys.authKey),
    cipherSuite: suite.cipherSuite,
    encryptionPublicKey: toBase64(crypt.publicKey),
    signingPublicKey: toBase64(sign.publicKey),
    encryptionPublicKeySignature: toBase64(
      suite.sign.Sign(crypt.publicKey, sign.secretKey),
    ),
  }
}

/**
 * Register an account and log into it (docs/security-whitepaper.md, Section 5.2)
 *
 * @param trusted Whether the session and the local database outlive the tab
 */
export async function signup(
  username: string,
  password: string,
  trusted = true,
) {
  const keys = deriveAccountKeys(new TextEncoder().encode(password), PRG(32))
  const issued = await getRequestClient().users.signup({
    username,
    ...registration(keys),
  })
  await startSession(issued, username, keys, trusted)
}

/**
 * Log in, deriving the keys under the account's own cipher suite (docs/security-whitepaper.md, Section 5.3)
 *
 * @param trusted Whether the session and the local database outlive the tab
 */
export async function login(
  username: string,
  password: string,
  trusted = true,
) {
  const client = getRequestClient()
  const { salt, cipherSuite } = await client.users.getKeyDerivation(username)
  const keys = deriveAccountKeys(
    new TextEncoder().encode(password),
    fromBase64(salt),
    resolveAccountSuite(cipherSuite),
  )
  const issued = await client.sessions.login({
    username,
    authKey: toBase64(keys.authKey),
  })
  await startSession(issued, username, keys, trusted)
}

/**
 * Derive the keys again for a session that survived a reload, without logging in again or reaching the server (docs/security-whitepaper.md, Section 5.3)
 *
 * @throws If there is no session to unlock, or `password` doesn't derive its signing key
 */
export async function unlock(password: string): Promise<void> {
  const current = stored.value
  if (!current) {
    throw new Error('No session to unlock')
  }
  const keys = deriveAccountKeys(
    new TextEncoder().encode(password),
    fromBase64(current.salt),
    resolveAccountSuite(current.cipherSuite),
  )
  if (!equalBytes(keys.sign.publicKey, fromBase64(current.signingPublicKey))) {
    throw new Error('Wrong password')
  }
  clearDomainKeys()
  accountKeys.value = keys
}

/**
 * End the session on the server, then forget it and the local database here even if the server can't be reached. Changes not uploaded yet are lost, see `pendingChanges`
 */
export async function logout() {
  try {
    if (stored.value) {
      await authenticatedClient().sessions.logout()
    }
  } catch (err) {
    console.error(
      'Failed to end the session on the server. Still ending it on the client.',
      err,
    )
  } finally {
    await endSession()
  }
}

/**
 * True if we would loose changes by unloading the page (untrusted device & pending changes).
 *
 * Used to toggle the `beforeunload` event
 */
export function unloadLosesChanges(): boolean {
  return untrustedSession() && pendingChanges() > 0
}

/**
 * Whether a session is stored that the user didn't trust this device with. Closing the tab discards it and the local database with it, so it is the one session a tab cannot be frozen with (docs/decisions.md)
 */
export function untrustedSession(): boolean {
  return stored.value?.trusted === false
}

/**
 * Call logout if the session is untrusted
 *
 * Called on pagehide to attempt to remove the session before unloading or going into bfcache
 *
 * Called on startup once the local database is attached and on pageshow. If a tab got closed before the logout finished, an untrusted session could still be stored, so we log it out now
 */
export async function discardUntrusted() {
  if (untrustedSession()) {
    await logout()
  }
}

export function getDomainKey(walletId: string): Uint8Array | undefined {
  return rotatingKeys.get(walletId) ?? domainKeys.get(walletId)
}

/**
 * Whether a key is held for `walletId`. Reactive, so a computed property calling it follows changes
 */
export function hasDomainKey(walletId: string): boolean {
  return getDomainKey(walletId) !== undefined
}

export function setDomainKey(walletId: string, key: Uint8Array) {
  domainKeys.set(walletId, key)
}

export function forgetDomainKey(walletId: string) {
  domainKeys.delete(walletId)
}

/**
 * Seal and open `walletId`'s rows under `key` whatever its grants unwrap to, while this device rotates it. Without `key`, go back to the key its grants unwrap to
 */
export function setRotatingKey(walletId: string, key?: Uint8Array) {
  if (key) {
    rotatingKeys.set(walletId, key)
  } else {
    rotatingKeys.delete(walletId)
  }
}

/**
 * The key `known_users` rows are sealed under (docs/security-whitepaper.md, Section 7.3)
 */
export function getKnownUserKey(): Uint8Array | undefined {
  return accountKeys.value?.knownUserKey
}

/**
 * `grant` with `DOM_KEY_W` wrapped for the grantee and signed by the granter (docs/security-whitepaper.md, Section 8.1)
 *
 * @param grantee The peer's keys. Left out for a grant to the granter themselves
 */
function issue(
  grant: Grant,
  DOM_KEY_W: Uint8Array,
  granter: AccountKeys,
  grantee?: PeerKeys,
): SignedGrant {
  const PK_E = grantee ? grantee.PK_E : granter.crypt.publicKey
  const PK_S = grantee ? grantee.PK_S : granter.sign.publicKey
  return {
    ...grant,
    ...wrapDomainKey(
      DOM_KEY_W,
      grant.walletId,
      PK_E,
      grantSuite((grantee ?? granter).suite.crypt),
    ),
    signature: granter.suite.sign.Sign(
      grantMessage(grant, PK_S),
      granter.sign.secretKey,
    ),
  }
}

/**
 * A grant to ourselves on a new wallet under a fresh domain key, which claims it on the server (docs/security-whitepaper.md, Sections 6.1 and 8.1). The key is kept for sealing the wallet's rows
 */
export function claimWallet(walletId: string): SignedGrant {
  const { userId, keys } = unlocked()
  const DOM_KEY_W = PRG(32)
  const claim = issue(
    {
      walletId,
      userId,
      grantedBy: userId,
      accessLevel: 'write',
      grantedAt: new Date(),
    },
    DOM_KEY_W,
    keys,
  )
  setDomainKey(walletId, DOM_KEY_W)
  return claim
}

/**
 * The current entry for each verified peer, by user id: the highest version, since a lower one the server still serves may be a replay (docs/security-whitepaper.md, Section 7.4)
 */
export function latestPeers(knownUsers: KnownUser[]): Map<string, KnownUser> {
  const latest = new Map<string, KnownUser>()
  for (const peer of knownUsers) {
    const seen = latest.get(peer.userId)
    if (!peer.deleted && (!seen || seen.version < peer.version)) {
      latest.set(peer.userId, peer)
    }
  }
  return latest
}

/**
 * The keys the server publishes for `userId`, once `PK_S` is shown to vouch for `PK_E`. `PK_S` itself is still only the server's word
 */
async function publishedKeys(userId: string): Promise<PeerKeys> {
  const published = await getRequestClient().users.getPublishedKeys(userId)
  const suite = resolveAccountSuite(published.cipherSuite)
  const PK_E = fromBase64(published.encryptionPublicKey)
  const PK_S = fromBase64(published.signingPublicKey)
  if (
    !suite.sign.Verify(
      fromBase64(published.encryptionPublicKeySignature),
      PK_E,
      PK_S,
    )
  ) {
    throw new Error(
      `The encryption key published for ${userId} isn't signed by their signing key`,
    )
  }
  return { cipherSuite: published.cipherSuite, suite, PK_E, PK_S }
}

/**
 * `peer`'s published keys, re-checked against those they were verified with before anything depends on their identity (docs/security-whitepaper.md, Section 7.4)
 *
 * @throws KeysChangedError if they differ
 */
export async function reverify(peer: KnownUser): Promise<PeerKeys> {
  const keys = await publishedKeys(peer.userId)
  if (
    keys.cipherSuite !== peer.accountSuite ||
    !equalBytes(keys.PK_S, peer.signingPublicKey)
  ) {
    throw new KeysChangedError(peer)
  }
  return keys
}

/**
 * The fragment of a greeting link introducing the current user as `nickname`, to send over a channel the recipient already trusts (docs/security-whitepaper.md, Section 7.2)
 */
export function greetingLink(nickname: string): string {
  const { userId, keys } = unlocked()
  return encodeGreeting(createGreeting(userId, keys.sign.publicKey, nickname))
}

/**
 * Check a greeting link against the keys the server publishes for whoever the link introduces, and return a known-users entry for them (docs/security-whitepaper.md, Sections 7.2 and 7.3)
 *
 * The entry takes the version after the highest one stored for them, deleted entries included, so an entry for an old key the server serves again reads as older
 *
 * @param fragment The link's fragment
 * @param nickname What to call them, the link's suggestion by default
 * @param knownUsers The current user's known-users list, for the version
 * @throws If the published keys don't match the link, or it introduces the current user
 */
export async function acceptGreeting(
  fragment: string,
  nickname?: string,
  knownUsers: KnownUser[] = [],
): Promise<VerifiedPeer> {
  const { userId } = unlocked()
  const greeting = decodeGreeting(fragment)
  if (greeting.userId === userId) {
    throw new Error('This greeting link introduces you')
  }
  const keys = await publishedKeys(greeting.userId)
  if (!introduces(greeting, keys.PK_S)) {
    throw new Error(
      "The keys the server publishes for this user don't match the greeting link",
    )
  }
  return {
    ownerId: userId,
    userId: greeting.userId,
    signingPublicKey: keys.PK_S,
    accountSuite: keys.cipherSuite,
    nickname: nickname ?? greeting.nickname,
    verifiedAt: new Date(),
    version:
      Math.max(
        0,
        ...knownUsers
          .filter((peer) => peer.userId === greeting.userId)
          .map((peer) => peer.version),
      ) + 1,
  }
}

/**
 * Verify each grant the current user holds and unwrap its domain key, forgetting the key of a dropped grant (docs/security-whitepaper.md, Sections 8.1 and 8.3). A grant that fails is logged and leaves no key behind
 *
 * A grant is verified against the signing key of whoever issued it: the current user's own, or the one their known-users entry recorded, so a grant from someone not verified yet waits until they are
 *
 * @param knownUsers The current user's known-users list
 */
export async function unwrapHeldGrants(
  grants: WalletGrant[],
  knownUsers: KnownUser[],
): Promise<void> {
  const { userId, keys } = unlocked()
  const peers = latestPeers(knownUsers)
  for (const grant of grants) {
    // remove the potential existing key
    domainKeys.delete(grant.walletId)
    // skip deleted grants
    if (grant.deleted) {
      continue
    }
    try {
      const granter = signerOf(grant, userId, keys, peers)
      // casting because only the signature is what vouches for the access level
      const message = grantMessage(grant as Grant, keys.sign.publicKey)
      if (!granter.sign.Verify(grant.signature, message, granter.PK_S)) {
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
 * @throws If the granter isn't the current user or a known user
 */
function signerOf(
  grant: WalletGrant,
  userId: string,
  keys: AccountKeys,
  peers: Map<string, KnownUser>,
): { sign: SignerSuite; PK_S: Uint8Array } {
  if (grant.grantedBy === userId) {
    return { sign: keys.suite.sign, PK_S: keys.sign.publicKey }
  }
  const peer = peers.get(grant.grantedBy)
  if (!peer) {
    throw new Error(`Issued by ${grant.grantedBy}, who isn't a known user`)
  }
  return {
    sign: resolveAccountSuite(peer.accountSuite).sign,
    PK_S: peer.signingPublicKey,
  }
}

/**
 * Get a grant to a verified peer on a wallet we own, after re-verifying their published keys (docs/security-whitepaper.md, Sections 7.4 and 8.1). They need the current user among their own known users to accept it
 *
 * @param own The current user's own grant on the wallet
 * @throws If the current user doesn't own the wallet, since only its owner issues grants on it (Section 8.2)
 * @throws KeysChangedError if the peer's keys changed since they were verified
 */
export async function shareWallet(
  own: WalletGrant,
  peer: KnownUser,
  accessLevel: AccessLevel,
): Promise<SignedGrant> {
  const { userId, keys } = unlocked()
  const { walletId } = own
  if (own.userId !== userId || own.grantedBy !== userId || own.deleted) {
    throw new Error('Only the owner of a wallet shares it')
  }
  const DOM_KEY_W = getDomainKey(walletId)
  if (!DOM_KEY_W) {
    throw new Error(`No key held for wallet ${walletId}`)
  }
  if (peer.userId === userId) {
    throw new Error('Tried to share a wallet with yourself')
  }
  const grantee = await reverify(peer)
  return issue(
    {
      walletId,
      userId: peer.userId,
      grantedBy: userId,
      accessLevel,
      grantedAt: new Date(),
    },
    DOM_KEY_W,
    keys,
    grantee,
  )
}

/**
 * Whether the current user issued `grant` for the signing key `peer` was verified with. One issued before the peer changed their password wraps the domain key for an encryption key the old password still derives, so sharing the wallet with them again rotates it (docs/security-whitepaper.md, Section 5.4)
 */
export function issuedFor(grant: WalletGrant, peer: KnownUser): boolean {
  const { keys } = unlocked()
  try {
    return keys.suite.sign.Verify(
      grant.signature,
      // casting because only the signature is what vouches for the access level
      grantMessage(grant as Grant, peer.signingPublicKey),
      keys.sign.publicKey,
    )
  } catch {
    return false
  }
}

/**
 * The grants the current user issued on `walletId`, rewrapped for the key it is sealed under now and signed again, after re-verifying each peer (docs/security-whitepaper.md, Sections 7.4 and 8.3)
 *
 * A grant to a peer who is no longer a known user, or whose keys changed since they were verified, comes back dropped instead. The owner shares the wallet with them again once they verified the new keys
 *
 * @param grants Every grant stored locally, fully synced
 * @param knownUsers The current user's known-users list, fully synced
 * @returns The rows to write over the stored ones
 * @throws If a peer's keys can't be fetched, so a peer isn't dropped for want of a connection
 */
export async function rewrapGrants(
  walletId: string,
  grants: WalletGrant[],
  knownUsers: KnownUser[],
): Promise<WalletGrant[]> {
  const { userId, keys } = unlocked()
  const DOM_KEY_W = getDomainKey(walletId)
  if (!DOM_KEY_W) {
    throw new Error(`No key held for wallet ${walletId}`)
  }
  const peers = latestPeers(knownUsers)
  const rewrapped: WalletGrant[] = []
  for (const grant of grants) {
    if (
      grant.walletId !== walletId ||
      grant.grantedBy !== userId ||
      grant.deleted
    ) {
      continue
    }
    if (grant.userId === userId) {
      rewrapped.push({ ...grant, ...issue(grant as Grant, DOM_KEY_W, keys) })
      continue
    }
    const peer = peers.get(grant.userId)
    try {
      if (!peer) {
        throw new Error(`${grant.userId} isn't a known user`)
      }
      const grantee = await reverify(peer)
      rewrapped.push({
        ...grant,
        ...issue(grant as Grant, DOM_KEY_W, keys, grantee),
      })
    } catch (err) {
      if (peer && !(err instanceof KeysChangedError)) {
        throw err
      }
      console.error(`Dropping the grant of ${grant.userId}`, err)
      rewrapped.push({ ...grant, deleted: true })
    }
  }
  return rewrapped
}

/**
 * Get the keys `password` derives, checked against the keys of the current session without reaching the server
 *
 * @throws If `password` isn't the current one
 */
export function checkPassword(password: string): AccountKeys {
  const { keys } = unlocked()
  const derived = deriveAccountKeys(
    new TextEncoder().encode(password),
    keys.salt,
    keys.suite,
  )
  if (!equalBytes(derived.authKey, keys.authKey)) {
    throw new Error('Wrong password')
  }
  return derived
}

/**
 * Later than `opTime`, so last-write-wins lets a rewritten row replace the stored one
 */
function after(opTime: Date): Date {
  return new Date(Math.max(Date.now(), opTime.valueOf() + 1))
}

/**
 * Derive new keys from `newPassword` and replace the current ones with them, along with everything wrapped, signed or sealed under the old ones, in one request (docs/security-whitepaper.md, Section 5.4). Every other session is logged out
 *
 * The caller must first rotate the domain key of every wallet the user owns using `$rotation.rotate` ! (Section 5.4, step 2)
 *
 * The grants the current user issued on wallets they can write to are signed anew, and those to themselves rewrapped for the new encryption key too. The known-users list is sealed under the new known-user key.
 *
 * A grant someone else issued to the current user was signed over the old signing key and no longer verifies, so its wallet stays unreadable until the granter verifies the new one and shares it again
 *
 * @param grants Every grant stored locally, fully synced
 * @param knownUsers The current user's known-users list, fully synced
 * @returns The rows it rewrote, to store as received
 * @throws If `password` isn't the current one, or the server refused
 */
export async function changePassword(
  password: string,
  newPassword: string,
  grants: WalletGrant[],
  knownUsers: KnownUser[],
): Promise<Rekeyed> {
  const { userId } = unlocked()
  const current = checkPassword(password)
  const next = deriveAccountKeys(new TextEncoder().encode(newPassword), PRG(32))

  const peers = latestPeers(knownUsers)
  const writable = new Set(
    grants
      .filter(
        (g) => g.userId === userId && !g.deleted && g.accessLevel === 'write',
      )
      .map((g) => g.walletId),
  )
  const rekeyedGrants: WalletGrant[] = []
  for (const grant of grants) {
    if (
      grant.grantedBy !== userId ||
      grant.deleted ||
      !writable.has(grant.walletId)
    ) {
      continue
    }
    const opTime = after(grant.opTime)
    const DOM_KEY_W = getDomainKey(grant.walletId)
    const peer = peers.get(grant.userId)
    if (grant.userId === userId && DOM_KEY_W) {
      rekeyedGrants.push({
        ...grant,
        ...issue(grant as Grant, DOM_KEY_W, next),
        opTime,
      })
    } else if (peer) {
      rekeyedGrants.push({
        ...grant,
        signature: next.suite.sign.Sign(
          grantMessage(grant as Grant, peer.signingPublicKey),
          next.sign.secretKey,
        ),
        opTime,
      })
    }
  }
  const rekeyedPeers = knownUsers.map((peer) => ({
    ...peer,
    opTime: after(peer.opTime),
  }))

  await authenticatedClient().users.replaceKeys({
    authKey: toBase64(current.authKey),
    keys: registration(next),
    grants: await Promise.all(
      rekeyedGrants.map((grant) =>
        encode(syncTables.wallet_grants_issued, grant),
      ),
    ),
    knownUsers: await Promise.all(
      rekeyedPeers.map((peer) =>
        encode(syncTables.known_users, peer, undefined, next.knownUserKey),
      ),
    ),
  })
  remember(stored.value!, next)
  return { grants: rekeyedGrants, knownUsers: rekeyedPeers }
}
