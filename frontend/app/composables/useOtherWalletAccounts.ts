import { and, asc, eq, ne, not, notExists, or, sql } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { lockedSession, session } from '~/lib/session'

/**
 * Account of another wallet, which a transfer can send money to or take it from
 */
export interface OtherWalletAccount {
  id: string
  name: string
  currency: string
  decimals: number
  walletId: string
  walletName: string
  /**
   * Whether the user can write to the account's wallet
   */
  canWrite: boolean
}

/**
 * Get the accounts this device holds of every wallet but `walletId`
 */
export default function useOtherWalletAccounts(
  walletId: MaybeRefOrGetter<string>,
) {
  const id = toRef(walletId)
  const userId = computed(() => (session.value ?? lockedSession.value)?.userId)

  const accounts = liveIncrementalQuery(
    () =>
      db
        .select({
          id: schema.accounts.id,
          name: schema.accounts.name,
          currency: schema.accounts.currency,
          decimals: schema.accounts.decimals,
          walletId: schema.accounts.walletId,
          // a live query becomes a view, which can't hold two columns called `name`
          walletName: sql<string>`${schema.wallets.name}`.as('wallet_name'),
        })
        .from(schema.accounts)
        .innerJoin(
          schema.wallets,
          eq(schema.wallets.id, schema.accounts.walletId),
        )
        .where(
          and(
            ne(schema.accounts.walletId, id.value),
            not(schema.accounts.deleted),
            not(schema.wallets.deleted),
            // made-up money never moves to or from a real wallet
            notExists(
              db
                .select({ id: schema.demoWallets.walletId })
                .from(schema.demoWallets)
                .where(
                  or(
                    eq(schema.demoWallets.walletId, schema.accounts.walletId),
                    eq(schema.demoWallets.walletId, id.value),
                  ),
                ),
            ),
          ),
        )
        .orderBy(
          asc(schema.wallets.name),
          asc(schema.wallets.id),
          asc(schema.accounts.name),
          asc(schema.accounts.id),
        ),
    schema.accounts.id,
  )
  const grants = liveIncrementalQuery(
    db.select().from(schema.walletGrants),
    schema.walletGrants.id,
  )

  return computed<OtherWalletAccount[]>(() =>
    // a wallet's access is unknown until the grants answered
    (grants.rows.value ? (accounts.rows.value ?? []) : []).map((account) => {
      const held = grants.rows.value?.find(
        (grant) =>
          grant.walletId === account.walletId && grant.userId === userId.value,
      )
      return {
        ...account,
        // a wallet created without an account has no grant, and is ours
        canWrite: held ? !held.deleted && held.accessLevel === 'write' : true,
      }
    }),
  )
}
