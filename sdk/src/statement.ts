/**
 * Read the payments of a bank statement in CAMT.053, MT940, OFX or QIF, with the readers of the app's import. Needs no wallet and no API key, and runs in a browser
 *
 * @packageDocumentation
 */

export {
  readStatementLines,
  STATEMENT_FORMATS,
  type StatementLine,
} from '~/lib/import/statement'
export { moneyText, type Money } from '~/lib/money'
