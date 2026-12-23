import {
  addMoney,
  isZeroMoney,
  negateMoney,
  subtractMoney,
  type Money,
} from '../../money'
import { parseAmount } from '../sheet/values'
import type { StatementLine } from '.'
import {
  child,
  children,
  descendants,
  readTags,
  textOf,
  type Tag,
} from './tags'

/**
 * Returns true if `head`, the start of a file, is an ISO 20022 statement, report or notification: camt.053, camt.052 or camt.054
 */
export function isCamt(head: string): boolean {
  return /<(?:\w+:)?BkToCstmr(?:Stmt|AcctRpt|DbtCdtNtfctn)\b/.test(head)
}

/**
 * Get the day of a `BookgDt` or `ValDt`, which holds a date or a date and time
 */
function day(tag: Tag | undefined): string | null {
  return textOf(tag, 'Dt') ?? textOf(tag, 'DtTm')?.slice(0, 10) ?? null
}

/**
 * Read the signed amount of an `Amt`, positive unless `debit`. Null if unreadable
 */
function signed(amount: Tag | undefined, debit: boolean): Money | null {
  const value = parseAmount(textOf(amount), '.')
  return value !== null && debit ? negateMoney(value) : value
}

/**
 * Get the name of the other party of a payment: the creditor when the money goes to them, the debtor otherwise
 */
function counterparty(tx: Tag | undefined, creditor: boolean): string | null {
  const party = creditor ? 'Cdtr' : 'Dbtr'
  const name = (path: string) => {
    const tag = child(tx, path)
    // a party is nested in Pty from camt.053.001.08 on
    return textOf(tag, 'Nm') ?? textOf(tag, 'Pty/Nm')
  }
  return name(`RltdPties/${party}`) ?? name(`RltdPties/Ultmt${party}`)
}

/**
 * Get the text the payer wrote: the free remittance text, else the text added to a structured reference, else the bank's text about the payment
 */
function remittance(tx: Tag | undefined): string | null {
  const joined = (name: string) =>
    descendants(child(tx, 'RmtInf'), name)
      .map((tag) => textOf(tag))
      .filter(Boolean)
      .join(' ') || null
  return joined('Ustrd') ?? joined('AddtlRmtInf') ?? textOf(tx, 'AddtlTxInf')
}

/**
 * Read the booked and pending payments of every statement in a CAMT file
 *
 * A reversal keeps the sign the bank gives it, and the other party of the payment it reverses. An entry holding several payments is split into them when each has an amount in the entry's currency and they add up to it. Otherwise it stays one line, described by the bank's text about the entry
 */
export function readCamt(text: string): StatementLine[] {
  const root = readTags(text)
  return descendants(root, 'Stmt', 'Rpt', 'Ntfctn').flatMap((statement) => {
    const account = (
      textOf(statement, 'Acct/Id/IBAN') ??
      textOf(statement, 'Acct/Id/Othr/Id') ??
      ''
    ).replace(/\s/g, '')
    return children(statement, 'Ntry').flatMap((entry): StatementLine[] => {
      // camt.053.001.02 writes the status as text, later versions in Cd
      const status = (
        textOf(entry, 'Sts/Cd') ??
        textOf(entry, 'Sts') ??
        'BOOK'
      ).toUpperCase()
      // INFO is an entry the bank only announces, such as a standing order coming due
      if (status !== 'BOOK' && status !== 'PDNG') {
        return []
      }
      const debit = textOf(entry, 'CdtDbtInd') === 'DBIT'
      const reversal = /^(true|1)$/.test(textOf(entry, 'RvslInd') ?? '')
      const amountTag = child(entry, 'Amt')
      const currency = amountTag?.attributes.Ccy ?? null
      const line = {
        date: day(child(entry, 'ValDt')) ?? day(child(entry, 'BookgDt')),
        account,
        currency,
        category: null,
        subcategory: null,
        transferTo: null,
        pending: status === 'PDNG',
      }
      const entryText = textOf(entry, 'AddtlNtryInf')
      const details = children(entry, 'NtryDtls').flatMap((one) =>
        children(one, 'TxDtls'),
      )
      const total = signed(amountTag, debit)
      if (details.length <= 1) {
        return [
          {
            ...line,
            amount: total,
            payee: counterparty(details[0], debit !== reversal),
            description: remittance(details[0]) ?? entryText,
          },
        ]
      }
      const parts = details.map((tx) => {
        const amount = child(tx, 'AmtDtls/TxAmt/Amt') ?? child(tx, 'Amt')
        const indicator = textOf(tx, 'CdtDbtInd')
        const partDebit = indicator ? indicator === 'DBIT' : debit
        return {
          amount:
            amount?.attributes.Ccy === currency
              ? signed(amount, partDebit)
              : null,
          payee: counterparty(tx, partDebit !== reversal),
          description: remittance(tx),
        }
      })
      const amounts = parts.flatMap((part) =>
        part.amount === null ? [] : [part.amount],
      )
      const adds =
        total !== null &&
        amounts.length === parts.length &&
        isZeroMoney(subtractMoney(amounts.reduce(addMoney), total))
      return adds
        ? parts.map((part) => ({ ...line, ...part }))
        : [{ ...line, amount: total, payee: null, description: entryText }]
    })
  })
}
