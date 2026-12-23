import { addMoney, isZeroMoney, subtractMoney, type Money } from '../../money'
import {
  guessDateOrder,
  guessDecimal,
  parseAmount,
  parseDate,
} from '../sheet/values'
import type { StatementLine } from '.'

/**
 * Returns true if `head`, the start of a file, is a QIF file: it starts with a QIF header, or, without one, with a dated record
 */
export function isQif(head: string): boolean {
  const text = head.replace(/^\uFEFF/, '').trimStart()
  return (
    /^!(?:type|account|option|clear)/i.test(text) ||
    (/^D\s*\d/.test(text) && /^\^\s*$/m.test(text) && /^[TU]\S/m.test(text))
  )
}

// the account types whose records are payments. Investment accounts and the lists of categories, classes and memorised payments are left out
const PAYMENT_TYPES = new Set(['bank', 'cash', 'ccard', 'oth a', 'oth l'])

/**
 * A split of a payment: `S` names its category, `E` describes it, `$` gives its amount
 */
interface Split {
  category: string
  amount: string
}

interface QifRecord {
  account: string
  fields: Map<string, string>
  splits: Split[]
}

/**
 * Read a category field: `Category:Subcategory`, or `[Account]` for a transfer. A class after a slash is dropped
 */
function categoryOf(
  field: string | undefined,
): Pick<StatementLine, 'category' | 'subcategory' | 'transferTo'> {
  const transfer = field && /^\[([^\]]*)\]/.exec(field.trim())
  if (transfer) {
    return {
      category: null,
      subcategory: null,
      transferTo: transfer[1]!.trim() || null,
    }
  }
  const [category = '', ...subcategories] = (field ?? '')
    .split('/')[0]!
    .split(':')
    .map((part) => part.trim())
  // Quicken names the category of a split payment --Split--
  const named = category && !/^--.*--$/.test(category) ? category : null
  return {
    category: named,
    subcategory: (named && subcategories.join(':')) || null,
    transferTo: null,
  }
}

/**
 * Split the lines of a QIF file into records of the accounts they belong to. An `!Account` block names the account of the records that follow
 */
function records(text: string): QifRecord[] {
  const found: QifRecord[] = []
  let section: 'payments' | 'account' | 'other' = 'payments'
  let account = ''
  let current: QifRecord | null = null
  const finish = () => {
    if (current && (current.fields.has('D') || current.fields.has('T'))) {
      found.push(current)
    }
    current = null
  }
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) {
      continue
    }
    if (line.startsWith('!')) {
      finish()
      const header = line.slice(1).trim().toLowerCase()
      if (header === 'account') {
        section = 'account'
      } else if (header.startsWith('type:')) {
        section = PAYMENT_TYPES.has(header.slice(5).trim())
          ? 'payments'
          : 'other'
      }
      // !Option and !Clear only switch Quicken's own behaviour
      continue
    }
    if (line === '^') {
      finish()
      continue
    }
    const [code, value] = [line[0]!, line.slice(1).trim()]
    if (section === 'account') {
      if (code === 'N') {
        account = value
      }
    } else if (section === 'payments') {
      current ??= { account, fields: new Map(), splits: [] }
      if (code === 'S') {
        current.splits.push({ category: value, amount: '' })
      } else if (code === '$' && current.splits.length > 0) {
        current.splits.at(-1)!.amount = value
      } else if (code === 'U' && !current.fields.has('T')) {
        // newer Quicken writes the amount as U too, and some files only as U
        current.fields.set('T', value)
      } else if (code !== 'U' && code !== 'E') {
        current.fields.set(code, value)
      }
    }
  }
  finish()
  return found
}

function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * Read the payments of the bank, cash and credit card accounts of a QIF file
 *
 * Dates are read in the day order that reads the most of them. When both orders work, the month comes first, like Quicken writes them. A payment split between categories becomes one line per category, when its splits add up to it. Otherwise it is one line without a category
 */
export function readQif(text: string): StatementLine[] {
  const found = records(text)
  // Quicken writes 1/2'05 for 2005, and pads one digit with a space
  const dates = found.map((record) =>
    (record.fields.get('D') ?? '').replace(/'/g, '/').replace(/\s/g, ''),
  )
  const order = guessDateOrder(dates) ?? 'mdy'
  const decimal =
    guessDecimal([
      ...found.map((record) => record.fields.get('T') ?? null),
      ...found.flatMap((record) => record.splits.map((split) => split.amount)),
    ]) ?? '.'
  return found.flatMap((record, i): StatementLine[] => {
    const date = parseDate(dates[i]!, order)
    const amount = parseAmount(record.fields.get('T') ?? null, decimal)
    const line = {
      date: date && localDay(date),
      payee: record.fields.get('P') || null,
      description: record.fields.get('M') || null,
      account: record.account,
      currency: null,
      pending: false,
    }
    const splits = record.splits.map((split) => ({
      ...categoryOf(split.category),
      amount: parseAmount(split.amount, decimal),
    }))
    const amounts = splits.flatMap((split) =>
      split.amount === null ? [] : [split.amount],
    )
    const adds =
      amount !== null &&
      splits.length > 0 &&
      amounts.length === splits.length &&
      isZeroMoney(subtractMoney(amounts.reduce(addMoney), amount))
    if (!adds) {
      return [
        {
          ...line,
          amount,
          ...(splits.length > 0
            ? { category: null, subcategory: null, transferTo: null }
            : categoryOf(record.fields.get('L'))),
        },
      ]
    }
    const byCategory = new Map<string, StatementLine>()
    for (const split of splits) {
      const { amount: part, ...category } = split
      const key = JSON.stringify(category)
      const same = byCategory.get(key)
      byCategory.set(key, {
        ...line,
        ...category,
        amount: same ? addMoney(same.amount!, part!) : part,
      })
    }
    return [...byCategory.values()]
  })
}
