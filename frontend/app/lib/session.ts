import { concatBytes, equalBytes } from '@noble/ciphers/utils.js'
import { computed, ref } from 'vue'
import type { KeptGrant, KnownUser, WalletGrant } from '../db/schema'
import { encode } from '../sync/codec'
import { syncTables } from '../sync/registry'
import type { UserRows } from '../sync/store'
import { APIError, ErrCode, type sessions, type users } from './client'
import {
  deriveAccountKeys,
  expandAccountKeys,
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
  wrapDomainKey,
  type AccessLevel,
  type Grant,
  type SignedGrant,
} from './crypto/grant'
import { PRG } from './crypto/primitives'
import { SALT_LENGTH } from './shared'
import { NetworkError, TranslatedError } from './errors'
import getRequestClient, { requestFetch } from './getRequestClient'
import {
  account,
  clearDomainKeys,
  getDomainKey,
  latestPeers,
  setDomainKey,
} from './keyring'
import { forgetHomeSnapshot } from './homeSnapshot'
import { forgetPayments } from './paymentFiles'
import { resetPreferences } from './preferences'
import { forgetSyncReminder } from './syncReminder'
import { claimDebugLog, forgetDebugLog } from './debugLog'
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
  /**
   * Stop syncing, copy every wallet the account held into a wallet of this device only, and delete everything else the account synced
   */
  detachFromAccount(): Promise<void>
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
export class KeysChangedError extends TranslatedError {
  constructor(readonly peer: KnownUser) {
    super(
      'peerKeysChanged',
      `The keys of ${peer.nickname} changed since they were verified, verify them again with a new greeting link`,
      { nickname: peer.nickname },
    )
  }
}

interface PeerKeys {
  cipherSuite: string
  suite: AccountSuite
  PK_E: Uint8Array
  PK_S: Uint8Array
}

/**
 * Key of the session in `localStorage`, and in the apps, of its copy in the phone's secure storage
 */
const STORAGE_KEY = 'nt1:wallet:session'

/**
 * Parse a stored session. Null if `text` holds no session we can unlock
 */
function parse(text: unknown): Session | null {
  try {
    const session =
      typeof text === 'string' ? (JSON.parse(text) as Session | null) : null
    // a session stored without signingPublicKey can't be unlocked, so the user has to log in again
    return session?.signingPublicKey ? session : null
  } catch {
    return null
  }
}

