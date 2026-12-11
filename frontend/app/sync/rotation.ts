import { Duration } from 'luxon'
import { and, eq, ne, not, notInArray } from 'drizzle-orm'
import { reactive, watch } from 'vue'
import * as schema from '../db/schema'
import { PRG } from '../lib/crypto/primitives'
import { rewrapGrants, session } from '../lib/session'
import {
  account,
  holdsSigningKey,
  ownKeySource,
  setDomainKey,
  setRotatingKey,
} from '../lib/keyring'
import { TranslatedError } from '../lib/errors'
import { fromBase64 } from '../utils'
import { buildConflictUpdateColumns, delay } from '../lib/shared'
import type { SyncEngine } from './engine'
import { WALLET_TABLES, type SyncTableName } from './registry'
import { REKEYED_TABLES } from './walletRules'
import { createLocalStore, type LocalDb, type LocalStore } from './store'

/**
 * Progress of a rotation, stored in `key_rotations` to resume after a restart
 *
 * - `locking`: the rows are still sealed under the old key
 * - `reencrypting`: every row is queued for upload under the new key
 * - `rewrapping`: the grants are rewrapped for the new key, and wait to be uploaded before the flag is cleared
 */
export type RotationStage = 'locking' | 'reencrypting' | 'rewrapping'

export interface RotationDeps {
  /**
   * Read on each use, because reconnecting to the database worker replaces the database
   */
  db: () => LocalDb
  engine: SyncEngine
  /**
   * `POST /api/wallets/:id/rotation`
   *
   * @param takeOver Move the flag to the current session when another one holds it
   * @returns The lease of the lock the current session holds, the same one if it already held it. Null if another session holds it
   * @throws PaymentRequiredError if the account has no time paid
   */
  lock: (walletId: string, takeOver?: boolean) => Promise<string | null>
  /**
   * Resolve once the server says the account is paid again, or once the user logs out
   */
  whenPaid: () => Promise<void>
  /**
   * `GET /api/wallets/:id/rotation`
   */
  checkLock: (walletId: string) => Promise<LockState>
  /**
   * `DELETE /api/wallets/:id/rotation`
   */
  unlock: (walletId: string) => Promise<void>
  /**
   * Delay in ms before retrying a failed rotation
   */
  retryDelay?: number
}

/**
 * Who holds the rotation flag of a wallet, read without taking it
 *
 * - `held`: the current session
 * - `held_elsewhere`: another session
 * - `free`: nobody
 */
export type LockState = 'held' | 'held_elsewhere' | 'free'

/**
 * Another session holds the rotation flag of the wallet
 */
export class LockedElsewhereError extends Error {}

/**
 * Another session took the rotation of the wallet over, so this device dropped its own
 */
export class TakenOverError extends Error {}

/**
 * The account has no time paid, so the server refused the rotation lock
 */
export class PaymentRequiredError extends TranslatedError {
  constructor(message: string) {
    super('paymentRequired', message)
  }
}

/**
 * Timeout in ms for uploading a rotated wallet
 */
// longer than an ordinary settle, because every row of the wallet is uploaded
const SETTLE_TIMEOUT = Duration.fromObject({ minutes: 10 }).toMillis()
/**
 * Delay in ms before retrying a failed rotation
 */
const DEFAULT_RETRY_DELAY = Duration.fromObject({ seconds: 30 }).toMillis()

/**
 * Returns true if two lists of kept grants have the same grants, users and access levels, in any order
 */
function sameGrants(a: schema.KeptGrant[], b: schema.KeptGrant[]): boolean {
  const key = (grant: schema.KeptGrant) =>
    `${grant.id}:${grant.userId}:${grant.accessLevel}`
  const keys = new Set(a.map(key))
  return a.length === b.length && b.every((grant) => keys.has(key(grant)))
}

/**
 * Tables holding rows sealed under a wallet's domain key
 */
const ROTATED_TABLES: SyncTableName[] = ['wallets', ...WALLET_TABLES]

