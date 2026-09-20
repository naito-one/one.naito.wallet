import { eq } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { db, Executor, subscriber } from '../../db/database'
import { users, walletGrants, wallets } from '../../db/schema'
import { getSyncTable } from '../registry'
import { createDrizzleSyncStore } from '../store'
import { Row } from '../types'
import { walletsSync } from './wallets'

/**
 * Runs the real store of the `wallets` registration against Postgres, since its `visible` condition is SQL that nothing else can answer
 *
 * `encore test` gives the run a database of its own, and every write here goes in a transaction that is rolled back, so no test sees what another one wrote
 */

// every row is written before this, so an incremental sync since it covers the whole test
const BEFORE = new Date(Date.now() - 60 * 1000)

// nothing here reads key material, so every binary column holds one byte
const MATERIAL = Buffer.from([0]).toString('base64')

// the database module opens a listener connection when it is imported, which would hold the process open after the last test
afterAll(async () => {
  await subscriber.close()
})

/**
 * Run `use` against the real database and undo everything it writes, so a test leaves nothing behind
 */
async function rollback(use: (tx: Executor) => Promise<void>) {
  const undo = new Error('rollback')
  await db
    .transaction(async (tx) => {
      await use(tx)
      throw undo
    })
    .catch((err) => {
      if (err !== undo) {
        throw err
      }
    })
}

/**
 * A wallet its owner shared with one other user, each holding a grant on it
 */
async function shared(tx: Executor) {
  const account = (name: string) => ({
    username: `${name}-${crypto.randomUUID()}`,
    salt: MATERIAL,
    authKeyHash: 'hash',
    encryptionPublicKey: MATERIAL,
    signingPublicKey: MATERIAL,
    encryptionPublicKeySignature: MATERIAL,
    cipherSuite: 'suite',
  })
  const [owner] = await tx.insert(users).values(account('owner')).returning()
  const [holder] = await tx.insert(users).values(account('holder')).returning()
  const [wallet] = await tx
    .insert(wallets)
    .values({ payload: MATERIAL, cipherSuite: 'suite', opTime: BEFORE })
    .returning()
  const grant = (userId: string) => ({
    userId,
    walletId: wallet!.id,
    grantedBy: owner!.id,
    cipher: MATERIAL,
    encDomainKey: MATERIAL,
    accessLevel: 'write',
    grantedAt: BEFORE,
    cipherSuite: 'suite',
    signature: MATERIAL,
    opTime: BEFORE,
  })
  await tx.insert(walletGrants).values([grant(owner!.id), grant(holder!.id)])
  return { ownerId: owner!.id, holderId: holder!.id, walletId: wallet!.id }
}

/**
 * Whether the `wallets` stream of `userId` carries `walletId`, in both reads a stream makes of its own domain
 */
async function carries(tx: Executor, userId: string, walletId: string) {
  const store = createDrizzleSyncStore(getSyncTable(walletsSync.name), tx)
  const holds = (rows: Row[]) => rows.some((row) => row.id === walletId)
  return {
    // what the stream sends when it reconnects
    incremental: holds(await store.selectInitial(userId, { since: BEFORE })),
    // what it reads to push a change live
    push: holds(await store.selectByIdsInDomain(userId, [walletId])),
  }
}

const CARRIED = { incremental: true, push: true }
const LEFT_OUT = { incremental: false, push: false }

describe('the wallets stream', () => {
  it('carries a wallet its owner deleted to the owner alone, so every other holder reads it as revoked instead', async () => {
    await rollback(async (tx) => {
      const { ownerId, holderId, walletId } = await shared(tx)
      expect(await carries(tx, holderId, walletId)).toEqual(CARRIED)

      // deleting a wallet marks it and every grant on it deleted, the wallet first, so this is what the other holder's stream sees in between
      await tx
        .update(wallets)
        .set({ deleted: true, opTime: new Date() })
        .where(eq(wallets.id, walletId))

      expect(await carries(tx, holderId, walletId)).toEqual(LEFT_OUT)
      expect(await carries(tx, ownerId, walletId)).toEqual(CARRIED)
    })
  })

  it('carries a wallet to no one once the grant it joins through is dropped', async () => {
    await rollback(async (tx) => {
      const { ownerId, holderId, walletId } = await shared(tx)

      await tx
        .update(walletGrants)
        .set({ deleted: true, opTime: new Date() })
        .where(eq(walletGrants.walletId, walletId))

      expect(await carries(tx, holderId, walletId)).toEqual(LEFT_OUT)
      expect(await carries(tx, ownerId, walletId)).toEqual(LEFT_OUT)
    })
  })
})