function read(): Session | null {
  // prerendering runs in Node. Reading Node's experimental localStorage prints a warning
  if (import.meta.server) {
    return null
  }
  try {
    return parse(localStorage.getItem(STORAGE_KEY))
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

let localData: LocalData | undefined

/**
 * The logged-in user. Null until their keys are derived, even when a session survived a reload
 */
export const session = computed(() => (account.value ? stored.value : null))

/**
 * The session that survived a reload, until `unlock` derives its keys again
 */
export const lockedSession = computed(() =>
  account.value ? null : stored.value,
)

/**
 * True if this device holds no session. A locked session counts as logged in, since UnlockModal unlocks it in place
 */
export const loggedOut = computed(() => !stored.value)

function unlocked() {
  if (!stored.value || !account.value) {
    throw new Error('Not logged in')
  }
  return { userId: stored.value.userId, keys: account.value.keys }
}

/**
 * `fetch` of `authenticatedClient`. Ends the session when the server answers 401, so callers don't have to check
 *
 * Exported for tests
 */
export async function authenticatedFetch(
  ...[input, init]: Parameters<typeof fetch>
): Promise<Response> {
  const response = await requestFetch(input, init)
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

/**
 * Key of the secret the apps keep in the phone's secure storage: `masterKey` followed by `authKey`, as base64
 */
const DEVICE_SECRET_KEY = 'nt1:wallet:keys'

// returns the module rather than the plugin. a promise resolving to a Capacitor plugin calls the plugin's `then`, which no plugin implements, so the promise never settles
async function deviceStorage() {
  return import('@aparajita/capacitor-secure-storage')
}

/**
 * Hold the keys of the user. In the apps, also keep the session and the secret of its keys in the phone, so the next start unlocks by itself even after the system cleared the browser storage
 */
async function openAccount(current: Session, keys: AccountKeys) {
  account.value = { userId: current.userId, keys }
  if (!import.meta.native) {
    return
  }
  try {
    const { SecureStorage } = await deviceStorage()
    // the session first. If saving the secret fails, the old secret doesn't match the new session, so the user types their password at the next start
    await SecureStorage.set(STORAGE_KEY, JSON.stringify(current))
    // a logout during the first write already deleted the copy, so we stop
    if (account.value?.keys !== keys) {
      return
    }
    await SecureStorage.set(
      DEVICE_SECRET_KEY,
      toBase64(concatBytes(keys.masterKey, keys.authKey)),
    )
  } catch (err) {
    console.error('Failed to store the session on the device', err)
    // the copy of a previous session must not come back at the next start
    await forgetOnDevice().catch((err) =>
      console.error('Failed to delete the session stored on the device', err),
    )
  }
}

/**
 * In the apps, delete the session and the secret kept in the phone
 *
 * @throws Error if the phone failed to delete either of them
 */
async function forgetOnDevice() {
  if (!import.meta.native) {
    return
  }
  const { SecureStorage } = await deviceStorage()
  const results = await Promise.allSettled([
    SecureStorage.remove(STORAGE_KEY),
    SecureStorage.remove(DEVICE_SECRET_KEY),
  ])
  const failed = results.find((result) => result.status === 'rejected')
  if (failed) {
    throw failed.reason
  }
}

/**
 * In the apps, bring back the session kept in the phone when the system cleared the browser storage. iOS does that when the phone runs low on space
 */
export async function restoreSession() {
  if (!import.meta.native || stored.value) {
    return
  }
  let copy: unknown
  try {
    copy = await (await deviceStorage()).SecureStorage.get(STORAGE_KEY)
  } catch (err) {
    console.error('Failed to read the session stored on the device', err)
    return
  }
  const restored = parse(copy)
  if (!restored) {
    return
  }
  claimDebugLog(restored.userId)
  stored.value = restored
  persist(restored)
}

/**
 * True while `unlockFromDevice` reads the phone's secure storage. The unlock modal waits for it
 */
export const unlockingFromDevice = ref(false)

/**
 * In the apps, derive the keys of the stored session again from the secret kept in the phone, without the password
 *
 * @returns True if the session is unlocked. False if the phone holds no secret for it, such as after a backup was restored on another phone
 */
export async function unlockFromDevice(): Promise<boolean> {
  const current = stored.value
  if (!import.meta.native || !current) {
    return false
  }
  let secret: unknown
  unlockingFromDevice.value = true
  try {
    secret = await (await deviceStorage()).SecureStorage.get(DEVICE_SECRET_KEY)
  } catch (err) {
    // the phone's key that encrypts the storage never leaves it, so data restored from a backup can't be read
    console.error('Failed to read the keys stored on the device', err)
    return false
  } finally {
    unlockingFromDevice.value = false
  }
  if (typeof secret !== 'string' || stored.value !== current || account.value) {
    return false
  }
  const bytes = fromBase64(secret)
  const keys = expandAccountKeys(
    bytes.slice(0, 64),
    bytes.slice(64),
    current.username,
    fromBase64(current.salt),
    resolveAccountSuite(current.cipherSuite),
  )
  // the secret of an earlier session, such as before the password changed on another device
  if (!equalBytes(keys.sign.publicKey, fromBase64(current.signingPublicKey))) {
    return false
  }
  clearDomainKeys()
  account.value = { userId: current.userId, keys }
  // apps installed before we kept the session copy only hold the secret, so we add the copy
  try {
    const { SecureStorage } = await deviceStorage()
    await SecureStorage.set(STORAGE_KEY, JSON.stringify(current))
  } catch (err) {
    console.error('Failed to store the session on the device', err)
  }
  return true
}

async function remember(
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
  await openAccount(stored.value, keys)
}

/**
 * Store a session the server issued, with its keys. Clears the local database and the queued Apple Pay payments first if they are another user's
 */
export async function startSession(
  issued: Pick<sessions.IssuedSession, 'token' | 'userId'>,
  username: string,
  keys: AccountKeys,
  trusted = true,
) {
  if (stored.value && stored.value.userId !== issued.userId) {
    await localData?.clear()
    await forgetPayments()
  }
  claimDebugLog(issued.userId)
  clearDomainKeys()
  forgetSyncReminder()
  await remember(
    { token: issued.token, userId: issued.userId, username, trusted },
    keys,
  )
}

/**
 * Forget every key, the local database, the preferences and the session, without telling the server
 *
 * We forget the session last. If clearing the database fails, the session stays, so the next logout or login clears the database again
 */
export async function endSession() {
  await forgetSession(async () => {
    await localData?.clear()
    resetPreferences()
    await forgetPayments()
  })
}

/**
 * Keep the wallets on this device as wallets without an account, and forget every key, everything else the account synced and the session. Called once the account is deleted on the server
 *
 * The preferences stay, since the user goes on using this device
 */
export async function switchToOffline() {
  await forgetSession(async () => {
    await localData?.detachFromAccount()
  })
}

/**
 * Delete the account through `deleteAccount`, then switch to offline
 *
 * Deleting the account ends the session, and the server refuses the requests still running. `endRefusedSession` ignores those refusals while we delete, so we switch only once
 */
export async function deleteAndSwitchToOffline(
  deleteAccount: () => Promise<void>,
) {
  refusing = true
  try {
    await deleteAccount()
    await switchToOffline()
  } finally {
    refusing = false
  }
}

/**
 * Forget the keys, run `forgetLocal`, delete the session kept in the phone, then forget the session. If a step fails, the session stays, so the next try runs the steps again
 */
async function forgetSession(forgetLocal: () => Promise<void>) {
  account.value = null
  clearDomainKeys()
  await forgetLocal()
  forgetHomeSnapshot()
  // before the browser storage, so a session we forget can't come back from the phone
  await forgetOnDevice()
  stored.value = null
  persist(null)
}

/**
 * True once the server refused the stored session and we forgot it
 *
 * That happens when the session expired, or another device changed the password. Whoever tells the user sets it back to false
 */
export const loggedOutElsewhere = ref(false)

/**
 * True once the account was deleted, such as by the cleanup, and this device switched to offline
 *
 * Whoever tells the user sets it back to false
 */
export const accountDeleted = ref(false)

let refusing = false

/**
 * Forget a session the server refused, and set `loggedOutElsewhere` so the user learns why they are logged out
 *
 * Changes not uploaded yet are lost with the database. They can't be uploaded anyway, because the keys of this device are outdated
 *
 * When the account no longer exists, a trusted device switches to offline instead and sets `accountDeleted`. While the server can't say whether it exists, we keep everything, and the next refused request asks again
 */
export async function endRefusedSession() {
  // several requests can get a 401 before the session is forgotten
  // without `refusing`, the user would be told twice
  if (!stored.value || refusing) {
    return
  }
  refusing = true
  try {
    const { userId, trusted } = stored.value
    // an untrusted device keeps nothing once its session ends
    const exists = trusted ? await accountExists(userId) : true
    if (exists === undefined) {
      return
    }
    if (exists) {
      await endSession()
      loggedOutElsewhere.value = true
    } else {
      await switchToOffline()
      accountDeleted.value = true
    }
  } finally {
    refusing = false
  }
}

/**
 * Ask the server whether the account `userId` still exists. Undefined if it didn't answer either way
 */
async function accountExists(userId: string): Promise<boolean | undefined> {
  try {
    await getRequestClient().users.getPublishedKeys(userId)
    return true
  } catch (err) {
    // a proxy answering 404 for a server that is down sends no details, so only our server's answer means deleted
    if (
      err instanceof APIError &&
      err.code === ErrCode.NotFound &&
      err.details?.i18n === 'userNotFound'
    ) {
      return false
    }
    return undefined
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
    account.value = null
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
    account.value = null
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
 * @returns When the open beta ends, null outside it, and how many months the account got with an open beta seat, null without one
 */
export async function signup(
  username: string,
  password: string,
  trusted = true,
  invite?: string,
) {
  const keys = deriveAccountKeys(
    new TextEncoder().encode(password),
    username,
    PRG(SALT_LENGTH),
  )
  const issued = await getRequestClient().users.signup({
    username,
    ...registration(keys),
    invite,
  })
  await startSession(issued, username, keys, trusted)
  return { openBetaEnd: issued.openBetaEnd, freeMonths: issued.freeMonths }
}

/**
 * Log in with the account suite of the user (docs/security-whitepaper.md, Section 5.3)
 *
 * @param trusted True if the session and the local database outlive the tab
 * @returns When the open beta ends, or null outside it
 * @throws Error if the server sends a salt that isn't `SALT_LENGTH` bytes, or a suite `resolveAccountSuite` refuses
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
    resolveAccountSuite(cipherSuite),
  )
  const issued = await client.sessions.login({
    username,
    authKey: toBase64(keys.authKey),
  })
  await startSession(issued, username, keys, trusted)
  return issued.openBetaEnd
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
    throw new TranslatedError('wrongPassword', 'Wrong password')
  }
  clearDomainKeys()
  await openAccount(current, keys)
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
    forgetDebugLog()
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
    throw new TranslatedError(
      'publishedKeysInvalid',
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
  return err instanceof NetworkError
}

/**
 * Get the fragment of a greeting link for the current user under `nickname` (docs/security-whitepaper.md, Section 7.2)
 */
export function greetingLink(nickname: string): string {
  const { userId, keys } = unlocked()
  return encodeGreeting(
    createGreeting(
      userId,
      keys.sign.publicKey,
      keys.suite.cipherSuite,
      nickname,
    ),
  )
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
    throw new TranslatedError(
      'greetingIntroducesYou',
      'This greeting link introduces you',
    )
  }
  const keys = await publishedKeys(greeting.userId)
  if (!introduces(greeting, keys.PK_S, keys.cipherSuite)) {
    throw new TranslatedError(
      'greetingKeysMismatch',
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
 * A grant issued before the peer changed their password is wrapped for their old key. Sharing again then goes through a rotation (docs/security-whitepaper.md, Section 5.4)
 */
export function issuedFor(grant: WalletGrant, peer: KnownUser): boolean {
  const { keys } = unlocked()
  return keys.suite.sign.Verify(
    grant.signature,
    // casting, because the signature is what makes the access level trustworthy
    grantMessage(grant as SignedGrant, peer.signingPublicKey),
    keys.sign.publicKey,
  )
}

/**
 * Rewrite the grants on `walletId` after a rotation (docs/security-whitepaper.md, Sections 7.4 and 8.3)
 *
 * We rewrap our own grant and every grant in `keep` with the new domain key, and drop every other grant we issued. A kept grant gets the user and access level the owner confirmed. We issue it even if it was dropped, because sharing again with a peer whose keys changed goes through here. We drop a kept grant when its peer isn't a known user anymore or changed keys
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
    if (kept.userId === userId) {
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
      if (stored && !stored.deleted) {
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
    throw new TranslatedError('wrongPassword', 'Wrong password')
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
 * @param rows Every row of the current user stored locally, fully synced, deleted ones included
 * @returns Rewritten rows, as the server now stores them
 * @throws Error if `password` is wrong, a domain key of an owned wallet is missing, or the server refused
 */
export async function changePassword(
  password: string,
  next: AccountKeys,
  { grants, knownUsers, importTemplates, seenTips }: UserRows,
): Promise<UserRows> {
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
  const rekeyedTemplates = importTemplates.map((template) => ({
    ...template,
    opTime: after(template.opTime),
  }))
  const rekeyedTips = seenTips.map((tip) => ({
    ...tip,
    opTime: after(tip.opTime),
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
        encode(syncTables.known_users, peer, undefined, next.userKey),
      ),
    ),
    importTemplates: await Promise.all(
      rekeyedTemplates.map((template) =>
        encode(syncTables.import_templates, template, undefined, next.userKey),
      ),
    ),
    seenTips: await Promise.all(
      rekeyedTips.map((tip) =>
        encode(syncTables.seen_tips, tip, undefined, next.userKey),
      ),
    ),
  })
  await remember(stored.value!, next)
  return {
    grants: rekeyedGrants,
    knownUsers: rekeyedPeers,
    importTemplates: rekeyedTemplates,
    seenTips: rekeyedTips,
  }
}
