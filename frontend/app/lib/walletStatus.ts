/**
 * What the wallet list shows for a wallet and what it lets the user do with it, kept apart from the operations in `./wallet` so it needs no database
 */

import type { Wallet, WalletGrant } from '~/db/schema'

/**
 * Why a wallet can't be used as usual
 */
export enum WalletStatus {
  /**
   * Can be used
   */
  ok,
  /**
   * Currently being rotated by this session
   */
  rotating,
  /**
   * Its rotation was started on this device by a session that ended, such as by expiring, and waits to be continued
   *
   * At the moment, in such a case, the sync engine resumes automatically
   */
  resumable,
  /**
   * Access was revoked. either:
   * - intentionally by the owner
   * - the owner deleted the wallet
   * - the wallet cannot be found on the server
   */
  revoked,
  /**
   * Currently being rotated by another session
   */
  rotatingElsewhere,
  /**
   * We hold a grant on it that opens once we verify its owner, and nothing is uploaded to it until then. Either:
   * - its owner isn't a known user yet
   * - its owner reissued our grant under new keys, such as after changing their password. We hold the key of the grant it replaces, or no key at all when this device never held one
   */
  unverified,
  /**
   * Its grant neither verifies nor unwraps under our encryption key, so we have no domain key. Either:
   * - we changed our password, and its owner has to verify our new keys and share it again
   * - the server tampered with the grant
   */
  unreadable,
}

/**
 * What the interface knows about one wallet when it works out its status
 */
export interface WalletFacts {
  /**
   * A session is open and the grants stored before it started are unwrapped, so a wallet without a domain key by now is one we can't read
   */
  ready: boolean
  /**
   * A rotation this device started, waiting for `takeOver`
   */
  stuck: boolean
  /**
   * A rotation this device started and is running
   */
  rotating: boolean
  /**
   * Our own grant on it arrived dropped
   */
  revoked: boolean
  /**
   * The server reports a session other than ours rotating it, either because it said so on the `wallets` stream or because it refused one of the wallet's streams
   */
  rotatingElsewhere: boolean
  /**
   * The issuer of our grant on it has to be verified before the grant opens
   */
  unverified: boolean
  /**
   * We hold a grant on it. A wallet created without an account has none, and is readable here, where its rows are stored in plaintext
   */
  held: boolean
  /**
   * We hold its domain key, so its rows can be sealed and opened
   */
  hasKey: boolean
}

/**
 * Why the wallet these facts describe can't be used as usual
 *
 * A rotation this device started wins over the flag the server publishes for it, so the session running it sees its own progress rather than `rotatingElsewhere`
 *
 * Verifying the issuer of a grant, and holding no key at all, win over a rotation someone else is running: both tell the user something they can act on and that stays true once the rotation ends, while the rotation tells them only to wait
 */
export function walletStatus(facts: WalletFacts): WalletStatus {
  // nothing is known about a wallet until the session is open and the stored grants are unwrapped, so it reads as usable and `canModify` refuses to act on it
  if (!facts.ready) {
    return WalletStatus.ok
  }
  if (facts.stuck) {
    return WalletStatus.resumable
  }
  if (facts.rotating) {
    return WalletStatus.rotating
  }
  if (facts.revoked) {
    return WalletStatus.revoked
  }
  if (facts.unverified) {
    return WalletStatus.unverified
  }
  if (facts.held && !facts.hasKey) {
    return WalletStatus.unreadable
  }
  if (facts.rotatingElsewhere) {
    return WalletStatus.rotatingElsewhere
  }
  return WalletStatus.ok
}

/**
 * Whether the interface may offer an action that changes the wallet
 *
 * Takes the facts rather than the status, since a wallet whose status isn't worked out yet also reads as `ok` and must not be written to meanwhile
 *
 * Leaving or deleting is not one of them: the server lets a holder drop their grant, and an owner delete the wallet, while a rotation runs (docs/security-whitepaper.md, Section 8.3)
 */
export function canModify(facts: WalletFacts): boolean {
  return facts.ready && walletStatus(facts) === WalletStatus.ok
}

/**
 * A wallet as the interface shows it, with what the current user may do with it
 */
export interface WalletItem {
  /**
   * A placeholder named by the caller when `unopened`
   */
  wallet: Wallet
  /**
   * No row of the wallet is stored, since we never held its key. Only leaving it is possible
   */
  unopened: boolean
  /**
   * Our own grant on it. None for a wallet created without an account, which the next session claims
   */
  held?: WalletGrant
  owner: boolean
  /**
   * The grants we issued to others on it
   */
  issued: WalletGrant[]
  status: WalletStatus
  /**
   * What `status` was worked out from, which `canModify` needs as well
   */
  facts: WalletFacts
}
