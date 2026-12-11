import { shallowRef } from 'vue'
import { OUTSIDE, type RecordFilter } from '~/lib/recordFilter'

/**
 * What the last import wrote, shown on the records page of its wallet until the user dismisses it
 */
export interface ImportResult {
  walletId: string
  /**
   * How many rows were imported
   */
  imported: number
  /**
   * The wallet's Missing category
   */
  missingId: string
  /**
   * How many records went under Missing
   */
  missing: number
  /**
   * How many records are transfers out of or into the wallet, without another account
   */
  outside: number
}

export const importResult = shallowRef<ImportResult | null>(null)

/**
 * Get the filter showing the imported records that went under Missing
 */
export function missingFilter(result: ImportResult): Partial<RecordFilter> {
  return { categoryIds: [result.missingId], accountIds: [] }
}

/**
 * Filter showing the transfers out of or into the wallet, without another account
 */
export const OUTSIDE_FILTER: Partial<RecordFilter> = {
  accountIds: [OUTSIDE],
  categoryIds: [],
}