/**
 * Replaces the domain key of wallets the current user owns (docs/security-whitepaper.md, Section 8.3)
 *
 * The re-encrypted rows are uploaded through the sync streams while the server's rotation flag is set. An interrupted rotation resumes where it stopped
 */
export class KeyRotation {
  readonly status = reactive({
    /**
     * True once `rotating` lists the rotations stored for the current account keys. Until then, a wallet this device rotates may look rotated by another session
     *
     * We resume after the engine unwrapped the stored grants, so the domain keys are loaded too
     */
    resumed: false,
    /**
     * Wallets this device started rotating and hasn't completed
     */
    rotating: [] as string[],
    /**
     * Wallets of `rotating` whose flag another session holds, such as an expired session of this device. `takeOver` starts them over
     */
    stuck: [] as string[],
  })
  private cachedStore?: { db: LocalDb; store: LocalStore }
  private running = new Map<string, Promise<void>>()
  /**
   * Wallets whose rotation this tab stored or resumed. `resume` reports only the others
   */
  private known = new Set<string>()

  constructor(private deps: RotationDeps) {
    // synchronous, so the interface never reads the new keys as resumed
    watch(
      account,
      () => {
        this.status.resumed = false
      },
      { flush: 'sync' },
    )
  }

  /**
   * Created on each use, because reconnecting to the database worker replaces the database
   */
  private get store(): LocalStore {
    const db = this.deps.db()
    if (this.cachedStore?.db !== db) {
      this.cachedStore = { db, store: createLocalStore(db) }
    }
    return this.cachedStore.store
  }

  /**
   * Rotate a wallet the current user owns, and resolve once the rotation completed
   *
   * An already stored rotation keeps its own `keep` list
   *
   * @param keep Grants the owner keeps, besides their own. Every other grant they issued on the wallet is dropped
   * @param fromLocalCopy Take over the rotation another device started, see `takeOver`
   * @throws Error if the session isn't trusted. Its local database is cleared when the tab closes, so the wallet would stay locked
   * @throws LockedElsewhereError if another session is rotating the wallet
   * @throws PaymentRequiredError if the account has no time paid
   * @throws TakenOverError if another session took the rotation over while it ran
   */
  async rotate(
    walletId: string,
    keep: schema.KeptGrant[],
    fromLocalCopy = false,
  ): Promise<void> {
    const current = session.value
    if (!current?.trusted) {
      throw new Error('Rotating a wallet needs a session on a trusted device')
    }
    const started = await this.prepare(
      walletId,
      keep,
      fromBase64(current.signingPublicKey),
      fromLocalCopy,
    )
    this.track(walletId, 'stuck', false)
    this.track(walletId, 'rotating', true)
    try {
      await this.run(walletId)
    } catch (err) {
      const neverLocked =
        err instanceof LockedElsewhereError ||
        err instanceof PaymentRequiredError
      // a rotation this call started never took the flag, so we discard it. an older one waits for `takeOver` or for the payment
      if (started && neverLocked) {
        await this.discard(walletId)
        this.track(walletId, 'rotating', false)
      } else if (err instanceof LockedElsewhereError) {
        this.track(walletId, 'stuck', true)
      }
      throw err
    }
  }

