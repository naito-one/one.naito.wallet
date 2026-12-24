/**
 * Read and write the naito Wallet wallets an API key reaches, end-to-end encrypted. See the README for examples, and the security whitepaper for what an API key can open: https://naito.one/wallet/docs/security-and-privacy/security-whitepaper
 *
 * @packageDocumentation
 */

export {
  DEFAULT_SERVER,
  openWallet,
  type Cursors,
  type SyncMode,
  type Wallet,
  type WalletOptions,
  type WalletStatus,
} from './wallet'

/**
 * The app's tables, in the `wallet` Postgres schema. Amounts are `numeric` strings, see `toMoney`
 */
export * as schema from '~/db/schema'
export type {
  Account,
  Budget,
  Category,
  Debt,
  Label,
  Planned,
  Record,
  RecordLabel,
} from '~/db/schema'
export type { AccessLevel } from '~/lib/crypto/grant'
export type { LocalDb, LocalTx } from '~/sync/store'

// the app's own write functions. Each takes the transaction of `Wallet.db.transaction`
export {
  insertRecord,
  insertRecords,
  insertTransfer,
  removeRecord,
  writeRecord,
  type RecordEdit,
  type RecordInput,
  type RecordLinks,
  type RecordShare,
} from '~/lib/records'
export {
  createAccount,
  writeAccount,
  writeAccountBalance,
  type AccountInput,
  type BalanceInput,
} from '~/lib/accounts'
export { insertCategory, removeCategory } from '~/lib/categories'
export { insertLabels, removeLabel, type NewLabel } from '~/lib/labels'
export {
  insertPlanned,
  materialiseDue,
  removePlanned,
  writePlanned,
} from '~/lib/planned'
export { insertDebt, insertDebtWithRecord } from '~/lib/debts'
export { toMoney, type Money } from '~/lib/money'
