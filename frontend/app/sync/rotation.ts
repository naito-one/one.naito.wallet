import { and, eq, ne, not, notInArray } from 'drizzle-orm'
import { reactive } from 'vue'
import * as schema from '../db/schema'
import { PRG } from '../lib/crypto/primitives'
import {
  holdsSigningKey,
  ownKeySource,
  rewrapGrants,
  session,
  setDomainKey,
  setRotatingKey,
} from '../lib/session'
import { fromBase64 } from '../utils'
import { buildConflictUpdateColumns, delay } from '../lib/shared'
import type { SyncEngine } from './engine'
import { REKEYED_TABLES, WALLET_TABLES, type SyncTableName } from './registry'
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
   * @returns False if another session holds the flag
   */
  lock: (walletId: string, takeOver?: boolean) => Promise<boolean>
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
 * Another session holds the rotation flag of the wallet
 */
export class LockedElsewhereError extends Error {}

/**
 * Timeout in ms for uploading a rotated wallet
 */
// longer than an ordinary settle, because every row of the wallet is uploaded
const SETTLE_TIMEOUT = 10 * 60 * 1000
/**
 * Delay in ms before retrying a failed rotation
 */
const DEFAULT_RETRY_DELAY = 30 * 1000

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
     * Wallets this device started rotating and hasn't completed
     */
    rotating: [] as string[],
    /**
     * Wallets of `rotating` whose flag another session holds, such as an expired session of this device. `takeOver` continues them
     */
    stuck: [] as string[],
  })
  private cachedStore?: { db: LocalDb; store: LocalStore }
  private running = new Map<string, Promise<void>>()

  constructor(private deps: RotationDeps) {}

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
   * @throws Error if the session isn't trusted. Its local database is cleared when the tab closes, so the wallet would stay locked
   * @throws LockedElsewhereError if another session is rotating the wallet
   */
  async rotate(walletId: string, keep: schema.KeptGrant[]): Promise<void> {
    const current = session.value
    if (!current?.trusted) {
      throw new Error('Rotating a wallet needs a session on a trusted device')
    }
    const started = await this.prepare(
      walletId,
      keep,
      fromBase64(current.signingPublicKey),
    )
    this.track(walletId, 'rotating', true)
    try {
      await this.run(walletId)
    } catch (err) {
      if (err instanceof LockedElsewhereError) {
        // a rotation this call started never took the flag, so we discard it. an older one waits for `takeOver`
        if (started) {
          await this.discard(walletId)
          this.track(walletId, 'rotating', false)
        } else {
          this.track(walletId, 'stuck', true)
        }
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
   * @returns True if a new rotation was stored
   * @throws Error if a rotation that already set the flag is stored with another `keep` list
   */
  async prepare(
    walletId: string,
    keep: schema.KeptGrant[],
    signingPublicKey: Uint8Array,
  ): Promise<boolean> {
    return this.deps.db().transaction(async (tx) => {
      const [stored] = await tx
        .select()
        .from(schema.keyRotations)
        .where(eq(schema.keyRotations.walletId, walletId))
      if (!stored) {
        await tx.insert(schema.keyRotations).values({
          walletId,
          domainKey: PRG(32),
          stage: 'locking',
          keep,
          signingPublicKey,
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
   */
  async resume() {
    for (const rotation of await this.store.rotations()) {
      if (!holdsSigningKey(rotation.signingPublicKey)) {
        continue
      }
      this.track(rotation.walletId, 'rotating', true)
      void this.untilDone(rotation.walletId)
    }
  }

  /**
   * Continue a rotation whose flag another session holds, by moving the flag to the current session
   *
   * Only safe if that session was on this device, such as an expired one. Otherwise it stalls the other device's rotation
   */
  async takeOver(walletId: string): Promise<void> {
    this.track(walletId, 'stuck', false)
    try {
      await this.run(walletId, true)
    } catch (err) {
      if (err instanceof LockedElsewhereError) {
        this.track(walletId, 'stuck', true)
      }
      throw err
    }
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
        console.error(`Rotating wallet ${walletId} failed, trying again`, err)
        await delay(this.deps.retryDelay ?? DEFAULT_RETRY_DELAY)
      }
    }
  }

  /**
   * Run the rotation of a wallet, at most once at a time
   */
  private run(walletId: string, takeOver = false): Promise<void> {
    let running = this.running.get(walletId)
    if (!running) {
      running = this.steps(walletId, takeOver).finally(() =>
        this.running.delete(walletId),
      )
      this.running.set(walletId, running)
    }
    return running
  }

  private async steps(walletId: string, takeOver: boolean) {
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
    if (!(await this.deps.lock(walletId, takeOver))) {
      throw new LockedElsewhereError(
        `Another session is rotating wallet ${walletId}`,
      )
    }
    // this session's streams may have been refused while another session held the flag
    engine.retryWallet(walletId)

    if (stage === 'locking') {
      // download every row to re-encrypt it, including deleted ones a first sync leaves out
      await engine.resync(walletId)
      await engine.settle(ROTATED_TABLES, [walletId], {
        timeout: SETTLE_TIMEOUT,
      })
      // set before queueing, because the engine may upload rows right away
      setRotatingKey(walletId, rotation.domainKey)
      try {
        await this.store.requeueWallet(walletId, (tx) =>
          tx
            .update(schema.keyRotations)
            .set({ stage: 'reencrypting' })
            .where(eq(schema.keyRotations.walletId, walletId)),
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
      })
      if (!(await this.owned(walletId))) {
        return this.abandon(walletId)
      }
      const { grants, knownUsers } = await this.store.grantsAndKnownUsers()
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

    await engine.settle(REKEYED_TABLES, [], { timeout: SETTLE_TIMEOUT })
    await this.deps.unlock(walletId)
    await db
      .delete(schema.keyRotations)
      .where(eq(schema.keyRotations.walletId, walletId))
    setDomainKey(walletId, rotation.domainKey)
    setRotatingKey(walletId)
    this.track(walletId, 'rotating', false)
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
   */
  private async abandon(walletId: string) {
    try {
      await this.deps.unlock(walletId)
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
