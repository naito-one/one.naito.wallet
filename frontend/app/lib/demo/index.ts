import type { DateTime } from 'luxon'
import type { DemoKind } from '../wallet'
import { businessWallet } from './business'
import { personalWallet } from './personal'

/**
 * Generate the export file of a demo wallet of `kind`, whose history ends on `end`
 */
export function demoWallet(kind: DemoKind, end: DateTime) {
  return kind === 'personal' ? personalWallet({ end }) : businessWallet({ end })
}
