import { negateMoney } from '../../money'
import { parseAmount } from '../sheet/values'
import type { StatementLine } from '.'

/**
 * Returns true if `head`, the start of a file, is a SWIFT MT940 statement or MT942 intraday report
 */
export function isMt940(head: string): boolean {
  return /^:20:/m.test(head) && /^:61:/m.test(head)
}

// an IBAN, then the currency some banks write after it, such as ING's NL69INGB0123456789EUR
const IBAN_WITH_CURRENCY = /^([A-Z]{2}\d{2}[A-Z0-9]{11,30}?)(?:\/?[A-Z]{3})?$/

/**
 * Get the account of a `:25:` field: its IBAN when it holds one, so the same account matches its CAMT statements, else its text
 */
function accountOf(field: string): string {
  const text = field.split('\n')[0]!.trim()
  return IBAN_WITH_CURRENCY.exec(text.replace(/\s/g, ''))?.[1] ?? text
}

// value date, optional booking date, the mark, an optional funds code, the amount, then the transaction type. The type is N, F or S followed by three letters or digits. Some banks leave it out
const STATEMENT_LINE =
  /^(\d{2})(\d{2})(\d{2})(?:\d{4})?(RC|RD|C|D)[A-Z]?(\d+(?:,\d*)?)(?=[NFS][A-Z0-9]{3}|\s*$)/

/**
 * Read the date and signed amount of a `:61:` field. Its second line, the supplementary details, is ignored
 */
function statementLine(field: string): Pick<StatementLine, 'date' | 'amount'> {
  const first = field.split('\n')[0]!.trim()
  const match = STATEMENT_LINE.exec(first)
  const date = /^(\d{2})(\d{2})(\d{2})/.exec(first)
  if (!match) {
    return {
      date: date ? `20${date[1]}-${date[2]}-${date[3]}` : null,
      amount: null,
    }
  }
  const [, year, month, day, mark, digits] = match
  const amount = parseAmount(digits!.replace(',', '.').replace(/\.$/, ''), '.')
  // RD reverses a debit, so the money comes back in
  const negative = mark === 'D' || mark === 'RC'
  return {
    date: `20${year}-${month}-${day}`,
    amount: amount !== null && negative ? negateMoney(amount) : amount,
  }
}

// the keys a SEPA purpose may hold. The purpose itself follows SVWZ+
const SEPA_KEY = /(?:EREF|KREF|MREF|CRED|DEBT|ABWA|ABWE|IBAN|BIC|SVWZ)\+/g

/**
 * Get the purpose of a SEPA payment, the text after SVWZ+ up to the next key. The whole text if it has no SVWZ+
 */
function sepaPurpose(text: string): string {
  const start = text.indexOf('SVWZ+')
  if (start === -1) {
    return text
  }
  const rest = text.slice(start + 'SVWZ+'.length)
  const end = rest.search(SEPA_KEY)
  return end === -1 ? rest : rest.slice(0, end)
}

/**
 * Read a `:86:` written in numbered subfields, as German and Polish banks do: `?20` to `?29` and `?60` to `?63` hold the purpose, `?32` and `?33` the other party's name, `?00` the kind of booking
 *
 * German banks wrap the text mid-word, so lines and subfields are joined without a space
 */
function numbered(
  text: string,
  separator: string,
): Pick<StatementLine, 'payee' | 'description'> {
  const parts = text
    .replace(/\r?\n/g, '')
    .split(new RegExp(`\\${separator}(\\d{2})`))
  const fields = new Map<number, string>()
  for (let i = 1; i < parts.length; i += 2) {
    fields.set(Number(parts[i]), parts[i + 1] ?? '')
  }
  const join = (codes: number[], glue: string) =>
    codes
      .map((code) => fields.get(code) ?? '')
      .join(glue)
      .replace(/\s+/g, ' ')
      .trim() || null
  const purposeCodes = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 60, 61, 62, 63]
  const purpose = join(purposeCodes, '')
  return {
    // Polish banks write the name on separate lines
    payee: join([32, 33], separator === '?' ? '' : ' '),
    description: (purpose && sepaPurpose(purpose).trim()) || join([0], ''),
  }
}

