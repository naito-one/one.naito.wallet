import {
  contentRows,
  syncTables,
  type ClientSyncTable,
  type Row,
} from '~/sync/registry'
import type { LocalDb, LocalTx } from '~/sync/store'
import { findKeyedCategory } from '../categories'
import { PRF } from '../crypto/primitives'
import type { Money } from '../money'
import { derivedId } from '../uuid'
import {
  reviewDrafts,
  suggestDecisions,
  walletEntities,
  type Decisions,
  type DraftRecord,
  type DraftRow,
  type ImportWallet,
  type Review,
  type SourceEntity,
  type Sources,
  type Target,
} from './review'
import type { Categoriser } from './categorise'
import { futureToPlanned } from './future'
import type { IdSource, ImportDetection } from './types'

/**
 * Ids derived from the wallet's `idKey` and the ids in the file, so merging the same file twice adds its rows once
 */
export function mergeIds(idKey: Uint8Array): IdSource {
  return {
    id: (key) => derivedId(idKey, `merge:${key}`),
    idKey: (key) => PRF(idKey, new TextEncoder().encode(`merge-key:${key}`)),
  }
}

/**
 * A wallet export, its rows already given the ids they get in the wallet
 */
export interface PreparedMerge {
  wallet: ImportWallet
  contents: Map<ClientSyncTable, Row[]>
  sources: Sources
}

/**
 * Give the rows of a wallet export the ids they get in `wallet`
 */
export function prepareMerge(
  detection: ImportDetection,
  wallet: ImportWallet,
): PreparedMerge {
  const ids = mergeIds(wallet.idKey)
  const contents = detection.build(wallet, wallet.currency, ids)
  futureToPlanned(contents, new Date(), ids)
  const entities = (name: keyof Sources) =>
    contentRows(contents, name).filter(
      (row) => !row.deleted,
    ) as unknown as SourceEntity[]
  return {
    wallet,
    contents,
    sources: {
      accounts: entities('accounts'),
      categories: entities('categories'),
      labels: entities('labels'),
    },
  }
}

/**
 * Suggest a decision for each account, category and label of a wallet export
 *
 * In order: the row an earlier merge of the same file created, the wallet's category with the same key, the wallet's own of the same name, `create`
 */
export async function suggestMergeDecisions(
  tx: LocalDb | LocalTx,
  walletId: string,
  prepared: PreparedMerge,
): Promise<Decisions> {
  const own = await walletEntities(tx, walletId)
  const decided: Decisions = {
    accounts: new Map(),
    categories: new Map(),
    labels: new Map(),
  }
  for (const kind of ['accounts', 'categories', 'labels'] as const) {
    const ids = new Set(own[kind].map((row) => row.id))
    for (const source of prepared.sources[kind]) {
      if (ids.has(source.id)) {
        decided[kind].set(source.id, source.id)
      }
    }
  }
  for (const source of prepared.sources.categories) {
    const keyed =
      source.key && !decided.categories.has(source.id)
        ? await findKeyedCategory(tx, walletId, source.key)
        : null
    if (keyed) {
      decided.categories.set(source.id, keyed)
    }
  }
  return suggestDecisions(tx, walletId, prepared.sources, decided)
}

/**
 * Get the records of a wallet export as rows, the two records of a transfer in one row
 */
function mergeDrafts(contents: Map<ClientSyncTable, Row[]>): DraftRow[] {
  const labels = new Map<string, string[]>()
  for (const link of contentRows(contents, 'record_labels')) {
    if (!link.deleted) {
      const recordId = link.recordId as string
      labels.set(recordId, [
        ...(labels.get(recordId) ?? []),
        link.labelId as string,
      ])
    }
  }
  const records = contentRows(contents, 'records').filter((row) => !row.deleted)
  const byId = new Map(records.map((row) => [row.id as string, row]))
  const draft = (row: Row): DraftRecord => ({
    id: row.id as string,
    account: row.accountId as string,
    category: row.categoryId as string,
    labels: labels.get(row.id as string) ?? [],
    datetime: row.datetime as Date,
    value: row.value as Money,
    payee: (row.payee as string | undefined) ?? null,
    description: (row.description as string | undefined) ?? null,
    currency: null,
    text: '',
    transferId: (row.transferId as string | undefined) ?? null,
    debtId: (row.debtId as string | undefined) ?? null,
    shareOf: (row.shareOf as string | undefined) ?? null,
    plannedId: (row.plannedId as string | undefined) ?? null,
    counterpart: false,
    pending: false,
  })
  const shown = new Set<string>()
  const rows: DraftRow[] = []
  for (const row of records) {
    if (shown.has(row.id as string)) {
      continue
    }
    const partner = byId.get(row.transferId as string)
    const pair = partner ? [row, partner] : [row]
    pair.forEach((one) => shown.add(one.id as string))
    rows.push(pair.map(draft))
  }
  return rows
}

