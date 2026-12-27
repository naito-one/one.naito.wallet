import { and, eq, isNull, not } from 'drizzle-orm'
import * as schema from '~/db/schema'
import type { LocalDb, LocalTx } from '~/sync/store'
import {
  defaultCategoryId,
  findKeyedCategory,
  MISSING_PATH,
  TRANSFERS,
} from '../categories'
import { moneySign, type Money } from '../money'
import { containsPhrase, words } from './sheet/keywords'

/**
 * What the categoriser reads of a row
 */
export interface CategorisedRow {
  payee: string | null
  description: string | null
  value: Money
}

/**
 * Picks the category of an imported row
 */
export type Categoriser = (row: CategorisedRow) => string

/**
 * Gives a payee the spelling the wallet uses for it, or returns it as it is
 */
export type PayeeNamer = (payee: string | null) => string | null

// categories the fallbacks pick, by path
const INCOME_PATH = 'Income'
const REFUNDS_PATH = 'Income/Refunds (tax, purchase)'

// keywords of each default category, by its path. A rule only applies to money going the way of its sign
// in the languages of `sheet/keywords.ts`, plus the brands common in their countries
// when several rules match a row, the one with the longest phrase wins. On a tie the first one listed wins, so the generic words come last
const RULES = (
  [
    {
      path: 'Food, drinks/Groceries',
      sign: -1,
      phrases: [
        'migros',
        'migrolino',
        'coop',
        'denner',
        'aldi',
        'lidl',
        'spar',
        'volg',
        'carrefour',
        'leclerc',
        'auchan',
        'intermarche',
        'monoprix',
        'franprix',
        'super u',
        'hyper u',
        'systeme u',
        'geant casino',
        'cora',
        'delhaize',
        'colruyt',
        'rewe',
        'edeka',
        'kaufland',
        'netto',
        'penny',
        'hofer',
        'billa',
        'tesco',
        'sainsbury',
        'sainsburys',
        'asda',
        'waitrose',
        'morrisons',
        'mercadona',
        'eroski',
        'esselunga',
        'conad',
        'pingo doce',
        'continente',
        'albert heijn',
        'biedronka',
        'zabka',
        'lewiatan',
        'ica',
        'hemkop',
        'willys',
        'walmart',
        'target',
        'costco',
        'kroger',
        'safeway',
        'whole foods',
        'trader joe s',
        'publix',
        'albertsons',
        'supermarket',
        'supermarche',
        'supermarkt',
        'supermercato',
        'supermercado',
        'epicerie',
        'alimentation',
        'lebensmittel',
        'alimentari',
        'grocery',
        'groceries',
        'boulangerie',
        'backerei',
        'bakery',
        'panetteria',
      ],
    },
    {
      path: 'Food, drinks/Restaurant, fast-food',
      sign: -1,
      phrases: [
        'restaurant',
        'ristorante',
        'restaurante',
        'mcdonalds',
        'mcdonald',
        'burger',
        'burgers',
        'burger king',
        'five guys',
        'kfc',
        'taco bell',
        'wendy s',
        'chipotle',
        'dominos',
        'vapiano',
        'nordsee',
        'subway',
        'pizza',
        'pizzeria',
        'sushi',
        'ramen',
        'kebab',
        'doner',
        'falafel',
        'tacos',
        'grill',
        'steakhouse',
        'bistro',
        'brasserie',
        'trattoria',
        'osteria',
        'taverna',
        'gasthaus',
        'gasthof',
        'imbiss',
        'uber eats',
        'deliveroo',
        'just eat',
        'smood',
        'takeaway',
      ],
    },
    {
      path: 'Food, drinks/Bar, cafe',
      sign: -1,
      phrases: [
        'starbucks',
        'cafe',
        'coffee',
        'kaffee',
        'caffe',
        'bar',
        'pub',
        'terrasse',
        'terrazza',
        'terraza',
        'terras',
      ],
    },
    {
      path: 'Transportation/Public transport',
      sign: -1,
      phrases: [
        'sbb',
        'cff',
        'ffs',
        'bls',
        'tpg',
        'vbz',
        'bernmobil',
        'postauto',
        'carpostal',
        'ratp',
        'sncf',
        'deutsche bahn',
        'trenitalia',
        'renfe',
        'tfl',
        'oebb',
        'bus',
        'tram',
        'metro',
        'transports publics',
        'offentlicher verkehr',
        'verkehrsbetriebe',
        'trasporti pubblici',
        'transporte publico',
      ],
    },
    {
      path: 'Transportation/Taxi',
      sign: -1,
      phrases: ['uber', 'taxi', 'bolt', 'lyft'],
    },
    {
      path: 'Transportation/Long distance',
      sign: -1,
      phrases: [
        'easyjet',
        'ryanair',
        'lufthansa',
        'air france',
        'klm',
        'flixbus',
      ],
    },
    {
      path: 'Vehicle/Fuel, electricity',
      sign: -1,
      phrases: [
        'shell',
        'esso',
        'avia',
        'agrola',
        'tamoil',
        'socar',
        'totalenergies',
        'tankstelle',
        'fuel',
      ],
    },
    {
      path: 'Vehicle/Parking',
      sign: -1,
      phrases: ['parking', 'parkhaus', 'easypark', 'parkingpay'],
    },
    {
      path: 'Housing/Rent',
      sign: -1,
      phrases: [
        'loyer',
        'miete',
        'rent',
        'affitto',
        'alquiler',
        'huur',
        'hyra',
        'czynsz',
      ],
    },
    {
      path: 'Housing/Energy, utilities',
      sign: -1,
      phrases: [
        'romande energie',
        'ewz',
        'bkw',
        'groupe e',
        'edf',
        'engie',
        'electricite',
        'strom',
      ],
    },
    {
      path: 'Communication, PC/Phone, cell phone',
      sign: -1,
      phrases: [
        'swisscom',
        'sunrise',
        'salt',
        'orange',
        'vodafone',
        'telekom',
        'wingo',
        'yallo',
      ],
    },
    {
      path: 'Communication, PC/Software, apps, games',
      sign: -1,
      phrases: [
        'steam',
        'steampowered',
        'anthropic',
        'openai',
        'proton',
        'infomaniak',
        'github',
        'jetbrains',
        'adobe',
        'microsoft',
        'google play',
        'google one',
        'google cloud',
        'app store',
        'apple com',
        'itunes',
        'nintendo',
        'playstation',
        'xbox',
        'epic games',
        'gog',
        'humble bundle',
        'dropbox',
        '1password',
        'bitwarden',
        'figma',
        'hetzner',
        'ovh',
        'digitalocean',
      ],
    },
    {
      path: 'Life, entertainement/TV, streaming',
      sign: -1,
      phrases: [
        'netflix',
        'spotify',
        'disney',
        'prime video',
        'deezer',
        'serafe',
      ],
    },
    {
      path: 'Life, entertainement/Books, audio, subscriptions',
      sign: -1,
      phrases: [
        'audible',
        'kindle',
        'patreon',
        'payot',
        'fnac',
        'orell fussli',
        'thalia',
        'ex libris',
      ],
    },
    {
      path: 'Life, entertainement/Health care, doctor',
      sign: -1,
      phrases: [
        'pharmacie',
        'apotheke',
        'pharmacy',
        'farmacia',
        'apotek',
        'apteka',
        'amavita',
        'sun store',
        'medecin',
        'arzt',
        'doctor',
        'hopital',
        'spital',
        'hospital',
        'dentiste',
        'zahnarzt',
        'dentist',
      ],
    },
    {
      path: 'Life, entertainement/Active sport, fitness',
      sign: -1,
      phrases: ['fitness', 'gym', 'basic fit'],
    },
    {
      path: 'Life, entertainement/Holiday, trips, hotels',
      sign: -1,
      phrases: ['hotel', 'airbnb', 'booking com', 'expedia'],
    },
    {
      path: 'Shopping/Clothes, shoes',
      sign: -1,
      phrases: [
        'zara',
        'uniqlo',
        'zalando',
        'h m',
        'c a',
        'adidas',
        'adidassport',
        'nike',
        'primark',
        'mango',
        'bershka',
        'pull bear',
        'kiabi',
        'snipes',
      ],
    },
    {
      path: 'Shopping/Electronics, accessories',
      sign: -1,
      phrases: [
        'digitec',
        'galaxus',
        'mediamarkt',
        'media markt',
        'fust',
        'interdiscount',
      ],
    },
    {
      path: 'Shopping/Home, garden',
      sign: -1,
      phrases: [
        'ikea',
        'landi',
        'jumbo',
        'bau hobby',
        'do it baumarkt',
        'hornbach',
        'obi',
        'bauhaus',
        'toom',
        'hagebau',
        'leroy merlin',
        'castorama',
        'bricorama',
        'conforama',
        'jysk',
        'micasa',
        'pfister',
        'home depot',
        'lowe s',
      ],
    },
    {
      path: 'Financial expenses/Charges, Fees',
      sign: -1,
      phrases: [
        'frais',
        'gebuhr',
        'gebuhren',
        'fee',
        'fees',
        'commissione',
        'comision',
        'ups',
        'dhl',
        'fedex',
        'dpd',
        'gls',
        'post',
        'poste',
        'posta',
        'correos',
        'postnl',
        'bpost',
        'postnord',
        'poczta',
        'royal mail',
        'usps',
        'chronopost',
        'colissimo',
      ],
    },
    {
      path: 'Financial expenses/Insurances',
      sign: -1,
      phrases: [
        'assurance',
        'assurances',
        'versicherung',
        'versicherungen',
        'insurance',
        'insurances',
        'assicurazione',
        'assicurazioni',
        'seguro',
        'seguros',
        'verzekering',
        'forsakring',
        'ubezpieczenie',
        'avs',
        'ahv',
        'suva',
        'helvetia',
        'axa',
        'mobiliar',
        'allianz',
        'generali',
        'css',
        'helsana',
        'swica',
        'sanitas',
        'groupe mutuel',
        'visana',
        'concordia',
        'assura',
      ],
    },
    {
      path: 'Financial expenses/Taxes',
      sign: -1,
      phrases: [
        'impots',
        'impot',
        'steuern',
        'steueramt',
        'steuerverwaltung',
        'finanzamt',
        'tax',
        'taxes',
        'imposte',
        'impuestos',
        'hacienda',
        'belastingdienst',
        'skatteverket',
        'urzad skarbowy',
        'irs',
        'hmrc',
        'contributions',
        'republique',
        'republik',
        'repubblica',
        'republica',
        'republiek',
        'canton',
        'kanton',
        'cantone',
        'commune',
        'gemeinde',
        'comune',
        'municipio',
        'ayuntamiento',
        'gemeente',
        'kommun',
        'gmina',
      ],
    },
    {
      path: 'Income/Wage, invoices',
      sign: 1,
      phrases: [
        'salaire',
        'lohn',
        'gehalt',
        'salary',
        'wage',
        'payroll',
        'stipendio',
        'salario',
        'nomina',
        'salaris',
        'lon',
        'wynagrodzenie',
        'facture',
        'factures',
        'invoice',
        'invoices',
        'rechnung',
        'rechnungen',
        'fattura',
        'factura',
        'fatura',
        'factuur',
        'faktura',
      ],
    },
    {
      path: 'Income/Rental income',
      sign: 1,
      phrases: [
        'loyer',
        'miete',
        'rent',
        'affitto',
        'alquiler',
        'aluguel',
        'huur',
        'hyra',
        'czynsz',
      ],
    },
    {
      path: 'Income/Refunds (tax, purchase)',
      sign: 1,
      phrases: [
        'remboursement',
        'ruckerstattung',
        'refund',
        'rimborso',
        'reembolso',
        'terugbetaling',
        'aterbetalning',
        'zwrot',
      ],
    },
    {
      path: 'Income/Interests, dividends',
      sign: 1,
      phrases: [
        'interets',
        'zins',
        'zinsen',
        'interest',
        'dividend',
        'dividende',
        'dividendo',
        'interessi',
      ],
    },
    {
      path: 'Food, drinks',
      sign: -1,
      phrases: [
        'food',
        'nourriture',
        'cibo',
        'comida',
        'voedsel',
        'jedzenie',
        'drinks',
        'boissons',
        'getranke',
        'bevande',
        'bebidas',
        'dranken',
        'drycker',
        'napoje',
      ],
    },
    {
      path: 'Shopping',
      sign: -1,
      phrases: [
        'boutique',
        'shop',
        'shopping',
        'store',
        'magasin',
        'laden',
        'negozio',
        'tienda',
        'loja',
        'winkel',
        'butik',
        'sklep',
      ],
    },
    {
      path: 'Transportation/Public transport',
      sign: -1,
      phrases: [
        'transport',
        'transports',
        'verkehr',
        'trasporti',
        'transporte',
        'transportes',
        'vervoer',
        'transportu',
      ],
    },
  ] satisfies { path: string; sign: -1 | 1; phrases: string[] }[]
).map((rule) => ({ ...rule, phrases: rule.phrases.map(words) }))

