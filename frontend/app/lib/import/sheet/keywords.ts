import { fold } from './values'

/**
 * What a column holds. `credit` and `debit` hold the money in and out of a bank that splits the amount in two columns. `kind` tells income, expense and transfers apart, for a file that writes every amount positive. `transfer` tells whether the row is a transfer. `pending` tells whether the bank has yet to book the payment
 */
export const ROLES = [
  'ignore',
  'date',
  'amount',
  'credit',
  'debit',
  'payee',
  'description',
  'account',
  'category',
  'subcategory',
  'labels',
  'currency',
  'kind',
  'transfer',
  'pending',
] as const

export type Role = (typeof ROLES)[number]

/**
 * What a header names. A value date beats a booking date, a balance is never imported, and a category group holds the categories of the category column
 */
export type HeaderMeaning =
  Exclude<Role, 'ignore'> | 'valueDate' | 'balance' | 'categoryGroup'

// in English, French, German, Italian, Spanish, Portuguese, Dutch, Swedish and Polish, without accents and in lowercase
// a phrase matches whole words of the header, so "compte" doesn't match "comptable"
const KEYWORDS: Record<HeaderMeaning, string[]> = {
  valueDate: [
    'value date',
    'date valeur',
    'date de valeur',
    'valeur',
    'valuta',
    'valutadatum',
    'wertstellung',
    'data valuta',
    'fecha valor',
    'data valor',
    'data waluty',
  ],
  date: [
    'date',
    'booking date',
    'transaction date',
    'date de compt',
    'date comptable',
    'date operation',
    'datum',
    'buchungsdatum',
    'data',
    'data contabile',
    'fecha',
    'fecha operacion',
    'data movimento',
    'boekdatum',
    'transaktionsdatum',
    'bokforingsdag',
    'data operacji',
    'data ksiegowania',
  ],
  amount: [
    'amount',
    'montant',
    'betrag',
    'importo',
    'importe',
    'valor',
    'montante',
    'bedrag',
    'belopp',
    'kwota',
  ],
  credit: [
    'credit',
    'credits',
    'paid in',
    'money in',
    'inflow',
    'income',
    'entrees',
    'recettes',
    'gutschrift',
    'haben',
    'eingang',
    'avere',
    'entrate',
    'abono',
    'ingresos',
    'haber',
    'entrada',
    'creditos',
    'inkomsten',
    'insattning',
    'uznania',
    'wplywy',
  ],
  debit: [
    'debit',
    'debits',
    'paid out',
    'money out',
    'outflow',
    'expense',
    'sorties',
    'depenses',
    'lastschrift',
    'belastung',
    'soll',
    'ausgang',
    'dare',
    'uscite',
    'cargo',
    'gastos',
    'debe',
    'saida',
    'debitos',
    'uitgaven',
    'uttag',
    'obciazenia',
    'wydatki',
  ],
  balance: ['balance', 'solde', 'saldo', 'kontostand', 'running balance'],
  payee: [
    'payee',
    'beneficiary',
    'merchant',
    'counterparty',
    'recipient',
    'name',
    'beneficiaire',
    'destinataire',
    'contrepartie',
    'empfanger',
    'auftraggeber',
    'zahlungsempfanger',
    'beguenstigter',
    'beneficiario',
    'destinatario',
    'controparte',
    'ordenante',
    'naam',
    'tegenpartij',
    'mottagare',
    'odbiorca',
    'kontrahent',
  ],
  description: [
    'description',
    'details',
    'memo',
    'note',
    'notes',
    'narrative',
    'text',
    'booking text',
    'libelle',
    'texte',
    'texte comptable',
    'communication',
    'motif',
    'beschreibung',
    'buchungstext',
    'verwendungszweck',
    'descrizione',
    'causale',
    'descripcion',
    'concepto',
    'descricao',
    'omschrijving',
    'mededelingen',
    'beskrivning',
    'meddelande',
    'opis',
    'tytul',
  ],
  account: [
    'account',
    'compte',
    'konto',
    'conto',
    'cuenta',
    'conta',
    'rekening',
    'rachunek',
  ],
  category: [
    'category',
    'categorie',
    'kategorie',
    'categoria',
    'kategori',
    'kategoria',
  ],
  categoryGroup: [
    'category group',
    'groupe de categories',
    'kategoriegruppe',
    'gruppo di categorie',
    'grupo de categorias',
  ],
  subcategory: [
    'subcategory',
    'sub category',
    'sous categorie',
    'unterkategorie',
    'sottocategoria',
    'subcategoria',
  ],
  // a bank's Type column holds values like CARD_PAYMENT, so we only accept a header with both income and expense in it
  kind: ['income expense'],
  transfer: ['transfer'],
  pending: ['pending'],
  labels: [
    'labels',
    'label',
    'tags',
    'tag',
    'etiquettes',
    'etiquette',
    'schlagworte',
    'etichette',
    'etiquetas',
    'etiketten',
    'etiketter',
    'etykiety',
  ],
  currency: [
    'currency',
    'devise',
    'monnaie',
    'wahrung',
    'valuta',
    'divisa',
    'moneda',
    'moeda',
    'munt',
    'waluta',
  ],
}