  /**
   * Store a rotation of `walletId` without running it. A session holding `signingPublicKey` runs it later
   *
   * A password change uses it, so every wallet still rotates if the device stops after the change (docs/security-whitepaper.md, Section 5.4). A stored rotation that hasn't set the flag yet is overwritten
   *
   * @param keep Grants the owner keeps, besides their own
   * @param fromLocalCopy Take over the rotation another device started, see `takeOver`. Replaces a stored rotation whatever its stage, except a takeover that hasn't taken the flag yet
   * @returns True if a new rotation was stored
   * @throws Error if a rotation that already set the flag is stored with another `keep` list
   */
  async prepare(
    walletId: string,
    keep: schema.KeptGrant[],
    signingPublicKey: Uint8Array,
    fromLocalCopy = false,
  ): Promise<boolean> {
    this.known.add(walletId)
    const replaced = await this.deps.db().transaction(async (tx) => {
      const [stored] = await tx
        .select()
        .from(schema.keyRotations)
        .where(eq(schema.keyRotations.walletId, walletId))
      // a takeover that took the flag once may have lost it to another session since. starting over takes the flag again
      const startOver =
        fromLocalCopy && (!stored?.fromLocalCopy || stored.leaseId !== null)
      if (!stored || startOver) {
        // the rows a replaced rotation uploaded are on this device, so the takeover uploads them again
        const rotation = {
          domainKey: PRG(32),
          stage: 'locking',
          keep,
          signingPublicKey,
          fromLocalCopy,
          leaseId: null,
          startedAt: new Date(),
        }
        await tx
          .insert(schema.keyRotations)
          .values({ walletId, ...rotation })
          .onConflictDoUpdate({
            target: schema.keyRotations.walletId,
            set: rotation,
          })
        return true
      }
      if (stored.stage === 'locking') {
        await tx
          .update(schema.keyRotations)
          .set({ keep, signingPublicKey })
          .where(eq(schema.keyRotations.walletId, walletId))
        return false
      }
      if (!sameGrants(stored.keep, keep)) {
        throw new Error(
          `Wallet ${walletId} is being rotated for other people. Try again once that rotation completed`,
        )
      }
      return false
    })
    if (replaced) {
      // the replaced rotation may have set its key
      setRotatingKey(walletId)
    }
    return replaced
  }

  /**
   * Delete a rotation stored by `prepare` that never ran, such as for a refused password change
   */
  async discard(walletId: string) {
    await this.deps
      .db()
      .delete(schema.keyRotations)
      .where(
        and(
          eq(schema.keyRotations.walletId, walletId),
          eq(schema.keyRotations.stage, 'locking'),
        ),
      )
  }

  /**
   * Continue in the background every rotation this device started with the current account keys. Retries until each completes or waits for `takeOver`
   *
   * @returns Ids of the wallets whose rotation this tab didn't store or resume before, such as one left by an earlier visit
   */
  async resume(): Promise<string[]> {
    const resuming = account.value
    const resumed: string[] = []
    try {
      for (const rotation of await this.store.rotations()) {
        if (!holdsSigningKey(rotation.signingPublicKey)) {
          continue
        }
        if (!this.known.has(rotation.walletId)) {
          this.known.add(rotation.walletId)
          resumed.push(rotation.walletId)
        }
        this.track(rotation.walletId, 'rotating', true)
        void this.untilDone(rotation.walletId)
      }
      return resumed
    } finally {
      // a failed read still ends the wait. a run for older account keys doesn't
      if (account.value === resuming) {
        this.status.resumed = true
      }
    }
  }

  /**
   * Rotate a wallet whose flag another session holds, starting over from this device's copy (docs/security-whitepaper.md, Section 8.3)
   *
   * For a rotation another device started and can't complete, such as a lost one. The rows this device holds win over every version on the server. Rows only the other device's key opens are deleted
   *
   * @param keep Grants the owner keeps, besides their own
   * @throws Error if this device doesn't store the wallet's own row. Deleting it would delete the wallet
   */
  async takeOver(walletId: string, keep: schema.KeptGrant[]): Promise<void> {
    const [wallet] = await this.deps
      .db()
      .select({ id: schema.wallets.id })
      .from(schema.wallets)
      .where(eq(schema.wallets.id, walletId))
    if (!wallet) {
      throw new Error(
        `Wallet ${walletId} isn't stored on this device, so taking over its rotation would delete it`,
      )
    }
    await this.rotate(walletId, keep, true)
  }

