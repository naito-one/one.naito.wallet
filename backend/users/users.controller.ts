import { api, APIError, ErrCode } from 'encore.dev/api'
import { Duration } from 'luxon'
import { getAuthData } from '~encore/auth'
import { AdminParams, checkAdmin } from '../lib/admin'
import { orBadRequest, paymentRequired, translated } from '../lib/errors'
import { rateLimiter } from './rateLimit'
import {
  PROVIDERS,
  SALT_LENGTH,
  STORES,
  type ProviderName,
  type StoreName,
} from '../lib/shared'
import { createSession, IssuedSession } from '../sessions/sessions.service'
import { CLIENT_LEFT, toSyncError } from '../sync/engine'
import { Row } from '../sync/types'
import {
  AccountKeys,
  type AccountStatus,
  claimProof,
  createUser,
  deleteAccount,
  endPaidTime as endAccountPaidTime,
  findAccountStatus,
  findKeyDerivation,
  type KeyDerivation,
  findPublishedKeys,
  getUniqueRandomUsername,
  NewUser,
  openReadWindow as openAccountReadWindow,
  PublishedKeys,
  replaceKeys as replaceAccountKeys,
  type ReplaceKeysResult,
  setStorageLimit as setAccountStorageLimit,
  StaleRowError,
  takeProof as takeAccountProof,
  watchPayment,
} from './users.service'
import {
  accountActive,
  accountReadable,
  findPayment,
  paidUp,
  type Payment,
} from './payments'
import { providerConfigured } from '../deposits/providers'
import { storeConfigured } from '../stores/stores.service'
import { openBetaEnd } from './openBeta'
import { db } from '../db/database'

const minutes = (minutes: number) => Duration.fromObject({ minutes }).toMillis()

// per client address. People generate a few usernames before they like one
const signupLimit = rateLimiter('signup', 10, minutes(60))
const usernameLimit = rateLimiter('username', 100, minutes(60))
// generous, since many people can share one IPv4 address behind their carrier's NAT
const saltLimit = rateLimiter('salt', 60, minutes(10))

interface SaltParams {
  username: string
}

interface GeneratedUsername {
  username: string
}

interface CurrentUser extends Payment {
  /**
   * The server's verdict on whether the account may upload, grace period included. The client trusts it over its own clock
   */
  active: boolean
  /**
   * The server's verdict on whether the account has time paid, grace period excluded. Only then may it share wallets, change its password or start a key rotation
   */
  paid: boolean
  /**
   * The server's verdict on whether the account may download: it is active, or support lets it read
   */
  readable: boolean
  /**
   * The payment providers the server takes payments through. Without any, every account syncs for free
   */
  providers: ProviderName[]
  /**
   * The stores the server can read subscriptions from
   */
  stores: StoreName[]
}

/**
 * A message the client never sends
 */
interface NoMessage {}

interface PublishedKeysParams {
  id: string
}

interface ReplaceKeysParams {
  /**
   * The current `authKey` as base64. A session token alone isn't enough to change the password
   */
  authKey: string
  /**
   * The new keys
   */
  keys: AccountKeys
  /**
   * Every grant the user issued, signed again with `keys`. Same shape as `wallet_grants_issued` rows
   */
  grants: Row[]
  /**
   * Every known user of the user, sealed again with `keys`. Same shape as `known_users` rows
   */
  knownUsers: Row[]
  /**
   * Every import template of the user, sealed again with `keys`. Same shape as `import_templates` rows
   */
  importTemplates: Row[]
  /**
   * Every seen tip of the user, sealed again with `keys`. Same shape as `seen_tips` rows
   */
  seenTips: Row[]
}

function checkSalt(salt: string) {
  if (Buffer.from(salt, 'base64').length !== SALT_LENGTH) {
    throw APIError.invalidArgument(`salt must be ${SALT_LENGTH} bytes`)
  }
}

interface SignupParams extends NewUser {
  /**
   * The token of the invite link, which lets the account sign up while registration is closed
   */
  invite?: string
}

interface SignedUp extends IssuedSession {
  /**
   * How many months the account got for free with an open beta seat. Null without a seat
   */
  freeMonths: number | null
}

/**
 * Register a new account and log it in
 */
export const signup = api(
  { expose: true, method: 'POST', path: '/api/users' },
  async ({ invite, ...user }: SignupParams): Promise<SignedUp> => {
    signupLimit.check()
    checkSalt(user.salt)

    const now = new Date()
    const created = await createUser(user, invite, now)
    if (created === 'registrationClosed') {
      throw translated(
        APIError.permissionDenied('registration is closed'),
        'registrationClosed',
      )
    }
    if (created === 'inviteInvalid') {
      throw translated(
        APIError.permissionDenied('the invite is unknown, used or expired'),
        'inviteInvalid',
      )
    }
    if (created === 'openBetaFull') {
      throw translated(
        APIError.resourceExhausted('every open beta seat is taken'),
        'openBetaFull',
        { launch: openBetaEnd(now)!.toISOString() },
      )
    }
    if (created === 'usernameTaken') {
      throw translated(
        APIError.alreadyExists('username is taken'),
        'usernameTaken',
      )
    }
    return {
      ...(await createSession(created.userId)),
      freeMonths: created.freeMonths,
    }
  },
)

