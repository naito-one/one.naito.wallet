import type { DemoWallet, KeptGrant, Wallet, WalletGrant } from '~/db/schema'

/**
 * Wallet as shown in the interface, with what the current user may do with it
 */
export interface WalletItem {
  /**
   * The wallet row, or a placeholder from the caller when `unopened`
   */
  wallet: Wallet
  /**
   * True if no rows of the wallet are stored, because we never held its key
   *
   * Then the user can only leave the wallet
   */
  unopened: boolean
  /**
   * Kind of a demo wallet, which stays on this device and can't be renamed, shared, copied or imported into. Null for any other wallet
   */
  demo: DemoWallet['kind'] | null
  /**
   * Our own grant on the wallet. Undefined for a wallet created without an account (offline use), until the next session claims it
   */
  held?: WalletGrant
  /**
   * Grants we issued to others on the wallet
   *
   * Empty if we aren't `owner`, or didn't share the wallet
   */
  issued: WalletGrant[]
  /**
   * True if we own the wallet
   *
   * Either we issued `held` ourselves, or the wallet was created without an account (offline use) and has no grant
   */
  owner: boolean
  /**
   * True if we may change the content of the wallet
   *
   * Always true for a wallet created without an account (offline use)
   */
  canWrite: boolean
  /**
   * True if a rotation started on this device, but another session holds its flag on the server
   *
   * Usually an earlier session of this device. The rotation can't continue until this session takes the flag over
   */
  stuck: boolean
  /**
   * True if this session is rotating the wallet
   *
   * Then `rotating` is true too
   */
  rotatingHere: boolean
  /**
   * True if any session is rotating the wallet, the current one included. `rotatingHere` tells if it is the current one
   *
   * We know from the rotation row on the wallets stream, or from a wallet stream closed with `unavailable`
   */
  rotating: boolean
  /**
   * True if our own grant on the wallet is deleted, so we lost access
   *
   * Never true for a wallet created without an account (offline use)
   */
  revoked: boolean
  /**
   * True if the user must verify the issuer of our grant before we can open it
   */
  unverified: boolean
  /**
   * True if we hold the domain key of the wallet
   *
   * We can hold a grant without its key. Either the issuer isn't verified yet, see `unverified`, or our own keys changed and the issuer must share the wallet again. A grant the server tampered with looks the same
   *
   * Never true for a wallet created without an account (offline use). Its rows are stored in plaintext
   */
  hasKey: boolean
}

/**
 * Returns true if the interface may offer an action that changes the wallet
 *
 * Doesn't cover leaving or deleting, which the server allows during a rotation (docs/security-whitepaper.md, Section 8.3)
 */
export function canModify(item: WalletItem): boolean {
  return (
    !item.stuck &&
    !item.rotatingHere &&
    !item.rotating &&
    !item.revoked &&
    !item.unverified &&
    (!item.held || item.hasKey)
  )
}

/**
 * What the access modal rotates a wallet's key for: revoking a grant, sharing again with a peer whose keys changed, or only changing the key
 */
export type AccessTarget = { item: WalletItem } & (
  | { revoking: WalletGrant; sharing?: never }
  | { sharing: KeptGrant; revoking?: never }
  | { revoking?: never; sharing?: never }
)