  private async untilDone(walletId: string) {
    while (session.value) {
      try {
        await this.run(walletId)
        return
      } catch (err) {
        if (err instanceof LockedElsewhereError) {
          this.track(walletId, 'stuck', true)
          return
        }
        if (err instanceof TakenOverError) {
          return
        }
        if (err instanceof PaymentRequiredError) {
          await this.deps.whenPaid()
          continue
        }
        console.error(`Rotating wallet ${walletId} failed, trying again`, err)
        await delay(this.deps.retryDelay ?? DEFAULT_RETRY_DELAY)
      }
    }
  }

  /**
   * Run the rotation of a wallet, at most once at a time
   */
  private run(walletId: string): Promise<void> {
    let running = this.running.get(walletId)
    if (!running) {
      running = this.steps(walletId).finally(() =>
        this.running.delete(walletId),
      )
      this.running.set(walletId, running)
    }
    return running
  }

  private async steps(walletId: string) {
    const { engine } = this.deps
    const db = this.deps.db()
    const [rotation] = await db
      .select()
      .from(schema.keyRotations)
      .where(eq(schema.keyRotations.walletId, walletId))
    if (!rotation) {
      this.track(walletId, 'rotating', false)
      return
    }
    // prepared for account keys this session doesn't hold, such as a password change not sent yet
    if (!holdsSigningKey(rotation.signingPublicKey)) {
      this.track(walletId, 'rotating', false)
      throw new Error(
        `The rotation of wallet ${walletId} waits for the account keys it was stored under`,
      )
    }
    let stage = rotation.stage as RotationStage

    // the owner leaving the wallet, from this device or another, ends the rotation
    if (!(await this.owned(walletId))) {
      return this.abandon(walletId)
    }
    await this.dropUnconfirmed(walletId, rotation.keep)
    // read before we ask the server for the lock, so the watch below knows this flag is older than the answer
    const storedFlag = engine.status.rotations[walletId]
    let { leaseId } = rotation
    // once we took the flag, we only check it. if another session took it over and released it, taking it again would let us seal under a dead key
    if (leaseId !== null) {
      const state = await this.deps.checkLock(walletId)
      if (state === 'held_elsewhere') {
        throw new LockedElsewhereError(
          `Another session is rotating wallet ${walletId}`,
        )
      }
      // once we took the flag, only we release it. a free flag means another session took over and completed its own rotation
      if (state === 'free') {
        console.warn(
          `Another session took over the rotation of wallet ${walletId}, dropping ours`,
        )
        return this.abandon(walletId, false)
      }
    } else {
      // a takeover moves the flag from the other device's session to ours
      leaseId = await this.deps.lock(walletId, rotation.fromLocalCopy)
      if (leaseId === null) {
        throw new LockedElsewhereError(
          `Another session is rotating wallet ${walletId}`,
        )
      }
      await db
        .update(schema.keyRotations)
        .set({ leaseId })
        .where(eq(schema.keyRotations.walletId, walletId))
    }
    // this session's streams may have been refused while another session held the flag
    engine.retryWallet(walletId)

    const takenOver = this.watchTakeOver(walletId, leaseId, storedFlag)
    const { signal } = takenOver
    // a stream reopened between the stages would download the rows again
    const demand = `rotation:${walletId}`
    engine.setDemand(demand, [walletId])
    try {
      await this.stepsWhileLocked(rotation, stage, signal)
    } catch (err) {
      if (signal.aborted) {
        await this.abandon(walletId, false)
        throw signal.reason
      }
      throw err
    } finally {
      takenOver.stop()
      engine.setDemand(demand, [])
    }
  }

