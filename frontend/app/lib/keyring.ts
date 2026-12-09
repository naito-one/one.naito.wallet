import { equalBytes } from '@noble/ciphers/utils.js'
import { shallowReactive, shallowRef } from 'vue'
import type { KeySource, KnownUser, WalletGrant } from '../db/schema'
import { resolveAccountSuite, type AccountKeys } from './crypto/account'
import { grantMessage, unwrapDomainKey, type SignedGrant } from './crypto/grant'
import type { SignerSuite } from './crypto/publicKey'
import { MAX_CLOCK_SKEW } from './shared'

// the keys this device holds in memory. those are the account keys, and the domain key of each wallet unwrapped from the user's grants
// the session and the sync engine both read them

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
 * The logged-in user and their account keys. In memory only, so a reload asks for the password again
 */
export const account = shallowRef<{
  userId: string
  keys: AccountKeys
} | null>(null)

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

// how many times the domain keys changed
let changes = 0

/**
 * Get how many times the domain keys changed. A batch sealed earlier is still valid while this count stays the same
 */
export function keyringChanges(): number {
  return changes
}

/**
 * Forget every domain key, and which wallets wait for an issuer's verification. The account keys stay
 */
export function clearDomainKeys() {
  changes++
  domainKeys.clear()
  rotatingKeys.clear()
  unverified.clear()
}

/**
 * Returns true if `PK_S` is the current user's signing key
 */
export function holdsSigningKey(PK_S: Uint8Array): boolean {
  const keys = account.value?.keys
  return keys !== undefined && equalBytes(keys.sign.publicKey, PK_S)
}

export function getDomainKey(walletId: string): Uint8Array | undefined {
  return getOpeningKeys(walletId)[0]
}

/**
 * Get the keys a received row of `walletId` may be sealed under. We seal under the first one
 *
 * While this device rotates the wallet, the server holds rows under the new key and under the old one (docs/security-whitepaper.md, Section 8.3)
 */
export function getOpeningKeys(walletId: string): Uint8Array[] {
  return [rotatingKeys.get(walletId), domainKeys.get(walletId)].filter(
    (key) => key !== undefined,
  )
}

/**
 * Returns true if we hold a domain key for `walletId`. Reactive
 */
export function hasDomainKey(walletId: string): boolean {
  return getDomainKey(walletId) !== undefined
}

export function setDomainKey(walletId: string, key: Uint8Array) {
  changes++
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
  changes++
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
  changes++
  if (key) {
    rotatingKeys.set(walletId, key)
  } else {
    rotatingKeys.delete(walletId)
  }
}

export function getUserKey(): Uint8Array | undefined {
  return account.value?.keys.userKey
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
  if (!account.value) {
    throw new Error('Not logged in')
  }
  const { userId, keys } = account.value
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