// words of a cash withdrawal, in the languages of `sheet/keywords.ts`. The cash leaves the wallet, unless the user tells us which account it went to. Card networks such as Bancomat and Multibanco are left out, because statements name them on purchases too
const WITHDRAWAL = [
  'atm',
  'cash withdrawal',
  'retrait',
  'distributeur',
  'geldautomat',
  'bargeldbezug',
  'prelievo',
  'prelevamento',
  'cajero',
  'retirada',
  'levantamento',
  'geldopname',
  'pinautomaat',
  'uttag',
  'kontantuttag',
  'bankomat',
  'wyplata',
].map(words)

/**
 * Get the given name without case, accents or punctuation, to compare names. Null when the name has no letter or digit
 */
export function nameKey(text: string | null): string | null {
  return (text && words(text).join(' ')) || null
}

/**
 * Returns true if `word` is a code a bank adds to a payee, such as a store or order number: at least 3 digits, or at least 5 letters and digits with 2 digits among them
 */
function isCode(word: string): boolean {
  const digits = word.match(/\p{N}/gu)?.length ?? 0
  return digits === word.length ? digits >= 3 : digits >= 2 && word.length >= 5
}

/**
 * Get the given payee as `nameKey` does, without the codes after its first word, so `MIGROS 4471` equals `Migros`
 */
