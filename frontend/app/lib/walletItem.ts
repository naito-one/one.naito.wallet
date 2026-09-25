import type { Wallet, WalletGrant } from '~/db/schema'

/**
 * A wallet as the interface shows it, with what the current user may do with it
 */
export interface WalletItem {
  /**
   * A placeholder named by the caller when `unopened`, otherwise the wallet row
   */
  wallet: Wallet
  /**
   * True when no rows of the wallet are stored, since we never held its key
   *
   * In this case, the only action possible is leaving the wallet
   */
  unopened: boolean
  /**
   * Our own grant on the wallet. A wallet created without an account (offline use) has none, and the next session claims it
   */
  held?: WalletGrant
  /**
   * The grants we issued to others on it
   *
   * Will be empty if not `owner`, or if we did not share this wallet
   */
  issued: WalletGrant[]
  /**
   * True if we own this wallet
   *
   * This either means `held` exists and was `grantedBy` us, or the wallet was created without an account (offline use) and has no grant at all
   */
  owner: boolean
  /**
   * True if we may change what is in it
   *
   * Read access still opens the wallet, and every change inside it is gated on this as well
   *
   * Always true for a wallet created without an account (offline use)
   */
  canWrite: boolean
  /**
   * A session is open and every grant already in the database is unwrapped, so a wallet with no domain key by now is one we can't read
   *
   * Always true for a wallet created without an account (offline use)
   */
  ready: boolean
  /**
   * True if a rotation started on this device, whose flag on the server another session holds (in theory an earlier session of this device that ended)
   *
   * It can't continue until this session takes the flag over
   */
  stuck: boolean
  /**
   * True is this session is rotating this wallet
   *
   * If true, `rotating` will also be true
   */
  rotatingHere: boolean
  /**
   * True if any session is rotating this wallet, including the current one. See `rotatingHere` to know if it's the current one or not
   *
   * The server publishes a rotation row for it on the wallets stream, or it closed one of the wallet's streams with `unavailable`, which it does while a rotation runs
   */
  rotating: boolean
  /**
   * True if our own grant on it is deleted, so we lost access
   *
   * Never true for wallets created without an account (offline use)
   */
  revoked: boolean
  /**
   * True if the issuer of our grant on it has to be verified before the grant opens
   */
  unverified: boolean
  /**
   * True if we hold the wallet's domain key, so its rows can be sealed and opened
   *
   * We can hold a grant and no key. Either the grant's issuer isn't verified yet, which `unverified` says, or our own keys changed since they issued it, so its wrap no longer opens under our encryption key and they have to verify us and share the wallet again. A grant the server tampered with reads the same way
   *
   * Never true for a wallet created without an account (offline use). The rows are stored in plaintext so it's readable without a key
   */
  hasKey: boolean
}

/**
 * Whether the interface may offer an action that changes the wallet
 *
 * Nothing is known about a wallet until the session is open and the stored grants are unwrapped, so we refuse to act on one that isn't `ready` yet
 *
 * Leaving or deleting is not one of these actions: the server lets a holder drop their grant, and an owner delete the wallet, while a rotation runs (docs/security-whitepaper.md, Section 8.3)
 */
export function canModify(item: WalletItem): boolean {
  return (
    item.ready &&
    !item.stuck &&
    !item.rotatingHere &&
    !item.rotating &&
    !item.revoked &&
    !item.unverified &&
    (!item.held || item.hasKey)
  )
}