  /**
   * Run the stages of a rotation once its flag is set
   *
   * @param signal Aborts once another session took the rotation over
   */
  private async stepsWhileLocked(
    rotation: schema.KeyRotation,
    from: RotationStage,
    signal: AbortSignal,
  ) {
    const { engine } = this.deps
    const db = this.deps.db()
    const { walletId } = rotation
    let stage = from
    if (stage === 'locking') {
      // download every row to re-encrypt it, including deleted ones a first sync leaves out
      await engine.resync(walletId)
      await engine.settle(ROTATED_TABLES, [walletId], {
        timeout: SETTLE_TIMEOUT,
        signal,
      })
      signal.throwIfAborted()
      // set before queueing, because the engine may upload rows right away
      setRotatingKey(walletId, rotation.domainKey)
      try {
        await this.store.requeueWallet(
          walletId,
          (tx) =>
            tx
              .update(schema.keyRotations)
              .set({ stage: 'reencrypting' })
              .where(eq(schema.keyRotations.walletId, walletId)),
          { deleteUnopened: rotation.fromLocalCopy },
        )
      } catch (err) {
        setRotatingKey(walletId)
        throw err
      }
      stage = 'reencrypting'
    }
    setRotatingKey(walletId, rotation.domainKey)

    if (stage === 'reencrypting') {
      await engine.settle([...ROTATED_TABLES, ...REKEYED_TABLES], [walletId], {
        timeout: SETTLE_TIMEOUT,
        signal,
      })
      signal.throwIfAborted()
      if (!(await this.owned(walletId))) {
        return this.abandon(walletId)
      }
      const { grants, knownUsers } = await this.store.userRows()
      const rewrapped = await rewrapGrants(
        walletId,
        grants,
        knownUsers,
        rotation.keep,
      )
      await db.transaction(async (tx) => {
        await tx
          .insert(schema.walletGrants)
          .values(rewrapped)
          .onConflictDoUpdate({
            target: schema.walletGrants.id,
            set: buildConflictUpdateColumns(schema.walletGrants),
          })
        // store the key source with our new grant, so a replay of the old grant can't win before the server echoes it
        const own = rewrapped.find(
          (grant) => grant.userId === grant.grantedBy && !grant.deleted,
        )!
        await this.store.saveKeySources([ownKeySource(own)], tx)
        await tx
          .update(schema.keyRotations)
          .set({ stage: 'rewrapping' })
          .where(eq(schema.keyRotations.walletId, walletId))
      })
      stage = 'rewrapping'
    }

    await engine.settle(REKEYED_TABLES, [walletId], {
      timeout: SETTLE_TIMEOUT,
      signal,
    })
    signal.throwIfAborted()
    // before clearing the flag, because the server refuses a batch claiming a rotation once it is cleared
    setDomainKey(walletId, rotation.domainKey)
    setRotatingKey(walletId)
    try {
      await this.deps.unlock(walletId)
    } catch (err) {
      // the flag is still ours, so we claim it again until clearing it succeeds
      setRotatingKey(walletId, rotation.domainKey)
      throw err
    }
    await db
      .delete(schema.keyRotations)
      .where(eq(schema.keyRotations.walletId, walletId))
    this.track(walletId, 'rotating', false)
  }

  /**
   * Watch for another session taking over the rotation of `walletId`, once the current session holds its lock under `leaseId`
   *
   * A change of the stored flag to another lease, or to none, is the sign. The flag can be older than our lock, so we ask the server to confirm, again after `retryDelay` while asking fails
   *
   * @param storedFlag The flag stored before the server said we hold the lock. It is older than that answer, so it is no sign
   * @returns `signal` aborts with a `TakenOverError` once confirmed. `stop` ends the watch
   */
  private watchTakeOver(
    walletId: string,
    leaseId: string,
    storedFlag: string | undefined,
  ) {
    const { engine } = this.deps
    const controller = new AbortController()
    let stopped = false
    let confirming = false
    // a flag other than our lease that we know is stale, because the server said we hold the lock after it was stored. null once our own lease arrived
    let confirmed: string | undefined | null = storedFlag
    const doubtful = () => {
      const flag = engine.status.rotations[walletId]
      return (
        !stopped &&
        !controller.signal.aborted &&
        flag !== leaseId &&
        flag !== confirmed
      )
    }
    const confirm = async () => {
      confirming = true
      while (doubtful()) {
        const flag = engine.status.rotations[walletId]
        try {
          if ((await this.deps.checkLock(walletId)) === 'held') {
            confirmed = flag
          } else {
            controller.abort(
              new TakenOverError(
                `Another session took over the rotation of wallet ${walletId}`,
              ),
            )
          }
        } catch (err) {
          console.error(
            `Failed to check the rotation flag of wallet ${walletId}`,
            err,
          )
          await delay(this.deps.retryDelay ?? DEFAULT_RETRY_DELAY)
        }
      }
      confirming = false
    }
    const unwatch = watch(
      () => engine.status.rotations[walletId],
      (flag) => {
        if (flag === leaseId) {
          confirmed = null
        } else if (!confirming) {
          void confirm()
        }
      },
      { immediate: true },
    )
    return {
      signal: controller.signal,
      stop: () => {
        stopped = true
        unwatch()
      },
    }
  }

