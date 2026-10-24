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
import { resetPreferences } from './preferences'
import { fromBase64, toBase64 } from '../utils'

export interface Session {
  token: string
  userId: string
  username: string
  /**
   * True if the user trusts this device. We log out an untrusted session and clear the local database when the tab closes
   */
  trusted: boolean
  /**
   * Salt of the account as base64. Used by `unlock` to derive the keys again
   */
  salt: string
  /**
   * Account suite. Used by `unlock` to derive the keys again
   */
  cipherSuite: string
  /**
   * As base64. `unlock` compares it to the derived key to check the password
   */
  signingPublicKey: string
}

/**
 * Access to the local database. Attached by the sync plugin, so this module doesn't import the database
 */
export interface LocalData {
  /**
   * Count local changes the server hasn't acknowledged yet. Synchronous, so an unload handler can call it
   */
  pending(): number
  /**
   * Count revoked wallets whose rows are still stored locally. Synchronous, so an unload handler can call it
   */
  revoked(): number
  /**
   * Returns true if the local database has writes that aren't on disk yet. Synchronous, so an unload handler can call it
   */
  unflushed(): boolean
  /**
   * Stop syncing, and delete every synced row, cursor and queued change
   */
  clear(): Promise<void>
}

/**
 * Known user before it is stored
 */
export type VerifiedPeer = Omit<KnownUser, 'id' | 'opTime' | 'deleted'>

/**
 * Thrown when the server publishes different keys for a peer than the ones they were verified with (docs/security-whitepaper.md, Section 7.4)
 *
 * Either the peer changed their password, or the server is substituting keys. We can't tell which
 */
export class KeysChangedError extends Error {
  constructor(readonly peer: KnownUser) {
    super(
      `The keys of ${peer.nickname} changed since they were verified, verify them again with a new greeting link`,
    )
  }
}

/**
 * Thrown when the issuer of a grant isn't a known user, or the grant's signature doesn't match their known keys
 */
class UnverifiedIssuerError extends Error {
  constructor(
    message: string,
    /**
     * True if the grant still unwraps with the current encryption key. Then the issuer's keys changed, otherwise the current user's keys changed
     *
     * Always false when the issuer isn't a known user, because we don't unwrap the grant
     */
    readonly wrapOpens = false,
  ) {
    super(message)
  }
}

/**
 * Rows rewritten by `changePassword`, as the server now stores them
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
 * Session stored in `localStorage`. Survives a reload, unlike the keys
 */
const stored = ref<Session | null>(read())

// in memory only, so a reload asks for the password again
const accountKeys = shallowRef<AccountKeys | null>(null)

/**
 * Unwrapped wallet domain keys by wallet id (docs/security-whitepaper.md, Section 6.1)
 */
// shallow, so the map is reactive without turning the keys into proxies
const domainKeys = shallowReactive(new Map<string, Uint8Array>())

/**
 * New domain keys of the wallets this device is rotating, by wallet id. They win over `domainKeys` until the rotation completes (docs/security-whitepaper.md, Section 8.3)
 */
const rotatingKeys = shallowReactive(new Map<string, Uint8Array>())

/**
 * Issuer user id by wallet id, for wallets whose grant waits for the user to verify its issuer
 *
 * Either the issuer isn't a known user, or they reissued the grant with keys that don't match their known user
 */
const unverified = shallowReactive(new Map<string, string>())

function clearDomainKeys() {
  domainKeys.clear()
  rotatingKeys.clear()
  unverified.clear()
}

let localData: LocalData | undefined

/**
 * The logged-in user. Null until their keys are derived, even when a session survived a reload
 */
export const session = computed(() => (accountKeys.value ? stored.value : null))

/**
 * The session that survived a reload, until `unlock` derives its keys again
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
 * `fetch` of `authenticatedClient`. Ends the session when the server answers 401, so callers don't have to check
 *
 * Exported for tests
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
 * Get the request client with the current session's token. Any request answered with 401 ends the session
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
 * Count local changes the server hasn't acknowledged yet. Logging out an untrusted device loses them
 */
export function pendingChanges(): number {
  return localData?.pending() ?? 0
}

/**
 * Count revoked wallets whose rows are still stored locally. Logging out an untrusted device loses them
 */
export function revokedWallets(): number {
  return localData?.revoked() ?? 0
}

/**
 * Returns true if the local database has writes that aren't on disk yet. Closing the tab that holds the database loses them
 */
export function unflushedWrites(): boolean {
  return localData?.unflushed() ?? false
}

/**
 * How many times we stopped the user from leaving the page, so the interface can explain why
 */
