/**
 * Unwrapped wallet domain keys currently available to this device, by wallet id (docs/security-whitepaper.md, Section 6.1)
 *
 * Populated by unwrapping each grant on `wallet_access_held` with `KGenE.decapsulate`, and by wallet creation and key rotation as they land — none of which exist yet (docs/roadmap.md, Phase 3). Until a wallet's key is set here, `app/sync/codec.ts` cannot seal or open its rows. The sync engine already tolerates that: an unreadable download is skipped and logged (`app/sync/connection.ts`), and a row that cannot be sealed for upload stays queued until a key arrives (`app/sync/engine.ts`)
 */
const domainKeys = new Map<string, Uint8Array>()

/**
 * The key `known_user` is sealed under, derived from the current user's master key (docs/security-whitepaper.md, Section 7.3). `undefined` when nobody is logged in
 */
let ownSealingKey: Uint8Array | undefined

export function setDomainKey(walletId: string, key: Uint8Array) {
  domainKeys.set(walletId, key)
}

export function getDomainKey(walletId: string): Uint8Array | undefined {
  return domainKeys.get(walletId)
}

export function clearDomainKey(walletId: string) {
  domainKeys.delete(walletId)
}

export function clearDomainKeys() {
  domainKeys.clear()
}

export function setOwnSealingKey(key: Uint8Array | undefined) {
  ownSealingKey = key
}

export function getOwnSealingKey(): Uint8Array | undefined {
  return ownSealingKey
}