/**
 * Get the debts, planned payments and budgets of a wallet export, pointing at the wallet's accounts, categories and labels
 *
 * A planned payment whose category maps to nothing goes to the category the categoriser picks for its name, and is left out with its labels and entries if there is none. A budget whose category or every label maps to nothing is left out, rather than count more records than it did
 */
function mergeExtras(
  contents: Map<ClientSyncTable, Row[]>,
  target: Target,
  categorise: Categoriser,
): Map<ClientSyncTable, Row[]> {
  const live = (
    name:
      | 'debts'
      | 'planned'
      | 'planned_entries'
      | 'planned_labels'
      | 'planned_shares'
      | 'budgets'
      | 'budget_labels'
      | 'budget_amounts',
  ) => contentRows(contents, name).filter((row) => !row.deleted)
  const planned = live('planned').flatMap((row): Row[] => {
    const categoryId =
      target('categories', row.categoryId as string) ??
      categorise({
        payee: null,
        description: row.name as string,
        value: row.value as Money,
      })
    if (!categoryId) {
      return []
    }
    const toAccountId = row.toAccountId as string | null | undefined
    return [
      {
        ...row,
        accountId: target('accounts', row.accountId as string),
        toAccountId: toAccountId ? target('accounts', toAccountId) : null,
        categoryId,
      },
    ]
  })
  const kept = new Set(planned.map((row) => row.id as string))

  const budgetLabels = live('budget_labels').flatMap((row): Row[] => {
    const labelId = target('labels', row.labelId as string)
    return labelId ? [{ ...row, labelId }] : []
  })
  const labelled = new Set(budgetLabels.map((row) => row.budgetId as string))
  const labelsLost = new Set(
    live('budget_labels')
      .map((row) => row.budgetId as string)
      .filter((id) => !labelled.has(id)),
  )
  const budgets = live('budgets').flatMap((row): Row[] => {
    const source = row.categoryId as string | null
    const categoryId = source && target('categories', source)
    if ((source && !categoryId) || labelsLost.has(row.id as string)) {
      return []
    }
    return [{ ...row, categoryId: categoryId ?? null }]
  })
  const keptBudgets = new Set(budgets.map((row) => row.id as string))

  return new Map([
    [syncTables.debts, live('debts')],
    [syncTables.planned, planned],
    [
      syncTables.planned_entries,
      live('planned_entries').filter((row) =>
        kept.has(row.plannedId as string),
      ),
    ],
    [
      syncTables.planned_shares,
      live('planned_shares').filter((row) => kept.has(row.plannedId as string)),
    ],
    [
      syncTables.planned_labels,
      live('planned_labels').flatMap((row) => {
        const labelId = target('labels', row.labelId as string)
        return kept.has(row.plannedId as string) && labelId
          ? [{ ...row, labelId }]
          : []
      }),
    ],
    [syncTables.budgets, budgets],
    [
      syncTables.budget_labels,
      budgetLabels.filter((row) => keptBudgets.has(row.budgetId as string)),
    ],
    [
      syncTables.budget_amounts,
      live('budget_amounts').filter((row) =>
        keptBudgets.has(row.budgetId as string),
      ),
    ],
  ])
}

/**
 * Review the records of a wallet export before merging them into the wallet
 *
 * Every account, category and label of the export is created, whatever records the user picks, along with its debts and planned payments
 *
 * A debt share whose record the user leaves out is merged as a plain record on its debt
 */
export async function reviewMerge(
  tx: LocalDb | LocalTx,
  prepared: PreparedMerge,
  decisions: Decisions,
  rates?: Map<string, string>,
): Promise<Review> {
  return reviewDrafts(tx, {
    wallet: prepared.wallet,
    sources: prepared.sources,
    decisions,
    rates,
    drafts: mergeDrafts(prepared.contents),
    autoCategorise: true,
    keepCreated: true,
    extras: (target, categorise) =>
      mergeExtras(prepared.contents, target, categorise),
  })
}