/**
 * Get the salt and cipher suite a client needs to derive `authKey` before logging in (docs/security-whitepaper.md, Section 5.3)
 */
export const getKeyDerivation = api(
  { expose: true, method: 'GET', path: '/api/users/:username/salt' },
  async ({ username }: SaltParams): Promise<KeyDerivation> => {
    saltLimit.check()
    const derivation = await findKeyDerivation(username)
    if (!derivation) {
      // only the login form asks for a salt, so a missing user means wrong credentials
      throw translated(APIError.notFound('user not found'), 'wrongCredentials')
    }
    return derivation
  },
)

/**
 * Get the public keys of a user (docs/security-whitepaper.md, Section 7.1)
 *
 * Clients can't trust them until they are verified with a greeting link or a known user
 */
export const getPublishedKeys = api(
  { expose: true, method: 'GET', path: '/api/users/:id/keys' },
  async ({ id }: PublishedKeysParams): Promise<PublishedKeys> => {
    const keys = await orBadRequest(findPublishedKeys(id))
    if (!keys) {
      throw translated(APIError.notFound('user not found'), 'userNotFound')
    }
    return keys
  },
)

/**
 * Change the password by replacing every key of the account (docs/security-whitepaper.md, Section 5.4)
 *
 * The grants, known users and import templates signed or sealed with the old keys are replaced too. Every other session is logged out, and every API key deleted
 */
export const replaceKeys = api(
  { expose: true, auth: true, method: 'PUT', path: '/api/users/current/keys' },
  async ({
    authKey,
    keys,
    grants,
    knownUsers,
    importTemplates,
    seenTips,
  }: ReplaceKeysParams): Promise<void> => {
    checkSalt(keys.salt)
    // auth: true guarantees auth data
    const { userID, sessionId } = getAuthData()!

    let replaced: ReplaceKeysResult
    try {
      replaced = await replaceAccountKeys(
        { userId: userID, sessionId },
        authKey,
        keys,
        { grants, knownUsers, importTemplates, seenTips },
      )
    } catch (err) {
      if (err instanceof StaleRowError) {
        throw APIError.aborted(err.message)
      }
      const { code, message } = toSyncError(err)
      throw code === 'internal' ? err : new APIError(code as ErrCode, message)
    }
    if (replaced === 'wrong_auth_key') {
      throw APIError.unauthenticated('invalid authentication key')
    }
    if (replaced === 'payment_required') {
      throw paymentRequired()
    }
  },
)

interface DeleteAccountResponse {
  /**
   * False if Payrexx failed to delete the token of a recurring payment. We keep trying, but the user may have to ask us to cancel it
   */
  tokensDeleted: boolean
  /**
   * False if Google failed to cancel a Google Play subscription. We keep trying, but the user may have to cancel it in Google Play
   */
  subscriptionsCancelled: boolean
}

/**
 * Delete the caller's account, every wallet it shared or kept for itself, and its payments
 *
 * Only needs a session, so an account whose subscription ended can still be deleted
 */
export const deleteCurrent = api(
  { expose: true, auth: true, method: 'DELETE', path: '/api/users/current' },
  // auth: true guarantees auth data
  async (): Promise<DeleteAccountResponse> =>
    deleteAccount(getAuthData()!.userID),
)

/**
 * Get a random free username to register with. Users don't choose their own (docs/security-whitepaper.md, Section 5.6)
 */
export const generateUsername = api(
  { expose: true, method: 'GET', path: '/api/users/username' },
  async (): Promise<GeneratedUsername> => {
    usernameLimit.check()
    return { username: await getUniqueRandomUsername() }
  },
)

/**
 * Get what the caller paid for, and whether their account may sync (docs/security-whitepaper.md, Section 9)
 */
export const getCurrent = api(
  { expose: true, auth: true, method: 'GET', path: '/api/users/current' },
  async (): Promise<CurrentUser> => {
    // auth: true guarantees auth data
    const payment = await findPayment(getAuthData()!.userID, db)
    if (!payment) {
      throw APIError.notFound('user not found')
    }
    return toCurrentUser(payment)
  },
)

/**
 * Send what the caller paid for, like `getCurrent`, then again each time it may have changed. The client opens it while the account is unpaid, so a payment made on another device unlocks the app at once
 */