const DUTCH_KEYS =
  'TRTP|IBAN|BIC|NAME|REMI|EREF|MARF|CSID|BUSP|PURP|ORDP|BENM|CNTP|ULTC|ULTD|ADDR|ISDT|RTRN|ACCW|SVCL|IREF|PREF|CDTRREF|CDTRREFTP'

/**
 * Read a `:86:` written in keys between slashes, as Dutch banks do: `/NAME/` holds the other party's name, `/CNTP/` its account, BIC, name and city, `/REMI/` the purpose
 */
function keyed(text: string): Pick<StatementLine, 'payee' | 'description'> {
  const flat = text.replace(/\r?\n/g, '')
  const keys = [...flat.matchAll(new RegExp(`/(${DUTCH_KEYS})/`, 'g'))]
  const values = new Map<string, string>()
  keys.forEach((key, i) => {
    const end = keys[i + 1]?.index ?? flat.length
    values.set(key[1]!, flat.slice(key.index + key[0].length, end))
  })
  const clean = (value: string | undefined) =>
    value
      ?.replace(/^(?:USTD\/\/|STRD\/CUR\/)/, '')
      .replace(/\/+$/, '')
      .trim() || null
  return {
    payee:
      clean(values.get('NAME')) ?? clean(values.get('CNTP')?.split('/')[2]),
    description: clean(values.get('REMI')),
  }
}

/**
 * Read the payee and the description of a `:86:` field. Text in no known structure is the description, in its lines
 */
function details(text: string): Pick<StatementLine, 'payee' | 'description'> {
  const separator = /^(?:\d{3})?([?~^])\d{2}/.exec(text)?.[1]
  if (separator) {
    return numbered(text, separator)
  }
  if (/^\//.test(text) && new RegExp(`/(NAME|REMI|CNTP)/`).test(text)) {
    return keyed(text)
  }
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  return { payee: null, description: lines.join('\n') || null }
}

/**
 * Read the payments of every statement in an MT940 or MT942 file
 *
 * Each field starts with its tag at the start of a line, such as `:61:`. Other lines continue the field before them. `:86:` describes the `:61:` just before it
 */
export function readMt940(text: string): StatementLine[] {
  const fields: { tag: string; value: string }[] = []
  for (const line of text.split(/\r?\n/)) {
    // the SWIFT envelope around the message, such as {1:F01...}{4: and -}
    if (line.startsWith('{') || /^-\}?\s*$/.test(line)) {
      continue
    }
    // `:NS:` is a bank's own field
    const field = /^:(\d{2}[A-Z]?|NS):(.*)$/.exec(line)
    if (field) {
      fields.push({ tag: field[1]!, value: field[2]! })
    } else if (fields.length > 0) {
      fields.at(-1)!.value += `\n${line}`
    }
  }
  const lines: StatementLine[] = []
  let account = ''
  let currency: string | null = null
  fields.forEach(({ tag, value }, i) => {
    if (tag.startsWith('25')) {
      account = accountOf(value)
    } else if (tag === '60F' || tag === '60M') {
      // the mark, the date, then the currency
      currency = value.slice(7, 10)
    } else if (tag === '34F') {
      // MT942 has no opening balance. Its floor limit starts with the currency
      currency = value.slice(0, 3)
    } else if (tag === '61') {
      const next = fields[i + 1]
      lines.push({
        ...statementLine(value),
        ...(next?.tag === '86'
          ? details(next.value.trim())
          : { payee: null, description: null }),
        account,
        currency,
        category: null,
        subcategory: null,
        transferTo: null,
        pending: false,
      })
    }
  })
  return lines
}
