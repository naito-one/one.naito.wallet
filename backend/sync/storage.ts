import { and, eq, inArray, notExists, or, sql } from 'drizzle-orm'
import type { Executor } from '../db/database'
import { domainStorage, users, walletGrants, wallets } from '../db/schema'
import { measureDomain } from './store'
import { walletDomain } from './tables/domains'
// registers every sync table as an import side effect, so `walletDomain` lists its registrations
import './tables'
import { StorageUsage } from './types'

const MB = 1_000_000

/**
 * How much an account without a limit of its own may store, in MB. Set by `STORAGE_LIMIT_MB`, read at boot
 *
 * @throws At boot, when `STORAGE_LIMIT_MB` is not a whole number
 */
export const DEFAULT_STORAGE_LIMIT_MB = parseLimit(process.env.STORAGE_LIMIT_MB)

function parseLimit(value: string | undefined): number {
  if (value === undefined || value === '') {
    return 100
  }
  const limit = Number(value)
  if (!Number.isInteger(limit) || limit < 0) {
    throw new Error(
      `STORAGE_LIMIT_MB must be a whole number of MB, not "${value}"`,
    )
  }
  return limit
}

/**
 * First key of the Postgres advisory lock taken on an owner. The second key is the owner's id, hashed
 */
const STORAGE_LOCK = 0x6e74_3173 // "nt1s"

/**
 * Get how much `ownerId` stores: the rows of their own stream and of every wallet they own. Holds a lock on the owner until the transaction ends, so their batches are measured one at a time
 */
export async function storageUsage(
  ownerId: string,
  executor: Executor,
): Promise<StorageUsage> {
  // not a lock on the account row. A password change holds that row while it ends the other sessions, and their batches would wait on it
  await executor.execute(
    sql`SELECT pg_advisory_xact_lock(${STORAGE_LOCK}, hashtext(${ownerId}))`,
  )
  const [owner] = await executor
    .select({ limitMb: users.storageLimitMb })
    .from(users)
    .where(eq(users.id, ownerId))
  const owned = executor
    .select({ walletId: walletGrants.walletId })
    .from(walletGrants)
    .where(
      and(
        eq(walletGrants.userId, ownerId),
        eq(walletGrants.grantedBy, ownerId),
      ),
    )
  const [counted] = await executor
    .select({
      used: sql`coalesce(sum(${domainStorage.bytes}), 0)`.mapWith(Number),
    })
    .from(domainStorage)
    .where(
      or(
        eq(domainStorage.domainId, ownerId),
        inArray(domainStorage.domainId, owned),
      ),
    )
  return {
    used: counted?.used ?? 0,
    limit: (owner?.limitMb ?? DEFAULT_STORAGE_LIMIT_MB) * MB,
  }
}

/**
 * Count again the storage of each of `walletIds`. The `count_storage` trigger doesn't count deleted rows
 */
export async function recountWallets(walletIds: string[], executor: Executor) {
  for (const walletId of walletIds) {
    // lock the counter first. A batch writing to the wallet holds it until it commits
    // so measuring in a later statement sees the rows of that batch
    await executor
      .insert(domainStorage)
      .values({ domainId: walletId })
      .onConflictDoUpdate({
        target: domainStorage.domainId,
        set: { bytes: sql`${domainStorage.bytes}` },
      })
    const bytes = await measureDomain(walletDomain, walletId, executor)
    await executor
      .update(domainStorage)
      .set({ bytes })
      .where(eq(domainStorage.domainId, walletId))
  }
}

/**
 * Delete the storage counters of the wallets and users that no longer exist
 */
export async function forgetGoneDomains(executor: Executor) {
  await executor
    .delete(domainStorage)
    .where(
      and(
        notExists(
          executor
            .select({ id: wallets.id })
            .from(wallets)
            .where(eq(wallets.id, domainStorage.domainId)),
        ),
        notExists(
          executor
            .select({ id: users.id })
            .from(users)
            .where(eq(users.id, domainStorage.domainId)),
        ),
      ),
    )
}