export const watchCurrent = api.streamInOut<NoMessage, CurrentUser>(
  { expose: true, auth: true, path: '/api/users/current/stream' },
  async (stream) => {
    // auth: true guarantees auth data
    const { userID, sessionId } = getAuthData()!
    // the incoming messages end when the client disconnects
    const left = (async () => {
      for await (const _ of stream) {
        // nothing to read
      }
    })().catch(() => {})
    try {
      await watchPayment(
        userID,
        sessionId,
        (payment) => stream.send(toCurrentUser(payment)),
        left,
      )
    } catch (err) {
      if (!(err instanceof Error && err.message === CLIENT_LEFT)) {
        throw err
      }
    }
    stream.close()
  },
)

function toCurrentUser(payment: Payment): CurrentUser {
  const now = new Date()
  return {
    ...payment,
    active: accountActive(payment.activeUntil, now),
    paid: paidUp(payment.paidUntil, now),
    readable: accountReadable(payment.activeUntil, payment.readableUntil, now),
    providers: PROVIDERS.filter(providerConfigured),
    stores: STORES.filter(storeConfigured),
  }
}

interface StorageLimitParams extends AdminParams {
  username: string
  /**
   * How much the account may store, in MB. Null for the default every other account follows
   */
  limitMb: number | null
}

/**
 * Set how much one account may store, from the admin interface on the naito.one website
 */
export const setStorageLimit = api(
  {
    expose: true,
    method: 'PUT',
    path: '/api/users/:username/storage-limit',
  },
  async ({
    adminToken,
    username,
    limitMb,
  }: StorageLimitParams): Promise<void> => {
    checkAdmin(adminToken)
    if (limitMb !== null && (!Number.isInteger(limitMb) || limitMb < 0)) {
      throw APIError.invalidArgument('the limit has to be a whole number of MB')
    }
    if (!(await setAccountStorageLimit(username, limitMb))) {
      throw APIError.notFound('no account has this username')
    }
  },
)

interface ProofParams {
  /**
   * As support gave it out, however the user typed it
   */
  code: string
}

interface AdminProofParams extends AdminParams {
  code: string
}

interface AdminAccountParams extends AdminParams {
  username: string
}

interface ReadWindow {
  readableUntil: Date
}

/**
 * Prove to support that the caller's account is theirs, by entering the code support gave them in a ticket
 *
 * Only needs a session, so a suspended account can prove itself to get its data back
 */
export const proveAccount = api(
  {
    expose: true,
    auth: true,
    method: 'POST',
    path: '/api/users/current/proofs',
  },
  async ({ code }: ProofParams): Promise<void> => {
    // auth: true guarantees auth data
    const claimed = await claimProof(getAuthData()!.userID, code)
    if (claimed === 'malformed') {
      throw translated(
        APIError.invalidArgument('this is not a code support gives out'),
        'proofCodeMalformed',
      )
    }
    if (claimed === 'taken') {
      throw translated(
        APIError.alreadyExists('another account entered this code'),
        'proofCodeTaken',
      )
    }
  },
)

/**
 * Get the account that entered a support proof code, from the admin interface on the naito.one website. The proof is deleted, so a code works once
 */
export const takeProof = api(
  { expose: true, method: 'DELETE', path: '/api/users/proofs/:code' },
  async ({ adminToken, code }: AdminProofParams): Promise<AccountStatus> => {
    checkAdmin(adminToken)
    const account = await takeAccountProof(code)
    if (!account) {
      throw APIError.notFound('no account entered this code')
    }
    return account
  },
)

/**
 * Get what an account paid for and may store, from the admin interface on the naito.one website
 */
export const getAccountStatus = api(
  { expose: true, method: 'GET', path: '/api/users/:username/status' },
  async ({
    adminToken,
    username,
  }: AdminAccountParams): Promise<AccountStatus> => {
    checkAdmin(adminToken)
    const account = await findAccountStatus(username)
    if (!account) {
      throw APIError.notFound('no account has this username')
    }
    return account
  },
)

/**
 * Let an expired account read for two weeks, so its owner can export their data, from the admin interface on the naito.one website
 */
export const openReadWindow = api(
  { expose: true, method: 'POST', path: '/api/users/:username/read-window' },
  async ({ adminToken, username }: AdminAccountParams): Promise<ReadWindow> => {
    checkAdmin(adminToken)
    const readableUntil = await openAccountReadWindow(username)
    if (!readableUntil) {
      throw APIError.notFound('no account has this username')
    }
    return { readableUntil }
  },
)

/**
 * End the paid time of an account at once, and cancel its recurring payments, from the admin interface on the naito.one website. Support refunds the money separately
 */
export const endPaidTime = api(
  { expose: true, method: 'DELETE', path: '/api/users/:username/paid-time' },
  async ({ adminToken, username }: AdminAccountParams): Promise<void> => {
    checkAdmin(adminToken)
    if (!(await endAccountPaidTime(username))) {
      throw APIError.notFound('no account has this username')
    }
  },
)
