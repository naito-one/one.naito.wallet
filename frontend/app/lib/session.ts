import { equalBytes } from '@noble/ciphers/utils.js'
import { computed, ref, shallowReactive, shallowRef } from 'vue'
import type { KeptGrant, KeySource, KnownUser, WalletGrant } from '../db/schema'
import { encode } from '../sync/codec'
import { syncTables } from '../sync/registry'
import { APIError, ErrCode, type sessions, type users } from './client'
import {
  deriveAccountKeys,
  resolveAccountSuite,
  resolveLoginSuite,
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
import { MAX_CLOCK_SKEW, SALT_LENGTH } from './shared'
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
   * Wallets whose access was revoked whose rows are still stored here, which only the user keeping or deleting them gets rid of. Synchronous, so an unload handler can ask
   */
  revoked(): number
  /**
   * Whether the local database holds writes that aren't on disk yet. Synchronous, so an unload handler can ask
   */
  unflushed(): boolean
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
 * A grant's issuer isn't a known user, or their known-users entry doesn't verify the grant's signature
 */
class UnverifiedIssuerError extends Error {
  constructor(
    message: string,
    /**
     * Whether the grant's wrapped domain key still opens under the current encryption key, which says whose keys changed: the issuer's when it opens, the current user's own when it doesn't. False for an issuer who isn't a known user, whose grant is never unwrapped
     */
    readonly wrapOpens = false,
  ) {
    super(message)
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

/**
 * Wallets on which the current user holds a grant that can't be opened until they verify its issuer, to the issuer's user id: the issuer isn't a known user, or they reissued the grant under keys their known-users entry doesn't match
 */
const unverified = shallowReactive(new Map<string, string>())

function clearDomainKeys() {
  domainKeys.clear()
  rotatingKeys.clear()
  unverified.clear()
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
 * What `authenticatedClient` sends every request through. A request the server answers as unauthenticated says the session has ended, so none of the callers has to check for itself
 *
 * Exported to be tested. The client needs a `fetcher`, which is the only place that sees a response before it becomes an `APIError`
 */
export async function authenticatedFetch(
  ...[input, init]: Parameters<typeof fetch>
): Promise<Response> {
  const response = await fetch(input, init)
  if (response.status === 401) {
    endRefusedSession().catch((err) =>
      console.error('Failed to end the session the server refused', err),
    )
  }
  return response
}

/**
 * The request client, sending the current session's token. A request the server answers as unauthenticated ends the session here, whichever request it was
 */
export function authenticatedClient() {
  return getRequestClient().with({
    auth: () =>
      stored.value
        ? { authorization: `Bearer ${stored.value.token}` }
        : undefined,
    fetcher: authenticatedFetch,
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

/**
 * Wallets whose access was revoked whose rows are still stored here, which logging out loses if the device isn't trusted
 */
export function revokedWallets(): number {
  return localData?.revoked() ?? 0
}

/**
 * Whether the local database holds writes that aren't on disk yet, which closing the tab holding it would lose
 */
export function unflushedWrites(): boolean {
  return localData?.unflushed() ?? false
}

/**
 * How many times the user has been stopped from leaving the page, so that something on screen can say why
 *
 * A count rather than a flag: two attempts settled in one go would be one value change and the second would go unsaid
 */
export const leavingBlocked = ref(0)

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
 * Forget every key, then the local database on this device, then the session, without telling the server
 *
 * The session is forgotten last, so a failure to clear the database leaves it stored, and logging out again, or logging in as someone else, clears the database then
 */
export async function endSession() {
  accountKeys.value = null
  clearDomainKeys()
  await localData?.clear()
  stored.value = null
  persist(null)
}

/**
 * True once the server refused the stored session, because another device replaced the account keys or because the session expired. The session is already forgotten by then, and whoever tells the user sets this back to false
 */
export const loggedOutElsewhere = ref(false)

let refusing = false

/**
 * Forget a session the server refuses, and raise `loggedOutElsewhere` so the user is told why they are back at the login page. Nothing is sent to the server, which ended the session itself
 *
 * Local changes not uploaded yet are lost with the rest of the database. Nothing could upload them: the keys this device holds are no longer the account's, and the wallet keys its rows are sealed under are rotated right after the password changed
 */
export async function endRefusedSession() {
  // the request that found out and the probe that asked can both be answered 401, and the session stays stored until the database is cleared, so without this the user is told twice
  if (!stored.value || refusing) {
    return
  }
  refusing = true
  try {
    await endSession()
    loggedOutElsewhere.value = true
  } finally {
    refusing = false
  }
}

/**
 * Ask the server whether the stored session may still be used, and forget it through `endRefusedSession` if not
 *
 * Replacing the account keys ends every other session in the same transaction, so a token the server refuses means exactly that the keys this device holds are the old ones. The question needs no keys to ask, so a locked session can ask it before the user types a password that can no longer unlock anything
 *
 * A request that never reached a server leaves the session alone, so an offline device can still unlock and work
 */
export async function checkSession(): Promise<boolean> {
  if (!stored.value) {
    return false
  }
  try {
    await authenticatedClient().sessions.getCurrentSession()
    return true
  } catch (err) {
    if (!(err instanceof APIError) || err.code !== ErrCode.Unauthenticated) {
      return true
    }
    await endRefusedSession()
    return false
  }
}

/**
 * Follow what another tab did to the stored session, which is how tabs of the same browser hear of each other
 *
 * Logging out removes the session, and this tab forgets its keys. Changing the password stores new key material under the token the tabs share, and this tab locks itself: the keys it holds are the old ones, so the user types the new password to carry on. Logging in as someone else locks it the same way, whether this tab saw the logout before it or not
 */
export function onStorage(event: Pick<StorageEvent, 'key' | 'newValue'>) {
  if (event.key !== STORAGE_KEY) {
    return
  }
  if (event.newValue === null) {
    accountKeys.value = null
    clearDomainKeys()
    // `localData.clear` in the tab that logged out already emptied the database this tab shares
    stored.value = null
    return
  }
  const next = read()
  if (
    next &&
    (next.signingPublicKey !== stored.value?.signingPublicKey ||
      next.userId !== stored.value?.userId)
  ) {
    accountKeys.value = null
    clearDomainKeys()
    stored.value = next
  }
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
  const keys = deriveAccountKeys(
    new TextEncoder().encode(password),
    username,
    PRG(SALT_LENGTH),
  )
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
 * @throws If the server sends a salt that isn't `SALT_LENGTH` bytes, or a suite `resolveLoginSuite` refuses
 */
export async function login(
  username: string,
  password: string,
  trusted = true,
) {
  const client = getRequestClient()
  const { salt, cipherSuite } = await client.users.getKeyDerivation(username)
  const saltBytes = fromBase64(salt)
  if (saltBytes.length !== SALT_LENGTH) {
    throw new Error(`The server sent a salt that isn't ${SALT_LENGTH} bytes`)
  }
  const keys = deriveAccountKeys(
    new TextEncoder().encode(password),
    username,
    saltBytes,
    resolveLoginSuite(cipherSuite),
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
    current.username,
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
  const token = stored.value?.token
  // both start in parallel, since an unload can end the page before either finishes. the stored session outlives a failed clear, so the next start logs out again
  const ending = token
    ? getRequestClient()
        .with({ auth: () => ({ authorization: `Bearer ${token}` }) })
        .sessions.logout()
        .catch((err) =>
          console.error(
            'Failed to end the session on the server. Still ending it on the client.',
            err,
          ),
        )
    : undefined
  try {
    await endSession()
  } finally {
    await ending
  }
}

/**
 * True if we would loose data by unloading the page: an untrusted device with pending changes, or with the rows of a wallet whose access was revoked still stored
 *
 * We can't promise what is stored of such a wallet is all of it, since an untrusted session downloads a wallet only while a page shows it, but discarding data the user may want to keep is worse than warning about data with holes in it
 *
 * Used to toggle the `beforeunload` event
 */
export function unloadLosesChanges(): boolean {
  // the unflushed condition stands on its own, whether the device is trusted or not: a change the user made has to be on this device's disk before the next time the app opens, which may be offline, so the server holding it too is no answer
  return (
    unflushedWrites() ||
    (untrustedSession() && (pendingChanges() > 0 || revokedWallets() > 0))
  )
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

/**
 * Whether the current session's account keys include the signing key `PK_S`
 */
export function holdsSigningKey(PK_S: Uint8Array): boolean {
  const keys = accountKeys.value
  return keys !== null && equalBytes(keys.sign.publicKey, PK_S)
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

/**
 * The user id of whoever issued a grant on `walletId` the current user has to verify before using it. Reactive
 */
export function unverifiedIssuer(walletId: string): string | undefined {
  return unverified.get(walletId)
}

/**
 * The wallets `unverifiedIssuer` names an issuer for
 */
export function unverifiedWallets(): string[] {
  return [...unverified.keys()]
}

export function forgetDomainKey(walletId: string) {
  domainKeys.delete(walletId)
  unverified.delete(walletId)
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
  const wrapped = {
    ...grant,
    ...wrapDomainKey(
      DOM_KEY_W,
      grant.walletId,
      PK_E,
      grantSuite((grantee ?? granter).suite.crypt),
    ),
  }
  return {
    ...wrapped,
    signature: granter.suite.sign.Sign(
      grantMessage(wrapped, PK_S),
      granter.sign.secretKey,
    ),
  }
}

/**
 * The key source of a grant to ourselves this device just wrote, stored along with it so a replay of an older grant can't win over it before it comes back from the server (docs/security-whitepaper.md, Section 8.1)
 */
export function ownKeySource(grant: WalletGrant): KeySource {
  return keySource(grant)
}

function keySource(grant: WalletGrant): KeySource {
  return {
    grantId: grant.id,
    userId: grant.userId,
    walletId: grant.walletId,
    grantedBy: grant.grantedBy,
    cipher: grant.cipher,
    encDomainKey: grant.encDomainKey,
    accessLevel: grant.accessLevel,
    grantedAt: grant.grantedAt,
    cipherSuite: grant.cipherSuite,
    signature: grant.signature,
    dropped: false,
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
 *
 * Deleted entries count too, so a peer whose highest version is deleted is left out rather than known through an older live entry
 */
export function latestPeers(knownUsers: KnownUser[]): Map<string, KnownUser> {
  const latest = new Map<string, KnownUser>()
  for (const peer of knownUsers) {
    const seen = latest.get(peer.userId)
    if (!seen || seen.version < peer.version) {
      latest.set(peer.userId, peer)
    }
  }
  for (const [userId, peer] of latest) {
    if (peer.deleted) {
      latest.delete(userId)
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
 * What checking a peer's published keys against those they were verified with concluded (docs/security-whitepaper.md, Section 7.4)
 */
export enum PeerCheck {
  VERIFIED,
  CHANGED,
  /**
   * The server gave no answer, so the peer's keys are neither confirmed nor contradicted
   */
  UNREACHABLE,
}

/**
 * `reverify` as a result rather than a throw, for showing the user where a peer stands
 *
 * Only a request the server never answered reads as `UNREACHABLE`. An answer we don't accept, such as keys that differ or a signature that doesn't verify, reads as `CHANGED`, so a server can't hide a key substitution behind an error
 */
export async function checkPeer(peer: KnownUser): Promise<PeerCheck> {
  try {
    await reverify(peer)
    return PeerCheck.VERIFIED
  } catch (err) {
    return unanswered(err) ? PeerCheck.UNREACHABLE : PeerCheck.CHANGED
  }
}

/**
 * Whether `err` means the request never reached a server that could answer it: the browser couldn't send it, or what answered is in no state to
 */
function unanswered(err: unknown): boolean {
  if (err instanceof APIError) {
    return (
      err.status >= 500 ||
      err.code === ErrCode.Unavailable ||
      err.code === ErrCode.DeadlineExceeded
    )
  }
  // what fetch rejects with when it can't reach the server at all
  return err instanceof TypeError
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
 * @param knownUsers The current user's known-users list, fully synced, so an entry the server withheld can't later outrank the new one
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
 * A grant held, verified and unwrapped
 */
interface Opened {
  grant: WalletGrant
  DOM_KEY_W: Uint8Array
}

/**
 * Verify the grants the current user holds and unwrap one domain key per wallet, following the grant each key came from (docs/security-whitepaper.md, Section 8.1)
 *
 * A grant is verified against the signing key of whoever issued it: the current user's own, or the one their known-users entry recorded, so a grant from someone not verified yet waits until they are
 *
 * Per wallet, the recorded grant is a candidate beside the stored rows, so its key survives a replay that overwrote its row. Another grant is accepted only if it is issued by the same user as the recorded one and is newer than it. A grant to ourselves replaces one from a peer, never the other way around. Without a record, a peer's grant is refused for a wallet we hold a grant to ourselves on. A grant refused this way is logged and leaves the key as it is. The recorded grant dropped, or no longer opening, such as once its issuer is no longer a known user, forgets the key but keeps the record, so an older grant is still refused after
 *
 * A wallet is marked for `unverifiedIssuer` when a grant on it waits for its issuer to be verified: with no key held, the issuer isn't a known user, or their grant fails its signature check but still unwraps under the current encryption key, which means they reissued it under keys we haven't verified. With a key held, their grant is newer than the one the key came from and fails its signature check
 *
 * A grant dated further ahead than `MAX_CLOCK_SKEW` is refused whatever it would replace, and is looked at again on the next pass, once the clock has reached it. Refusing it before it is accepted keeps it out of the record, so it never raises the date a later grant has to beat
 *
 * @param grants The grants the current user holds, deleted ones included
 * @param knownUsers The current user's known-users list
 * @param sources The recorded grant each key came from, by wallet
 * @returns The records that changed, one per wallet, to store
 */
export async function unwrapHeldGrants(
  grants: WalletGrant[],
  knownUsers: KnownUser[],
  sources: KeySource[] = [],
): Promise<KeySource[]> {
  const { userId, keys } = unlocked()
  const peers = latestPeers(knownUsers)
  const recorded = new Map(sources.map((source) => [source.walletId, source]))
  const byWallet = new Map<string, WalletGrant[]>()
  for (const grant of grants) {
    const arr = byWallet.get(grant.walletId) ?? []
    arr.push(grant)
    byWallet.set(grant.walletId, arr)
  }

  const changed = new Map<string, KeySource>()
  for (const [walletId, stored] of byWallet) {
    let source = recorded.get(walletId)
    if (
      source &&
      !source.dropped &&
      stored.some((grant) => grant.deleted && grant.id === source!.grantId)
    ) {
      source = { ...source, dropped: true }
      changed.set(walletId, source)
    }

    const candidates = stored.filter((grant) => !grant.deleted)
    const recordedGrant =
      source && !source.dropped
        ? { ...source, id: source.grantId, opTime: new Date(0), deleted: false }
        : undefined
    if (recordedGrant) {
      candidates.push(recordedGrant)
    }
    const opened: Opened[] = []
    const unverifiedGrants: { grant: WalletGrant; wrapOpens: boolean }[] = []
    for (const grant of candidates) {
      try {
        opened.push(open(grant, userId, keys, peers))
      } catch (err) {
        console.error(
          `Skipping unreadable grant ${grant.id} on wallet ${walletId}`,
          err,
        )
        if (err instanceof UnverifiedIssuerError) {
          unverifiedGrants.push({ grant, wrapOpens: err.wrapOpens })
        }
      }
    }
    const ownStored = stored.some((grant) => grant.grantedBy === userId)
    const accepted = opened.filter(({ grant }) => {
      if (grant.grantedAt.valueOf() > Date.now() + MAX_CLOCK_SKEW) {
        console.error(
          `Refusing grant ${grant.id} on wallet ${walletId}, which is dated too far ahead of our clock`,
        )
        return false
      }
      if (acceptable(grant, source, userId, ownStored)) {
        return true
      }
      console.error(
        `Refusing grant ${grant.id} on wallet ${walletId}, which would replace the key its current grant gave`,
      )
      return false
    })
    const best = accepted.sort(
      (a, b) =>
        Number(b.grant.grantedBy === userId) -
          Number(a.grant.grantedBy === userId) ||
        b.grant.grantedAt.valueOf() - a.grant.grantedAt.valueOf(),
    )[0]

    // with a key, only a newer grant from the issuer it came from means they reissued it under new keys. an older one is a replay
    // without a key, the grant still opening under our encryption key means the issuer's keys changed. it no longer opening means our own changed, which verifying the issuer doesn't fix
    const reissued = unverifiedGrants.find(({ grant, wrapOpens }) =>
      best
        ? grant.grantedBy === best.grant.grantedBy &&
          grant.grantedAt > best.grant.grantedAt
        : !peers.has(grant.grantedBy) || wrapOpens,
    )
    if (reissued) {
      unverified.set(walletId, reissued.grant.grantedBy)
    } else {
      unverified.delete(walletId)
    }

    if (!best) {
      // a key stays only while the grant it came from still opens, so a refused replay can't take it away
      if (!opened.some(({ grant }) => grant === recordedGrant)) {
        domainKeys.delete(walletId)
      }
      continue
    }
    domainKeys.set(walletId, best.DOM_KEY_W)
    if (!source || source.dropped || !isSource(best.grant, source)) {
      changed.set(walletId, keySource(best.grant))
    }
  }
  return [...changed.values()]
}

/**
 * @throws UnverifiedIssuerError if a peer's grant doesn't verify under their known-users entry, carrying whether it still unwraps under our encryption key
 * @throws If our own grant doesn't verify, or the grant doesn't unwrap under our key
 */
function open(
  grant: WalletGrant,
  userId: string,
  keys: AccountKeys,
  peers: Map<string, KnownUser>,
): Opened {
  const granter = signerOf(grant, userId, keys, peers)
  // casting because only the signature is what vouches for the access level
  const message = grantMessage(grant as SignedGrant, keys.sign.publicKey)
  if (!granter.sign.Verify(grant.signature, message, granter.PK_S)) {
    if (grant.grantedBy === userId) {
      throw new Error('Invalid signature')
    }
    throw new UnverifiedIssuerError('Invalid signature', unwraps(grant, keys))
  }
  return { grant, DOM_KEY_W: unwrapDomainKey(grant, keys.crypt.secretKey) }
}

/**
 * Whether `grant`'s wrapped domain key opens under the current encryption key. The key it gives is thrown away, since only a verified signature vouches for it
 */
function unwraps(grant: WalletGrant, keys: AccountKeys): boolean {
  try {
    unwrapDomainKey(grant, keys.crypt.secretKey)
    return true
  } catch {
    return false
  }
}

/**
 * Whether `grant` may give its wallet's key, given the grant the current key came from
 *
 * @param ownStored Whether a grant we issued ourselves is stored for the wallet
 */
function acceptable(
  grant: WalletGrant,
  source: KeySource | undefined,
  userId: string,
  ownStored: boolean,
): boolean {
  const own = grant.grantedBy === userId
  if (!source) {
    return own || !ownStored
  }
  if (grant.grantedBy !== source.grantedBy) {
    return own && source.grantedBy !== userId
  }
  // whatever key signed it: an issuer who changed their password issues every grant again later, so an older one under their new key is a replay
  return isSource(grant, source) || grant.grantedAt > source.grantedAt
}

function isSource(grant: WalletGrant, source: KeySource): boolean {
  return (
    grant.id === source.grantId && equalBytes(grant.signature, source.signature)
  )
}

/**
 * @throws UnverifiedIssuerError if the granter isn't the current user or a known user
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
    throw new UnverifiedIssuerError(
      `Issued by ${grant.grantedBy}, who isn't a known user`,
    )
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
 * @param existing The grant the peer already has on the wallet, dropped or not, which the new one replaces
 * @throws If the current user doesn't own the wallet, since only its owner issues grants on it (Section 8.2)
 * @throws KeysChangedError if the peer's keys changed since they were verified
 */
export async function shareWallet(
  own: WalletGrant,
  peer: KnownUser,
  accessLevel: AccessLevel,
  existing?: WalletGrant,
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
      grantedAt: existing ? after(existing.grantedAt) : new Date(),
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
      grantMessage(grant as SignedGrant, peer.signingPublicKey),
      keys.sign.publicKey,
    )
  } catch {
    return false
  }
}

/**
 * The grants on `walletId` after a rotation: our own and each one the owner confirmed, rewrapped for the key the wallet is sealed under now and signed again after re-verifying each peer, and every other grant we issued on it dropped (docs/security-whitepaper.md, Sections 7.4 and 8.3)
 *
 * A confirmed grant is issued for the user and access level the owner was shown, whatever the stored row says now. One its holder dropped stays dropped. One to a peer who is no longer a known user, or whose keys changed since they were verified, comes back dropped too. The owner shares the wallet with them again once they verified the new keys
 *
 * @param grants Every grant stored locally, fully synced
 * @param knownUsers The current user's known-users list, fully synced
 * @param keep The grants the owner confirmed keep access, besides our own
 * @returns The rows to write over the stored ones: our own grant first, then the confirmed ones, then the dropped ones
 * @throws If a peer's keys can't be fetched, so a peer isn't dropped for want of a connection
 */
export async function rewrapGrants(
  walletId: string,
  grants: WalletGrant[],
  knownUsers: KnownUser[],
  keep: KeptGrant[],
): Promise<WalletGrant[]> {
  const { userId, keys } = unlocked()
  const DOM_KEY_W = getDomainKey(walletId)
  if (!DOM_KEY_W) {
    throw new Error(`No key held for wallet ${walletId}`)
  }
  const issued = grants.filter(
    (grant) => grant.walletId === walletId && grant.grantedBy === userId,
  )
  const own = issued.find((grant) => grant.userId === userId && !grant.deleted)
  if (!own) {
    throw new Error('Only the owner of a wallet rotates it')
  }
  const peers = latestPeers(knownUsers)
  const rewrapped: WalletGrant[] = [
    { ...own, ...issue(ownGrant(own), DOM_KEY_W, keys) },
  ]

  for (const kept of keep) {
    const stored = issued.find((grant) => grant.id === kept.id)
    // our own grant is rewrapped above, whatever the list says
    if (stored?.deleted || kept.userId === userId) {
      continue
    }
    const grant: Grant = {
      walletId,
      userId: kept.userId,
      grantedBy: userId,
      accessLevel: kept.accessLevel as AccessLevel,
      grantedAt: stored ? after(stored.grantedAt) : new Date(),
    }
    const row = { opTime: new Date(), ...stored, id: kept.id, deleted: false }
    const peer = peers.get(kept.userId)
    try {
      if (!peer) {
        throw new Error(`${kept.userId} isn't a known user`)
      }
      const grantee = await reverify(peer)
      rewrapped.push({ ...row, ...issue(grant, DOM_KEY_W, keys, grantee) })
    } catch (err) {
      if (peer && !(err instanceof KeysChangedError)) {
        throw err
      }
      console.error(`Dropping the grant of ${kept.userId}`, err)
      if (stored) {
        rewrapped.push({ ...stored, deleted: true })
      }
    }
  }

  const kept = new Set(keep.map((grant) => grant.id))
  for (const grant of issued) {
    if (grant.userId !== userId && !grant.deleted && !kept.has(grant.id)) {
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
    stored.value!.username,
    keys.salt,
    keys.suite,
  )
  if (!equalBytes(derived.authKey, keys.authKey)) {
    throw new Error('Wrong password')
  }
  return derived
}

/**
 * Our own grant `grant`, issued again later and always letting us write, whatever access level the server serves it with
 */
function ownGrant(grant: WalletGrant): Grant {
  return {
    walletId: grant.walletId,
    userId: grant.userId,
    grantedBy: grant.grantedBy,
    accessLevel: 'write',
    grantedAt: after(grant.grantedAt),
  }
}

/**
 * Later than `opTime`, so last-write-wins lets a rewritten row replace the stored one
 */
function after(opTime: Date): Date {
  return new Date(Math.max(Date.now(), opTime.valueOf() + 1))
}

/**
 * The keys `newPassword` derives under a new salt, for `changePassword`. Separate, so the rotations the change is followed by can be stored under them first (docs/security-whitepaper.md, Section 5.4)
 */
export function nextAccountKeys(newPassword: string): AccountKeys {
  unlocked()
  return deriveAccountKeys(
    new TextEncoder().encode(newPassword),
    stored.value!.username,
    PRG(SALT_LENGTH),
  )
}

/**
 * Replace the current keys with `next`, along with everything wrapped, signed or sealed under the old ones, in one request (docs/security-whitepaper.md, Section 5.4). Every other session is logged out
 *
 * The caller then rotates the domain key of every wallet the user owns under the new keys, using `$rotation.rotate` (Section 5.4, step 6)
 *
 * The grants the current user issued to themselves are rewrapped for the new encryption key and signed again, issued later than the ones they replace. Grants to peers are sent as stored, since signing them again would vouch for key material the server could have swapped: the rotations that follow issue them again under the new keys. The known-users list is sealed under the new known-user key.
 *
 * A grant someone else issued to the current user was signed over the old signing key and no longer verifies, so its wallet stays unreadable until the granter verifies the new one and shares it again
 *
 * @param next From `nextAccountKeys`
 * @param grants Every grant stored locally, fully synced
 * @param knownUsers The current user's known-users list, fully synced
 * @returns The rows it rewrote, to store as received
 * @throws If `password` isn't the current one, no key is held for a wallet the user owns, or the server refused
 */
export async function changePassword(
  password: string,
  next: AccountKeys,
  grants: WalletGrant[],
  knownUsers: KnownUser[],
): Promise<Rekeyed> {
  const { userId } = unlocked()
  const current = checkPassword(password)

  const rekeyedGrants: WalletGrant[] = []
  for (const grant of grants) {
    if (grant.grantedBy !== userId || grant.deleted) {
      continue
    }
    if (grant.userId !== userId) {
      // the server checks every grant is sent, and last-write-wins keeps it as stored
      rekeyedGrants.push(grant)
      continue
    }
    const DOM_KEY_W = getDomainKey(grant.walletId)
    if (!DOM_KEY_W) {
      throw new Error(`No key held for wallet ${grant.walletId}`)
    }
    rekeyedGrants.push({
      ...grant,
      ...issue(ownGrant(grant), DOM_KEY_W, next),
      opTime: after(grant.opTime),
    })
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
