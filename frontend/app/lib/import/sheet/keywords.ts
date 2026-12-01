import { fold } from './values'

/**
 * What a column holds. `credit` and `debit` hold the money in and out of a bank that splits the amount in two columns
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
  'labels',
  'currency',
] as const

export type Role = (typeof ROLES)[number]

/**
 * What a header names. A value date beats a booking date, and a balance is never imported
 */
export type HeaderMeaning = Exclude<Role, 'ignore'> | 'valueDate' | 'balance'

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
 * Get what `header` may name, the most specific first. A header can name several things, such as "Valuta", a value date in German and a currency in Italian
 */
export function headerMeanings(header: string): HeaderMeaning[] {
  const headerWords = words(header)
  const found = PHRASES.filter((phrase) =>
    containsPhrase(headerWords, phrase.words),
  ).sort((a, b) => b.words.length - a.words.length)
  return [...new Set(found.map((phrase) => phrase.meaning))]
}