export function payeeNameKey(payee: string | null): string | null {
  return (
    (payee &&
      words(payee)
        .filter((word, i) => i === 0 || !isCode(word))
        .join(' ')) ||
    null
  )
}

/**
 * Get the payee of a row as we compare it: the payee without its codes, or the description when there is no payee. A description keeps its codes, since they often tell two payments apart, such as invoice numbers
 */
export function payeeKey(
  row: Pick<CategorisedRow, 'payee' | 'description'>,
): string | null {
  return row.payee === null ? nameKey(row.description) : payeeNameKey(row.payee)
}

/**
 * Returns true if both rows have the same payee and their money goes the same way
 */
export function samePayee(a: CategorisedRow, b: CategorisedRow): boolean {
  const key = payeeKey(a)
  return (
    key !== null &&
    key === payeeKey(b) &&
    isIncome(a.value) === isIncome(b.value)
  )
}

function isIncome(value: Money): boolean {
  return moneySign(value) > 0
}

/**
 * Get the records of a wallet that the categoriser learns from. We leave out deleted records, transfers, and records under a category with a key, such as adjustments and debts
 */
export function learnedRecords(tx: LocalDb | LocalTx, walletId: string) {
  return tx
    .select({
      id: schema.records.id,
      payee: schema.records.payee,
      description: schema.records.description,
      value: schema.records.value,
      categoryId: schema.records.categoryId,
    })
    .from(schema.records)
    .innerJoin(
      schema.accounts,
      eq(schema.accounts.id, schema.records.accountId),
    )
    .innerJoin(
      schema.categories,
      eq(schema.categories.id, schema.records.categoryId),
    )
    .where(
      and(
        eq(schema.accounts.walletId, walletId),
        not(schema.records.deleted),
        isNull(schema.records.transferId),
        isNull(schema.categories.key),
      ),
    )
}

