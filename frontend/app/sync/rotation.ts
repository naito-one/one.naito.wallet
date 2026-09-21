import { and, eq, not } from 'drizzle-orm'
import { reactive } from 'vue'
import * as schema from '../db/schema'
import { PRG } from '../lib/crypto/primitives'
import {
  rewrapGrants,
  session,
  setDomainKey,
  setRotatingKey,
} from '../lib/session'
import { delay } from '../lib/shared'
import type { SyncEngine } from './engine'
import { REKEYED_TABLES, syncTableList, type SyncTableName } from './registry'
import { createLocalStore, type LocalDb, type LocalStore } from './store'

/**
 * How far a rotation got, stored in `key_rotations` so it resumes from there after a restart
 *
 * - `locking`: the rows are still sealed under the old key
 * - `reencrypting`: every row is queued for upload under the new key
 * - `rewrapping`: the grants are rewrapped for the new key, and wait to be uploaded before the flag is cleared
 */
export type RotationStage = 'locking' | 'reencrypting' | 'rewrapping'

export interface RotationDeps {
  /**
   * Read on each use, since reconnecting to the worker holding the database replaces it and everything built on it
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
   * In ms, before a rotation that failed tries again
   */
  retryDelay?: number
}

/**
 * Another session holds the rotation flag of the wallet
 */
export class LockedElsewhereError extends Error {}

/**
 * In ms. Every row of the wallet goes up, so a rotation waits longer than an ordinary settle
 */
const SETTLE_TIMEOUT = 10 * 60 * 1000
/**
 * In ms
 */
const DEFAULT_RETRY_DELAY = 30 * 1000

/**
 * `wallets` itself, and every table in a wallet
 */
const WALLET_TABLES = [
  'wallets',
  ...syncTableList
    .filter((t) => t.scope === 'wallet')
    .map((t) => t.name as SyncTableName),
] as SyncTableName[]

/**
 * Replaces the domain key of wallets the current user owns (docs/security-whitepaper.md, Section 8.3). The re-encrypted rows go up through the ordinary sync streams under the server's rotation flag, and a rotation interrupted by going offline, a restart or the end of its session resumes where it stopped
 */
export class KeyRotation {
  readonly status = reactive({
    /**
     * Wallets this device started rotating and hasn't completed
     */
    rotating: [] as string[],
    /**
     * Among `rotating`, those whose flag another session holds, such as the one that started the rotation on this device before it expired. `takeOver` continues them
     */
    stuck: [] as string[],
  })
  private cachedStore?: { db: LocalDb; store: LocalStore }
  private running = new Map<string, Promise<void>>()

  constructor(private deps: RotationDeps) {}

  /**
   * Made again when the tab reconnects to the worker, since a store holds the database it was made with
   */
  private get store(): LocalStore {
    const db = this.deps.db()
    if (this.cachedStore?.db !== db) {
      this.cachedStore = { db, store: createLocalStore(db) }
    }
    return this.cachedStore.store
  }

  /**
   * Rotate `walletId`, which the current user owns, and resolve once the rotation completed
   *
   * @throws If the session isn't trusted: an untrusted one clears the local database when its tab closes, which would lose the rotation and lock the wallet for good
   * @throws LockedElsewhereError if another session is rotating the wallet
   */
  async rotate(walletId: string): Promise<void> {
    if (!session.value?.trusted) {
      throw new Error('Rotating a wallet needs a session on a trusted device')
    }
    const [started] = await this.deps
      .db()
      .insert(schema.keyRotations)
      .values({ walletId, domainKey: PRG(32), stage: 'locking' })
      .onConflictDoNothing()
      .returning({ walletId: schema.keyRotations.walletId })
    this.track(walletId, 'rotating', true)
    try {
      await this.run(walletId)
    } catch (err) {
      if (err instanceof LockedElsewhereError) {
        // a rotation this call started holds nothing yet, so it is dropped. one started earlier waits for `takeOver`
        if (started) {
          await this.abandon(walletId)
        } else {
          this.track(walletId, 'stuck', true)
        }
      }
      throw err
    }
  }

  /**
   * Continue every rotation this device started, in the background, trying again until each completes or waits for `takeOver`
   */
  async resume() {
    for (const { walletId } of await this.store.rotations()) {
      this.track(walletId, 'rotating', true)
      void this.untilDone(walletId)
    }
  }

  /**
   * Continue a rotation this device started whose flag another session holds, by moving the flag to the current session
   *
   * Only safe when that session was this device's own, such as one that expired or whose token was lost. Taken from a session still rotating on another device, the flag would stall that rotation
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
   * One run per wallet at a time, which `rotate`, `resume` and `takeOver` share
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
    let stage = rotation.stage as RotationStage

    // the owner leaving the wallet, from this device or another, ends the rotation
    if (!(await this.owned(walletId))) {
      return this.abandon(walletId)
    }
    if (!(await this.deps.lock(walletId, takeOver))) {
      throw new LockedElsewhereError(
        `Another session is rotating wallet ${walletId}`,
      )
    }
    // this session's streams may have been refused while another session held the flag
    engine.retryWallet(walletId)

    if (stage === 'locking') {
      // every row has to be held before it can be re-encrypted, deleted ones included, which a first sync leaves out
      await engine.resync(walletId)
      await engine.settle(WALLET_TABLES, [walletId], SETTLE_TIMEOUT)
      // set before the rows are queued, since the engine may upload them as soon as they are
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
      await engine.settle(
        [...WALLET_TABLES, ...REKEYED_TABLES],
        [walletId],
        SETTLE_TIMEOUT,
      )
      if (!(await this.owned(walletId))) {
        return this.abandon(walletId)
      }
      const { grants, knownUsers } = await this.store.grantsAndKnownUsers()
      const rewrapped = await rewrapGrants(walletId, grants, knownUsers)
      await db.transaction(async (tx) => {
        for (const grant of rewrapped) {
          await tx
            .update(schema.walletGrants)
            .set(grant)
            .where(eq(schema.walletGrants.id, grant.id))
        }
        await tx
          .update(schema.keyRotations)
          .set({ stage: 'rewrapping' })
          .where(eq(schema.keyRotations.walletId, walletId))
      })
      stage = 'rewrapping'
    }

    await engine.settle(REKEYED_TABLES, [], SETTLE_TIMEOUT)
    await this.deps.unlock(walletId)
    await db
      .delete(schema.keyRotations)
      .where(eq(schema.keyRotations.walletId, walletId))
    setDomainKey(walletId, rotation.domainKey)
    setRotatingKey(walletId)
    this.track(walletId, 'rotating', false)
  }

  /**
   * Whether the current user's own grant on `walletId` is one they issued themselves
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
   * Stop rotating `walletId` for good. Rows already queued under the new key are sealed under the old one again when they are uploaded
   */
  private async abandon(walletId: string) {
    await this.deps
      .db()
      .delete(schema.keyRotations)
      .where(eq(schema.keyRotations.walletId, walletId))
    setRotatingKey(walletId)
    this.track(walletId, 'rotating', false)
    // the flag may be ours even though the wallet isn't any more
    await this.deps.unlock(walletId).catch(() => {})
  }

  /**
   * Add `walletId` to one of the `status` lists, or remove it. A wallet no longer rotating isn't stuck either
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
