import { eq } from 'drizzle-orm'
// type-only import, so the sync registrations never load the database module
import type { Executor } from '../db/database'
import { users } from '../db/schema'

// apart from users.service.ts, because the sync registrations need it and users.service.ts imports them

/**
 * What a user paid for (docs/security-whitepaper.md, Section 9)
 */
export interface Payment {
  /**
   * End of the time paid for. Null if the user never paid
   */
  paidUntil: Date | null
  lifetime: boolean
  /**
   * See `users.readableUntil`
   */
  readableUntil: Date | null
  /**
   * See `users.createdAt`
   */
  createdAt: Date | null
}

export async function findPayment(
  userId: string,
  executor: Executor,
): Promise<Payment | undefined> {
  const [user] = await executor
    .select({
      paidUntil: users.paidUntil,
      lifetime: users.lifetime,
      readableUntil: users.readableUntil,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
  return user
}