/**
 * Build the function giving a payee the spelling the wallet uses most for it. A payee the wallet only knows with a code, or doesn't know, stays as it is
 */
export async function createPayeeNamer(
  tx: LocalDb | LocalTx,
  walletId: string,
): Promise<PayeeNamer> {
  // uses of each spelling, by payee
  const spellings = new Map<string, Map<string, number>>()
  for (const { payee } of await learnedRecords(tx, walletId)) {
    const key = payeeNameKey(payee)
    if (!payee || !key || nameKey(payee) !== key) {
      continue
    }
    const counts = spellings.get(key) ?? new Map<string, number>()
    counts.set(payee, (counts.get(payee) ?? 0) + 1)
    spellings.set(key, counts)
  }
  const names = new Map(
    [...spellings].map(([key, counts]) => [
      key,
      [...counts].sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
      )[0]![0],
    ]),
  )
  return (payee) => names.get(payeeNameKey(payee) ?? '') ?? payee
}

/**
 * Build the function picking the category of an imported row
 *
 * We pick the category the wallet uses most for the same payee with money going the same way. Then a cash withdrawal goes under Transfers, as a transfer out of the wallet, and other rows under the default category whose keywords match. Failing all, money coming in goes under Refunds when an expense keyword matches, and under Income otherwise. Money going out goes under Missing
 *
 * A default category the user deleted is never picked. We fall back to the next step instead. Missing is picked even when deleted, because the review creates it again
 *
 * @param autoCategorise False to put every row in the Missing category
 */
