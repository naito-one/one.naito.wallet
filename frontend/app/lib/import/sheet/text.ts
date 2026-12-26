/**
 * Payee and description read from a bank's booking text
 */
export interface CleanText {
  payee: string | null
  description: string | null
}

/**
 * Turn a list of words into a regular expression matching any of them at the start of the text, longest first. The words are regular expression sources, so they can spell accents as classes
 */
function startingWith(words: string[], after: string): RegExp {
  const sorted = [...words].sort((a, b) => b.length - a.length)
  return new RegExp(`^(?:${sorted.join('|')})${after}`, 'iu')
}

// the kind of booking a bank writes before the payee. We keep the words of a cash withdrawal in the payee, because the categoriser needs them to recognise it
const KIND = startingWith(
  [
    // French
    'achats? carte de d[ée]bit',
    'paiement carte',
    'd[ée]bit e-banking',
    'cr[ée]dit e-banking',
    'ordre permanent',
    'pr[ée]l[èe]vement',
    'virement',
    'bonification',
    'paiement',
    'd[ée]bit',
    'cr[ée]dit',
    // German
    'einkauf debitkarte',
    'kartenzahlung',
    'gutschrift',
    'lastschrift',
    'belastung',
    'dauerauftrag',
    '[üu]berweisung',
    'zahlung',
    // English
    'card purchase',
    'card payment',
    'payment from',
    'payment to',
    'transfer from',
    'transfer to',
    'direct debit',
    'standing order',
    'purchase',
    'payment',
    'transfer',
    'credit',
    'debit',
    // Italian
    'acquisto carta',
    'pagamento',
    'accredito',
    'addebito',
    'bonifico',
    // Spanish
    'compra con tarjeta',
    'transferencia',
    'abono',
    'cargo',
    'pago',
    // payment apps
    'twint',
  ],
  String.raw`(?:\s+|$)`,
)

// labels written before the purpose of the payment. That purpose becomes the description
const PURPOSE = startingWith(
  [
    'objet du paiement',
    'communication',
    'motif',
    'verwendungszweck',
    'zahlungszweck',
    'mitteilung',
    'betreff',
    'payment purpose',
    'purpose',
    'reference',
    'remittance information',
    'causale',
    'concepto',
    'omschrijving',
  ],
  String.raw`\s*:\s*`,
)

// a label whose value is a number nobody reads, such as a card or reference number. We drop everything from it to the end of the line
const NUMBER_LABEL =
  /\b(?:num[ée]ro de (?:carte|r[ée]f[ée]rence)|n° de carte|kartennummer|referenznummer|card (?:no\.?|number)|reference number|numero di (?:carta|riferimento)|n[úu]mero de tarjeta|iban|bic)\b.*$/iu

const NOISE = [
  // dates and times
  /\b\d{1,2}[./]\d{1,2}[./]\d{2,4}\b/g,
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b\d{1,2}:\d{2}(?::\d{2})?\b/g,
  // identifiers
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  /\+\d{8,}/g,
  /\b\d{10,}\b/g,
  /\b\d{4,6}[*X]{4,}\d{4}\b/g,
]

function tidy(text: string): string {
  return text.replace(/\s+/g, ' ').replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, '')
}

/**
 * Drop the kind of booking, the dates and the identifiers from one line of booking text
 */
function payeeOf(line: string): string {
  let text = line.replace(NUMBER_LABEL, '')
  for (const pattern of NOISE) {
    text = text.replace(pattern, ' ')
  }
  text = tidy(text)
  let previous
  while (previous !== text) {
    previous = text
    text = text.replace(KIND, '')
  }
  return tidy(text)
}

/**
 * Read the payee and the purpose of the payment from a bank's booking text
 *
 * The first line holds the kind of booking and the payee, sometimes cut short and repeated in full on the next line, followed by the payee's address. Only a labelled purpose, such as "Verwendungszweck:", becomes the description
 */
export function cleanText(text: string): CleanText {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  let description: string | null = null
  const unlabelled: string[] = []
  for (const line of lines) {
    const purpose = PURPOSE.exec(line)
    if (purpose) {
      description ??= tidy(line.slice(purpose[0].length)) || null
    } else if (NUMBER_LABEL.exec(line)?.index !== 0) {
      unlabelled.push(line)
    }
  }

  const [first = '', second] = unlabelled.map(payeeOf)
  let payee = first
  // the first line cut the payee short, or repeats it, and the lines after it are the address
  if (second && (!first || second.startsWith(first))) {
    payee = second
  }
  return { payee: payee || null, description }
}
