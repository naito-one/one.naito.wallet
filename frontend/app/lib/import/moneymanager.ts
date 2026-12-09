import { DateTime } from 'luxon'
import { nameColor } from '~/utils'
import type * as schema from '~/db/schema'
import {
  ADJUSTMENTS,
  defaultCategoryId,
  defaultCategoryRows,
  KEYED_CATEGORY_PATHS,
  NEW_CATEGORY_COLOR,
  NEW_CATEGORY_ICON,
  TRANSFERS,
} from '../categories'
import { DEFAULT_CURRENCY, parseCurrency } from '../currencies'
import { negateMoney, toMoney, type Money } from '../money'
import { convertMoney, toRate } from '../rates'
import {
  deviceZone,
  normaliseRule,
  occurrenceId,
  occurrencesBetween,
} from '../recurrence'
import { newIdKey } from '../uuid'
import {
  syncTables,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import { accountCurrencies } from './rows'
import type { SqliteFile, SqliteRow, SqliteValue } from './sqlite'
import {
  RANDOM_IDS,
  type IdSource,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'

/**
 * Path of the default category for each category Money Manager seeds, by its `uid`
 *
 * Money Manager names them in the language of the install, and the user can rename them, but the uid stays the same
 */
// read from a French install. the comments are its names
const SEEDED_PATHS: Readonly<Record<string, string>> = {
  1: 'Income/Dues, grants', // Allocation
  2: 'Income/Wage, invoices', // Salaire
  3: 'Income', // Argent de poche
  4: 'Income/Wage, invoices', // Prime
  5: 'Income', // Autres
  6: 'Food, drinks', // Alimentation
  7: 'Life, entertainement', // Vie sociale
  8: 'Life, entertainement/Education, development', // Self-development, missing from the French install
  9: 'Transportation', // Transport
  10: 'Life, entertainement/Culture, sport events', // Culture
  11: 'Shopping/Home, garden', // Produits ménagers
  12: 'Shopping/Clothes, shoes', // Vêtement
  13: 'Life, entertainement/Wellness, beauty', // Beauté
  14: 'Life, entertainement/Health care, doctor', // Santé
  15: 'Life, entertainement/Education, development', // Éducation
  16: 'Life, entertainement/Charity, gifts', // Cadeau
  17: 'Others', // Autres
  18: 'Food, drinks/Restaurant, fast-food', // Déjeuner
  19: 'Food, drinks/Restaurant, fast-food', // Dîner
  20: 'Food, drinks/Restaurant, fast-food', // Restaurant
  21: 'Food, drinks/Bar, cafe', // Boisson
  22: 'Life, entertainement', // Ami
  23: 'Life, entertainement', // Rendez-vous
  24: 'Life, entertainement', // Fête
  25: 'Life, entertainement', // Sortie
  26: 'Transportation/Public transport', // Bus
  27: 'Transportation/Public transport', // Métro
  28: 'Transportation/Taxi', // Taxi
  29: 'Vehicle', // Voiture
  30: 'Life, entertainement/Books, audio, subscriptions', // Livre
  31: 'Life, entertainement/Culture, sport events', // Film
  32: 'Life, entertainement/Books, audio, subscriptions', // Musique
  33: 'Communication, PC/Software, apps, games', // Application
  34: 'Shopping/Electronics, accessories', // Électroménager
  35: 'Shopping/Home, garden', // Meuble
  36: 'Shopping/Home, garden', // Cuisine
  37: 'Life, entertainement/Wellness, beauty', // Toilette
  38: 'Food, drinks/Groceries', // Épicerie
  39: 'Shopping/Clothes, shoes', // Vêtement
  40: 'Shopping/Clothes, shoes', // Mode
  41: 'Shopping/Clothes, shoes', // Chaussures
  42: 'Shopping/Clothes, shoes', // Blanchisserie
  43: 'Life, entertainement/Wellness, beauty', // Cosmétiques
  44: 'Life, entertainement/Wellness, beauty', // Maquillage
  45: 'Life, entertainement/Wellness, beauty', // Accessoires
  46: 'Life, entertainement/Wellness, beauty', // Beauté
  47: 'Life, entertainement/Health care, doctor', // Santé
  48: 'Life, entertainement/Active sport, fitness', // Yoga
  49: 'Life, entertainement/Health care, doctor', // Hôpital
  50: 'Life, entertainement/Health care, doctor', // Médicaments
  51: 'Life, entertainement/Education, development', // Scolarité
  52: 'Life, entertainement/Education, development', // Livres
  53: 'Life, entertainement/Education, development', // Fournitures
  54: 'Life, entertainement/Education, development', // Cours
}

/**
 * Recurrence rule of each `REPEAT_TYPE` of Money Manager. A type missing here becomes a one-time planned payment
 */
export const REPEAT_RULES: Readonly<Record<number, string>> = {
  5: 'FREQ=DAILY',
  9: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
  10: 'FREQ=WEEKLY;BYDAY=SA,SU',
  6: 'FREQ=WEEKLY',
  7: 'FREQ=WEEKLY;INTERVAL=2',
  15: 'FREQ=WEEKLY;INTERVAL=4',
  1: 'FREQ=MONTHLY',
  8: 'FREQ=MONTHLY;BYMONTHDAY=-1',
  2: 'FREQ=MONTHLY;INTERVAL=2',
  3: 'FREQ=MONTHLY;INTERVAL=3',
  4: 'FREQ=MONTHLY;INTERVAL=4',
  16: 'FREQ=MONTHLY;INTERVAL=6',
  17: 'FREQ=YEARLY',
}

/**
 * `DO_TYPE` of a Money Manager record
 */
const INCOME = 0
const TRANSFER_OUT = 3
const TRANSFER_IN = 4
const BALANCE_UP = 7

/**
 * `ctgUid` of a record that changes an account's balance to the one the user typed. An increase has the type `BALANCE_UP`, a decrease is an expense
 */
const BALANCE_CATEGORY = '-4'

/**
 * Matches the uid of a record a repeating transaction created, `<repeat uid>_<YYYY-MM-DD>_<n>`, capturing its day
 */
const CREATED_DAY = /_(\d{4}-\d{2}-\d{2})_\d+$/

function text(value: SqliteValue | undefined): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function deleted(row: SqliteRow, column: string): boolean {
  return Number(row[column]) === 1
}

/**
 * Get a date from milliseconds since the epoch, stored as a number or a text
 */
function moment(value: SqliteValue | undefined): Date | null {
  const date = new Date(Number(value))
  return value === null || Number.isNaN(date.getTime()) ? null : date
}

function signed(value: Money, type: number): Money {
  return [INCOME, TRANSFER_IN, BALANCE_UP].includes(type)
    ? value
    : negateMoney(value)
}

interface MoneyManagerImport {
  contents: Map<ClientSyncTable, Row[]>
  recordCount: number
  mainCurrency: SqliteRow | undefined
}

function currencyCode(currency: SqliteRow): string | null {
  const code = text(currency.ISO) ?? text(currency.NAME)
  return code && parseCurrency(code, [])
}

function buildMoneyManager(
  file: SqliteFile,
  wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
  currency: string,
  categoryNames: Partial<Record<string, string>> = {},
  sourceIds: IdSource = RANDOM_IDS,
): MoneyManagerImport {
  const walletId = wallet.id
  const created = new Date()
  const zone = deviceZone()
  const rows: Partial<Record<SyncTableName, Row[]>> = {}
  const push = (name: SyncTableName, row: Row) => {
    ;(rows[name] ??= []).push(row)
  }
  const table = (name: string) => file.table(name) ?? []

  const currencies = new Map(
    table('CURRENCY').map((row) => [String(row.uid), row]),
  )
  const mainCurrency = [...currencies.values()].find(
    (row) => Number(row.IS_MAIN_CURRENCY) === 1 && !deleted(row, 'IS_DEL'),
  )

  // Money Manager's rate is how many units of the main currency one unit is worth
  const rateOf = (currencyUid: SqliteValue | undefined) => {
    const rate = Number(currencies.get(String(currencyUid))?.RATE)
    return rate > 0 ? toRate(rate) : '1'
  }

  const accountIds = new Map<string, string>()
  const assetCurrencies = new Map<string, SqliteValue>()
  for (const asset of table('ASSETS')) {
    const uid = String(asset.uid)
    const id = sourceIds.id(`asset:${uid}`)
    accountIds.set(uid, id)
    assetCurrencies.set(uid, asset.currencyUid ?? null)
    const name = text(asset.NIC_NAME) ?? 'Account'
    const assetCurrency = currencies.get(String(asset.currencyUid))
    push('accounts', {
      id,
      walletId,
      name,
      color: nameColor(name),
      currency: (assetCurrency && currencyCode(assetCurrency)) ?? currency,
      rate: rateOf(asset.currencyUid),
      decimals:
        typeof assetCurrency?.DECIMAL_POINT === 'number'
          ? assetCurrency.DECIMAL_POINT
          : undefined,
      created,
    })
  }

  const labelIds = new Map<string, string>()
  for (const tag of table('TAG')) {
    if (deleted(tag, 'isDel')) {
      continue
    }
    const uid = String(tag.uid)
    const id = sourceIds.id(`tag:${uid}`)
    labelIds.set(uid, id)
    const name = text(tag.name) ?? 'Label'
    push('labels', { id, walletId, name, color: nameColor(name), created })
  }
  const recordTags = new Map<string, string[]>()
  for (const link of table('TX_TAG')) {
    if (!deleted(link, 'isDel') && labelIds.has(String(link.tagUid))) {
      const tags = recordTags.get(String(link.txUid)) ?? []
      tags.push(String(link.tagUid))
      recordTags.set(String(link.txUid), tags)
    }
  }

  const categoryOf = (path: string) => defaultCategoryId(wallet.idKey, path)
  const transfersCategory = categoryOf(KEYED_CATEGORY_PATHS[TRANSFERS]!)
  const adjustmentsCategory = categoryOf(KEYED_CATEGORY_PATHS[ADJUSTMENTS]!)
  for (const row of defaultCategoryRows(wallet, categoryNames)) {
    push('categories', row)
  }
  const categoryIds = new Map<string, string>()
  const userCategories = table('ZCATEGORY').filter(
    (row) => !deleted(row, 'C_IS_DEL'),
  )
  // Money Manager has two levels, so every parent is a root
  const isRoot = (row: SqliteRow) => !text(row.pUid) || row.pUid === '0'
  for (const row of [
    ...userCategories.filter(isRoot),
    ...userCategories.filter((row) => !isRoot(row)),
  ]) {
    const uid = String(row.uid)
    const seeded = SEEDED_PATHS[uid]
    if (seeded) {
      categoryIds.set(uid, categoryOf(seeded))
      continue
    }
    const parent = isRoot(row) ? null : categoryIds.get(String(row.pUid))
    if (parent === undefined) {
      // its parent is deleted
      continue
    }
    const id = sourceIds.id(`category:${uid}`)
    categoryIds.set(uid, id)
    push('categories', {
      id,
      walletId,
      categoryId: parent,
      name: text(row.NAME) ?? 'Category',
      color: NEW_CATEGORY_COLOR,
      icon: NEW_CATEGORY_ICON,
      key: null,
    })
  }
  const categoryFor = (type: number, ctgUid: SqliteValue | undefined) => {
    if (type === TRANSFER_OUT || type === TRANSFER_IN) {
      return transfersCategory
    }
    if (String(ctgUid) === BALANCE_CATEGORY) {
      return adjustmentsCategory
    }
    return (
      categoryIds.get(String(ctgUid)) ??
      categoryOf(type === INCOME ? 'Income' : 'Others')
    )
  }

  const records = table('INOUTCOME')
  const dayIn = (iso: string) => DateTime.fromISO(iso, { zone }).toJSDate()
  // Money Manager writes the dates of a repeat at midnight in the phone's zone. The file doesn't name that zone. A record a repeat created holds its day in its uid, and comparing the two gives the phone's offset from UTC
  const phoneOffset = records
    .map((record) => {
      const day = CREATED_DAY.exec(String(record.uid))?.[1]
      const date = moment(record.ZDATE)
      return day && date
        ? date.getTime() - Date.parse(`${day}T00:00:00Z`)
        : null
    })
    .find((offset) => offset !== null)
  /**
   * Get the phone's day of `date`, as midnight in the device's zone
   */
  const dayOf = (date: Date) =>
    phoneOffset === undefined
      ? DateTime.fromJSDate(date, { zone }).startOf('day').toJSDate()
      : dayIn(new Date(date.getTime() - phoneOffset).toISOString().slice(0, 10))

  // planned payment and row id of each record a repeating transaction created, by record uid
  const occurrences = new Map<string, { plannedId: string; id: string }>()
  for (const repeat of table('REPEATTRANSACTION')) {
    const accountId = accountIds.get(String(repeat.assetUid))
    const next = moment(repeat.NEXT_DATE)
    if (deleted(repeat, 'IS_DEL') || !accountId || !next) {
      continue
    }
    const uid = String(repeat.uid)
    const linked = records.filter((record) =>
      String(record.uid).startsWith(`${uid}_`),
    )
    const days = linked.flatMap((record) => {
      const named = CREATED_DAY.exec(String(record.uid))?.[1]
      const date = moment(record.ZDATE)
      if (named) {
        return [{ record, day: dayIn(named) }]
      }
      return date ? [{ record, day: dayOf(date) }] : []
    })
    const startDate = days.reduce(
      (oldest, { day }) => (day < oldest ? day : oldest),
      dayOf(next),
    )
    const code = REPEAT_RULES[Number(repeat.REPEAT_TYPE)]
    const rule = code ? normaliseRule(code, startDate, zone) : null
    const type = Number(repeat.DO_TYPE)
    const id = sourceIds.id(`repeat:${uid}`)
    const idKey = sourceIds.idKey(`repeat:${uid}`)
    push('planned', {
      id,
      accountId,
      toAccountId:
        type === TRANSFER_OUT
          ? (accountIds.get(String(repeat.toAssetUid)) ?? null)
          : null,
      categoryId: categoryFor(type, repeat.ctgUid),
      debtId: null,
      name: text(repeat.MEMO) ?? text(repeat.PAYEE) ?? '',
      // the user picks the currency of a repeat apart from its account
      value: signed(
        convertMoney(
          toMoney(Number(repeat.AMOUNT_SUB) || 0),
          rateOf(repeat.currencyUid),
          rateOf(assetCurrencies.get(String(repeat.assetUid))),
        ),
        type,
      ),
      payee: text(repeat.PAYEE),
      description: text(repeat.MEMO),
      startDate,
      recurrenceRule: rule,
      timezone: zone,
      // Money Manager creates every occurrence without asking
      autoValidate: true,
      idKey,
      created,
    })

    // records can be ahead of the next date, when Money Manager creates a month at once
    const last = days.reduce(
      (latest, { day }) => (day > latest ? day : latest),
      dayOf(next),
    )
    const scheduled = occurrencesBetween(
      startDate,
      rule,
      startDate,
      DateTime.fromJSDate(last).plus({ days: 1 }).toJSDate(),
      zone,
    )
    const scheduledTimes = new Set(scheduled.map((date) => date.getTime()))
    // occurrence ids given out, as `<time>:<half>`. a transfer creates two records a day, one per half
    const kept = new Set<string>()
    for (const { record, day } of days) {
      if (deleted(record, 'IS_DEL')) {
        continue
      }
      const half =
        Number(record.DO_TYPE) === TRANSFER_IN ? 'records:in' : 'records'
      const slot = `${day.getTime()}:${half}`
      // a second record of the same day keeps an id of its own
      const onSchedule = scheduledTimes.has(day.getTime()) && !kept.has(slot)
      if (onSchedule) {
        kept.add(slot)
      }
      occurrences.set(String(record.uid), {
        plannedId: id,
        id: onSchedule
          ? occurrenceId(idKey, day, half)
          : sourceIds.id(`record:${String(record.uid)}`),
      })
    }
    // an occurrence before the next date without a record was deleted by the user
    for (const date of scheduled) {
      if (date < dayOf(next) && !kept.has(`${date.getTime()}:records`)) {
        push('planned_entries', {
          id: occurrenceId(idKey, date, 'entry'),
          plannedId: id,
          plannedDate: date,
        })
      }
    }
  }

  // first half of a transfer, by `txUidTrans`. leftovers are transfers out of the wallet
  const transferHalves = new Map<string, Row>()
  let recordCount = 0
  for (const record of records) {
    const accountId = accountIds.get(String(record.assetUid))
    const datetime = moment(record.ZDATE)
    if (deleted(record, 'IS_DEL') || !accountId || !datetime) {
      continue
    }
    const uid = String(record.uid)
    const type = Number(record.DO_TYPE)
    const occurrence = occurrences.get(uid)
    // AMOUNT_ACCOUNT is in the account's currency, ZMONEY in the main currency, whatever currency the user typed the amount in
    const amount =
      typeof record.AMOUNT_ACCOUNT === 'number'
        ? toMoney(record.AMOUNT_ACCOUNT)
        : convertMoney(
            toMoney(Number(record.ZMONEY) || 0),
            '1',
            rateOf(assetCurrencies.get(String(record.assetUid))),
          )
    const transferKey =
      type === TRANSFER_OUT || type === TRANSFER_IN
        ? text(record.txUidTrans)
        : null
    const pairedWith = transferKey ? transferHalves.get(transferKey) : undefined
    const row: Row = {
      id: occurrence?.id ?? sourceIds.id(`record:${uid}`),
      accountId,
      categoryId: categoryFor(type, record.ctgUid),
      debtId: null,
      transferId: (pairedWith?.id as string | undefined) ?? null,
      plannedId: occurrence?.plannedId ?? null,
      value: signed(amount, type),
      payee: text(record.ZCONTENT),
      description: text(record.ZDATA),
      datetime,
      created,
    }
    push('records', row)
    recordCount += 1
    for (const tag of recordTags.get(uid) ?? []) {
      push('record_labels', {
        id: sourceIds.id(`record_label:${uid}:${tag}`),
        recordId: row.id,
        labelId: labelIds.get(tag)!,
      })
    }
    if (transferKey) {
      if (pairedWith) {
        pairedWith.transferId = row.id
        transferHalves.delete(transferKey)
      } else {
        transferHalves.set(transferKey, row)
      }
    }
  }

  const contents = new Map<ClientSyncTable, Row[]>()
  for (const [name, list] of Object.entries(rows)) {
    contents.set(syncTables[name as SyncTableName], list)
  }
  return { contents, recordCount, mainCurrency }
}

export const moneyManagerFormat: ImportFormat = {
  name: 'moneymanager',
  label: 'Money Manager',

  detect(source: ImportSource): ImportDetection | null {
    const file = source.sqlite
    // tables only Money Manager has
    if (!file?.has('INOUTCOME') || !file.has('ZCATEGORY')) {
      return null
    }
    // build once with a fake wallet, so the count matches what the import writes
    const counted = buildMoneyManager(
      file,
      { id: crypto.randomUUID(), idKey: newIdKey() },
      DEFAULT_CURRENCY,
    )
    const main = counted.mainCurrency
    return {
      formatName: 'moneymanager',
      formatVersion: null,
      recordCount: counted.recordCount,
      wallet: {
        name: null,
        currency: main ? currencyCode(main) : null,
        // Money Manager gives the main currency a rate of 1
        rate: '1',
        decimals:
          typeof main?.DECIMAL_POINT === 'number' ? main.DECIMAL_POINT : null,
      },
      currencies: accountCurrencies(counted.contents),
      // we map Money Manager's categories to the defaults, so we write them ourselves
      seedDefaults: false,
      build: (wallet, currency, categoryNames, ids) =>
        buildMoneyManager(file, wallet, currency, categoryNames, ids).contents,
    }
  },
}