  /**
   * Drop the grants the current user issued on `walletId` that aren't in `keep`, so revocations apply before the key changes
   */
  private async dropUnconfirmed(walletId: string, keep: schema.KeptGrant[]) {
    const userId = session.value?.userId
    if (!userId) {
      throw new Error('Not logged in')
    }
    const conditions = [
      eq(schema.walletGrants.walletId, walletId),
      eq(schema.walletGrants.grantedBy, userId),
      ne(schema.walletGrants.userId, userId),
      not(schema.walletGrants.deleted),
    ]
    if (keep.length > 0) {
      conditions.push(
        notInArray(
          schema.walletGrants.id,
          keep.map((grant) => grant.id),
        ),
      )
    }
    await this.deps
      .db()
      .update(schema.walletGrants)
      .set({ deleted: true })
      .where(and(...conditions))
  }

  /**
   * Returns true if the current user owns `walletId`
   */
  private async owned(walletId: string) {
    const userId = session.value?.userId
    if (!userId) {
      throw new Error('Not logged in')
    }
    const [own] = await this.deps
      .db()
      .select({ grantedBy: schema.walletGrants.grantedBy })
      .from(schema.walletGrants)
      .where(
        and(
          eq(schema.walletGrants.userId, userId),
          eq(schema.walletGrants.walletId, walletId),
          not(schema.walletGrants.deleted),
        ),
      )
    return own?.grantedBy === userId
  }

  /**
   * Stop rotating `walletId`. Queued rows are sealed under the old key again on upload
   *
   * We clear the flag before deleting the rotation. Otherwise a failure would leave the wallet locked with nothing on this device to unlock it
   *
   * @param unlock False if we no longer hold the flag, so it isn't ours to clear
   */
  private async abandon(walletId: string, unlock = true) {
    try {
      if (unlock) {
        await this.deps.unlock(walletId)
      }
    } catch (err) {
      console.error(
        `Failed to clear the rotation flag of wallet ${walletId}, keeping the rotation so it can be cleared later`,
        err,
      )
      setRotatingKey(walletId)
      this.track(walletId, 'stuck', true)
      return
    }
    await this.deps
      .db()
      .delete(schema.keyRotations)
      .where(eq(schema.keyRotations.walletId, walletId))
    setRotatingKey(walletId)
    // the server refused our streams while they claimed the rotation, so we send the queued rows now rather than after their backoff
    this.deps.engine.retryWallet(walletId)
    this.track(walletId, 'rotating', false)
  }

  /**
   * Add `walletId` to one of the `status` lists, or remove it. Removing it from `rotating` removes it from `stuck` too
   */
  private track(
    walletId: string,
    list: 'rotating' | 'stuck',
    included: boolean,
  ) {
    const lists = included || list === 'stuck' ? [list] : ['rotating', 'stuck']
    for (const name of lists as ('rotating' | 'stuck')[]) {
      const others = this.status[name].filter((id) => id !== walletId)
      this.status[name] = included ? [...others, walletId] : others
    }
  }
}