// a count instead of a boolean, so two attempts in a row still change the value twice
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
 * Store a session the server issued, with its keys. Clears the local database first if it holds another user's data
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
 * Forget every key, the local database, the preferences and the session, without telling the server
 *
 * We forget the session last. If clearing the database fails, the session stays, so the next logout or login clears the database again
 */
export async function endSession() {
  accountKeys.value = null
  clearDomainKeys()
  await localData?.clear()
  resetPreferences()
  stored.value = null
  persist(null)
}

/**
 * True once the server refused the stored session and we forgot it
 *
 * That happens when the session expired, or another device changed the password. Whoever tells the user sets it back to false
 */
export const loggedOutElsewhere = ref(false)

let refusing = false

/**
 * Forget a session the server refused, and set `loggedOutElsewhere` so the user learns why they are logged out
 *
 * Changes not uploaded yet are lost with the database. They can't be uploaded anyway, because the keys of this device are outdated
 */
export async function endRefusedSession() {
  // several requests can get a 401 before the session is forgotten
  // without `refusing`, the user would be told twice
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
 * Ask the server if the stored session is still valid, and forget it through `endRefusedSession` if not
 *
 * Needs no keys, so a locked session can check before the user types an outdated password. When the server can't be reached, we keep the session, so an offline device still works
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
 * Follow changes another tab made to the stored session
 *
 * When another tab logs out, we forget the keys. When another tab changes the password or logs in as someone else, we lock this tab, so the user types the new password
 */
export function onStorage(event: Pick<StorageEvent, 'key' | 'newValue'>) {
  if (event.key !== STORAGE_KEY) {
    return
  }
  if (event.newValue === null) {
    accountKeys.value = null
    clearDomainKeys()
    // the tab that logged out already cleared the shared database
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
 * Get the keys of an account as the server stores them (docs/security-whitepaper.md, Section 5.2)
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
 * @param trusted True if the session and the local database outlive the tab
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
 * Log in with the account suite of the user (docs/security-whitepaper.md, Section 5.3)
 *
 * @param trusted True if the session and the local database outlive the tab
 * @throws Error if the server sends a salt that isn't `SALT_LENGTH` bytes, or a suite `resolveLoginSuite` refuses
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
 * Derive the keys again for a session that survived a reload, without the server (docs/security-whitepaper.md, Section 5.3)
 *
 * @throws Error if there is no session to unlock, or `password` is wrong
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
 * End the session on the server, and forget it and the local database even if the server can't be reached. Changes not uploaded yet are lost
 */
export async function logout() {
  const token = stored.value?.token
  // both start in parallel, because an unload can end the page before either finishes
  // if clearing fails, the session stays stored, so the next start logs out again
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
 * Returns true if unloading the page would lose data. Used to toggle the `beforeunload` event
 *
 * An untrusted device loses its pending changes and the rows of revoked wallets. Those rows may be incomplete, but warning is better than losing them
 */
export function unloadLosesChanges(): boolean {
  // unflushed writes matter on every device, because the next start may be offline and needs them on disk
  return (
    unflushedWrites() ||
    (untrustedSession() && (pendingChanges() > 0 || revokedWallets() > 0))
  )
}

/**
 * Returns true if the stored session is untrusted. Closing the tab discards it with the local database
 */
export function untrustedSession(): boolean {
  return stored.value?.trusted === false
}

/**
 * Log out if the session is untrusted
 *
 * Called on pagehide, before unloading or entering the back/forward cache. Also called on startup and on pageshow, in case a tab closed before its logout finished
 */
export async function discardUntrusted() {
  if (untrustedSession()) {
    await logout()
  }
}

/**
 * Returns true if `PK_S` is the current user's signing key
 */
export function holdsSigningKey(PK_S: Uint8Array): boolean {
  const keys = accountKeys.value
  return keys !== null && equalBytes(keys.sign.publicKey, PK_S)
}

export function getDomainKey(walletId: string): Uint8Array | undefined {
  return rotatingKeys.get(walletId) ?? domainKeys.get(walletId)
}

/**
 * Returns true if we hold a domain key for `walletId`. Reactive
 */
export function hasDomainKey(walletId: string): boolean {
  return getDomainKey(walletId) !== undefined
}

export function setDomainKey(walletId: string, key: Uint8Array) {
  domainKeys.set(walletId, key)
}

/**
 * Get the user id of the issuer the user must verify before opening `walletId`. Reactive
 */
export function unverifiedIssuer(walletId: string): string | undefined {
  return unverified.get(walletId)
}

/**
 * Get the wallets waiting for the user to verify an issuer
 */
export function unverifiedWallets(): string[] {
  return [...unverified.keys()]
}

export function forgetDomainKey(walletId: string) {
  domainKeys.delete(walletId)
  unverified.delete(walletId)
}

/**
 * Returns true if we seal the rows of `walletId` under the new key of a rotation this device runs
 */
export function hasRotatingKey(walletId: string): boolean {
  return rotatingKeys.has(walletId)
}

/**
 * Use `key` for the rows of `walletId` while this device rotates it. Without `key`, go back to the key of its grants
 */
export function setRotatingKey(walletId: string, key?: Uint8Array) {
  if (key) {
    rotatingKeys.set(walletId, key)
  } else {
    rotatingKeys.delete(walletId)
  }
}

export function getKnownUserKey(): Uint8Array | undefined {
  return accountKeys.value?.knownUserKey
}

/**
 * Wrap `DOM_KEY_W` for the grantee and sign `grant` (docs/security-whitepaper.md, Section 8.1)
 *
 * @param grantee Keys of the peer. Undefined for a grant to the granter themselves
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
 * Get the key source of a grant to ourselves this device just wrote (docs/security-whitepaper.md, Section 8.1)
 *
 * Stored with the grant, so a replayed older grant can't win before the server sends it back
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
 * Create a domain key for a new wallet, and a grant to ourselves that claims it on the server (docs/security-whitepaper.md, Sections 6.1 and 8.1)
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
 * Get the highest version of each known user, by user id. A lower version may be a replay (docs/security-whitepaper.md, Section 7.4)
 *
 * A peer whose highest version is deleted is left out, even if an older version isn't deleted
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
 * Fetch the public keys of `userId`, and check that `PK_S` signed `PK_E`
 *
 * `PK_S` itself isn't verified yet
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
 * Fetch the public keys of `peer`, and check they are the keys `peer` was verified with (docs/security-whitepaper.md, Section 7.4)
 *
 * @throws KeysChangedError if the keys differ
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
 * Result of checking a peer's public keys against their known user (docs/security-whitepaper.md, Section 7.4)
 */
export enum PeerCheck {
  VERIFIED,
  CHANGED,
  /**
   * The server didn't answer, so we don't know
   */
  UNREACHABLE,
}

/**
 * Run `reverify` and return the result instead of throwing
 *
 * Any error from a server that answered is `CHANGED`, so a server can't hide a key substitution behind an error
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
 * Returns true if `err` means the server couldn't answer, like a network error or a 5xx
 */
function unanswered(err: unknown): boolean {
  if (err instanceof APIError) {
    return (
      err.status >= 500 ||
      err.code === ErrCode.Unavailable ||
      err.code === ErrCode.DeadlineExceeded
    )
  }
  // fetch throws a TypeError when it can't reach the server
  return err instanceof TypeError
}

/**
 * Get the fragment of a greeting link for the current user under `nickname` (docs/security-whitepaper.md, Section 7.2)
 */
export function greetingLink(nickname: string): string {
  const { userId, keys } = unlocked()
  return encodeGreeting(createGreeting(userId, keys.sign.publicKey, nickname))
}

/**
 * Check a greeting link against the public keys of its user, and return a known user for them (docs/security-whitepaper.md, Sections 7.2 and 7.3)
 *
 * The known user gets the next version after every stored version, so a replayed older entry loses
 *
 * @param fragment Fragment of the greeting link
 * @param nickname Defaults to the nickname of the link
 * @param knownUsers Every known user of the current user, fully synced
 * @throws Error if the public keys don't match the link, or the link is the current user's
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
 * Verified grant with its unwrapped domain key
 */
interface Opened {
  grant: WalletGrant
  DOM_KEY_W: Uint8Array
}

/**
 * Verify the grants the current user holds, and unwrap one domain key per wallet (docs/security-whitepaper.md, Section 8.1)
 *
 * Each wallet keeps the grant its key came from, its key source. A different grant only replaces it when it is newer and from the same issuer, or when it is a grant to ourselves replacing a peer's grant. So a replayed older grant can't change the key
 *
 * @param grants Grants the current user holds, including deleted ones
 * @param knownUsers Every known user of the current user
 * @param sources Key source of each wallet
 * @returns Key sources that changed, to store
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
    // a dropped source forgets the key but stays recorded, so an older grant is still refused
    if (
      source &&
      !source.dropped &&
      stored.some((grant) => grant.deleted && grant.id === source!.grantId)
    ) {
      source = { ...source, dropped: true }
      changed.set(walletId, source)
    }

    // the source is a candidate too, so its key survives a replay that overwrote its row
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
      // a grant dated too far ahead is checked again on a later pass. it never becomes the source, so it can't raise the date later grants have to beat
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

    // with a key, a newer unverified grant from the same issuer means they reissued it with new keys. an older one is a replay
    // without a key, an unverified grant that still unwraps means the issuer's keys changed
    // if it doesn't unwrap, our own keys changed, and verifying the issuer wouldn't help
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
      // keep the key while its source still opens, so a refused replay can't remove it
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
 * Verify the signature of `grant` and unwrap its domain key
 *
 * @throws UnverifiedIssuerError if the signature of a peer's grant doesn't match their known user
 * @throws Error if our own grant has an invalid signature, or the grant doesn't unwrap with our key
 */
function open(
  grant: WalletGrant,
  userId: string,
  keys: AccountKeys,
  peers: Map<string, KnownUser>,
): Opened {
  const granter = signerOf(grant, userId, keys, peers)
  // casting, because the signature is what makes the access level trustworthy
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
 * Returns true if `grant` unwraps with the current encryption key. We discard the key, because the signature wasn't verified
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
 * Returns true if `grant` may replace `source` as the key source of its wallet
 *
 * @param ownStored True if a grant we issued is stored for the wallet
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
  // an issuer who changes their password issues every grant again later, so an older grant is a replay whatever key signed it
  return isSource(grant, source) || grant.grantedAt > source.grantedAt
}

function isSource(grant: WalletGrant, source: KeySource): boolean {
  return (
    grant.id === source.grantId && equalBytes(grant.signature, source.signature)
  )
}

/**
 * Get the signer and signing key of the issuer of `grant`
 *
 * @throws UnverifiedIssuerError if the issuer isn't the current user or a known user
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
 * Create a grant for a known user on a wallet we own, after checking their public keys again (docs/security-whitepaper.md, Sections 7.4 and 8.1)
 *
 * The peer can only open it once they verified the current user too
 *
 * @param own The current user's own grant on the wallet
 * @param existing The peer's existing grant on the wallet, dropped or not. The new grant replaces it
 * @throws Error if the current user doesn't own the wallet (docs/security-whitepaper.md, Section 8.2)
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
 * Returns true if the current user issued `grant` for the signing key `peer` was verified with
 *
 * A grant issued before the peer changed their password is wrapped for their old key, so sharing again needs a rotation (docs/security-whitepaper.md, Section 5.4)
 */
export function issuedFor(grant: WalletGrant, peer: KnownUser): boolean {
  const { keys } = unlocked()
  try {
    return keys.suite.sign.Verify(
      grant.signature,
      // casting, because the signature is what makes the access level trustworthy
      grantMessage(grant as SignedGrant, peer.signingPublicKey),
      keys.sign.publicKey,
    )
  } catch {
    return false
  }
}

/**
 * Rewrite the grants on `walletId` after a rotation (docs/security-whitepaper.md, Sections 7.4 and 8.3)
 *
 * We rewrap our own grant and every grant in `keep` with the new domain key, and drop every other grant we issued. A kept grant uses the user and access level the owner confirmed. We also drop a kept grant when its holder dropped it, or its peer isn't a known user anymore or changed keys
 *
 * @param grants Every grant stored locally, fully synced
 * @param knownUsers Every known user of the current user, fully synced
 * @param keep Grants the owner confirmed, besides our own
 * @returns Rows to write: our own grant, then the kept grants, then the dropped grants
 * @throws Error if a peer's keys can't be fetched, so a network error doesn't drop a peer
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
    // our own grant was rewrapped above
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
 * Derive the keys of `password`, and check they match the current session's keys
 *
 * @throws Error if `password` is wrong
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
 * Issue our own grant again with a later date and write access, whatever access level the server sent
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
 * Get a date later than `opTime`, so last-write-wins accepts a rewritten row
 */
function after(opTime: Date): Date {
  return new Date(Math.max(Date.now(), opTime.valueOf() + 1))
}

/**
 * Derive the keys of `newPassword` with a new salt, for `changePassword` (docs/security-whitepaper.md, Section 5.4)
 *
 * Separate from `changePassword`, so the rotations that follow can be stored with the new keys first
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
 * Replace the current keys with `next`, and every row that depends on them, in one request. Logs out every other session (docs/security-whitepaper.md, Section 5.4)
 *
 * The caller then rotates every wallet the user owns with `$rotation.rotate`. A grant a peer issued to the current user stops verifying, until the peer verifies the new keys and shares the wallet again
 *
 * @param next From `nextAccountKeys`
 * @param grants Every grant stored locally, fully synced
 * @param knownUsers Every known user of the current user, fully synced
 * @returns Rewritten rows, to store as received
 * @throws Error if `password` is wrong, a domain key of an owned wallet is missing, or the server refused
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
      // signing a peer's grant again would vouch for keys the server could have swapped. the rotations that follow issue it again
      // the server requires every grant, and last-write-wins keeps this one as stored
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
