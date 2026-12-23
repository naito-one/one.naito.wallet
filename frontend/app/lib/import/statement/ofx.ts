import { parseAmount } from '../sheet/values'
import type { StatementLine } from '.'
import { descendants, readTags, textOf, type Tag } from './tags'

/**
 * Returns true if `head`, the start of a file, is an OFX or QFX file, in SGML or in XML
 */
export function isOfx(head: string): boolean {
  return /^\s*OFXHEADER/i.test(head) || /<OFX>/i.test(head)
}

/**
 * Get the text of the first element named `name` below `tag`. SGML may leave an empty element open, so the one we look for can sit inside it
 */
function first(tag: Tag, name: string): string | null {
  return textOf(descendants(tag, name)[0])
}

/**
 * Read an OFX amount, which is signed. Its decimal mark is a comma when it has no dot
 */
function amountOf(text: string | null): ReturnType<typeof parseAmount> {
  return text === null
    ? null
    : parseAmount(text.includes('.') ? text : text.replace(',', '.'), '.')
}

/**
 * Read a payment from a `STMTTRN` tag, or a pending payment from a `STMTTRNP` tag
 */
function lineOf(
  payment: Tag,
  account: string,
  currency: string | null,
  pending: boolean,
): StatementLine {
  const dated = pending
    ? first(payment, 'DTTRAN')
    : (first(payment, 'DTPOSTED') ?? first(payment, 'DTUSER'))
  const date = dated && /^(\d{4})(\d{2})(\d{2})/.exec(dated)
  const payee = first(payment, 'NAME')
  const memo = first(payment, 'MEMO')
  return {
    // the bank's own day. The time and zone after it are left out
    date: date ? `${date[1]}-${date[2]}-${date[3]}` : null,
    amount: amountOf(first(payment, 'TRNAMT')),
    payee,
    // many banks repeat the name as the memo
    description: memo?.toLowerCase() === payee?.toLowerCase() ? null : memo,
    account,
    currency,
    category: null,
    subcategory: null,
    transferTo: null,
    pending,
  }
}

/**
 * Read the payments of every bank and credit card statement of an OFX file, pending ones included. Investment statements are left out, since their cash alone would leave the account's balance wrong
 *
 * A correction applies to a payment of the same statement: `DELETE` leaves out both, `REPLACE` leaves out the payment it replaces. A correction of a payment in an earlier file is left out, since we can't find that payment again
 */
export function readOfx(text: string): StatementLine[] {
  const start = text.search(/<OFX>/i)
  const root = readTags(start === -1 ? text : text.slice(start))
  return descendants(root, 'STMTRS', 'CCSTMTRS').flatMap((statement) => {
    const account = first(statement, 'ACCTID') ?? ''
    const currency = first(statement, 'CURDEF')
    const payments = descendants(statement, 'STMTTRN').map((payment) => ({
      id: first(payment, 'FITID'),
      corrects: first(payment, 'CORRECTFITID'),
      action: first(payment, 'CORRECTACTION')?.toUpperCase() ?? null,
      line: lineOf(payment, account, currency, false),
    }))
    const originals = new Set(
      payments.filter((one) => !one.action).map((one) => one.id),
    )
    const corrected = new Set(
      payments
        .filter(
          (one) =>
            one.action && one.corrects !== null && originals.has(one.corrects),
        )
        .map((one) => one.corrects),
    )
    return payments
      .filter((one) =>
        one.action
          ? one.action === 'REPLACE' && corrected.has(one.corrects)
          : !corrected.has(one.id),
      )
      .map((one) => one.line)
      .concat(
        descendants(statement, 'STMTTRNP').map((payment) =>
          lineOf(payment, account, currency, true),
        ),
      )
  })
}