/**
 * Sign of the amount and whether the row is a transfer, by value of the `kind` column. Each key is the value's `words`, joined by spaces
 */
export const KINDS: ReadonlyMap<string, { sign: 1 | -1; transfer: boolean }> =
  new Map([
    ['income', { sign: 1, transfer: false }],
    ['expense', { sign: -1, transfer: false }],
    ['transfer out', { sign: -1, transfer: true }],
    ['transfer in', { sign: 1, transfer: true }],
  ])

/**
 * Meaning of each value of a `transfer` column, by its `words`. True for a transfer, false for any other row
 */
export const YES_NO: ReadonlyMap<string, boolean> = new Map([
  ['true', true],
  ['yes', true],
  ['1', true],
  ['false', false],
  ['no', false],
  ['0', false],
])

/**
 * Values of a `pending` column that mark a payment the bank has yet to book, by their `words`. A yes from `YES_NO` marks one too
 */
export const PENDING: ReadonlySet<string> = new Set([
  'pending',
  'en attente',
  'ausstehend',
  'vorgemerkt',
  'in attesa',
  'pendiente',
  'pendente',
  'in behandeling',
  'oczekujaca',
  'vantande',
])

/**
 * Split `text` into words without accents and in lowercase
 */
export function words(text: string): string[] {
  return fold(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

const PHRASES = Object.entries(KEYWORDS).flatMap(([meaning, phrases]) =>
  phrases.map((phrase) => ({
    meaning: meaning as HeaderMeaning,
    words: phrase.split(' '),
  })),
)

/**
 * Returns true if `text` holds the words of `phrase` next to each other, both from `words`
 */
export function containsPhrase(text: string[], phrase: string[]): boolean {
  return text.some((_, start) =>
    phrase.every((word, i) => text[start + i] === word),
  )
}

/**
 * A meaning of a header. `exact` is true when the whole header is one phrase of that meaning
 */
export interface HeaderMatch {
  meaning: HeaderMeaning
  exact: boolean
}

/**
 * Get what `header` may name, the most specific first. A header can name several things, such as "Valuta", a value date in German and a currency in Italian
 */
export function headerMeanings(header: string): HeaderMatch[] {
  const headerWords = words(header)
  const found = PHRASES.filter((phrase) =>
    containsPhrase(headerWords, phrase.words),
  ).sort((a, b) => b.words.length - a.words.length)
  const meanings = [...new Set(found.map((phrase) => phrase.meaning))]
  return meanings.map((meaning) => ({
    meaning,
    exact: found.some(
      (phrase) =>
        phrase.meaning === meaning &&
        phrase.words.length === headerWords.length,
    ),
  }))
}