export async function createCategoriser(
  tx: LocalDb | LocalTx,
  wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
  autoCategorise: boolean,
): Promise<Categoriser> {
  const live = new Set(
    (
      await tx
        .select({ id: schema.categories.id })
        .from(schema.categories)
        .where(
          and(
            eq(schema.categories.walletId, wallet.id),
            not(schema.categories.deleted),
          ),
        )
    ).map((category) => category.id),
  )
  const existing = (path: string) => {
    const id = defaultCategoryId(wallet.idKey, path)
    return live.has(id) ? id : null
  }
  const missing = defaultCategoryId(wallet.idKey, MISSING_PATH)
  if (!autoCategorise) {
    return () => missing
  }

  // uses of each category, by payee and the way the money goes
  const history = new Map<string, Map<string, number>>()
  const historyKey = (row: CategorisedRow) => {
    const key = payeeKey(row)
    return key && `${isIncome(row.value)}:${key}`
  }
  for (const record of await learnedRecords(tx, wallet.id)) {
    const key = historyKey(record)
    // a record still in Missing was never categorised
    if (!key || !live.has(record.categoryId) || record.categoryId === missing) {
      continue
    }
    const counts = history.get(key) ?? new Map<string, number>()
    counts.set(record.categoryId, (counts.get(record.categoryId) ?? 0) + 1)
    history.set(key, counts)
  }
  const rules = RULES.map((rule) => ({
    ...rule,
    id: existing(rule.path),
  })).filter((rule) => rule.id !== null)
  const income = existing(INCOME_PATH)
  const refunds = existing(REFUNDS_PATH)
  const transfers = await findKeyedCategory(tx, wallet.id, TRANSFERS)

  return (row) => {
    const key = historyKey(row)
    const counts = key ? history.get(key) : undefined
    if (counts) {
      return [...counts].sort((a, b) => b[1] - a[1])[0]![0]
    }
    const text = words(`${row.payee ?? ''} ${row.description ?? ''}`)
    if (!isIncome(row.value)) {
      const withdrawal = WITHDRAWAL.some((phrase) =>
        containsPhrase(text, phrase),
      )
      return (
        (withdrawal && transfers) || bestRule(rules, -1, text)?.id || missing
      )
    }
    return (
      bestRule(rules, 1, text)?.id ??
      (bestRule(rules, -1, text) ? refunds : null) ??
      income ??
      missing
    )
  }
}

/**
 * Find the rule for money going the way of `sign` that matches the longest phrase in `text`. On a tie, the first rule listed wins
 */
function bestRule<Rule extends (typeof RULES)[number]>(
  rules: Rule[],
  sign: -1 | 1,
  text: string[],
): Rule | null {
  let best: Rule | null = null
  let length = 0
  for (const rule of rules) {
    if (rule.sign !== sign) {
      continue
    }
    for (const phrase of rule.phrases) {
      if (phrase.length > length && containsPhrase(text, phrase)) {
        best = rule
        length = phrase.length
      }
    }
  }
  return best
}
