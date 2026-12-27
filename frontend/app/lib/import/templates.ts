import { and, desc, eq, not } from 'drizzle-orm'
import * as schema from '~/db/schema'
import type { LocalDb, LocalTx } from '~/sync/store'
import {
  suggestDecisions,
  walletEntities,
  type Decisions,
  type Sources,
} from './review'
import { readRows, type ReadSettings, type Sheet } from './sheet'
import { words } from './sheet/keywords'
import { fold, parseAmount, parseDate, type Cell } from './sheet/values'

/**
 * What an import template remembers: how to read the file, and what the user decided for its accounts, categories and labels
 *
 * Decisions are kept by the name of the wallet's account, category or label, so they apply in every wallet of the user. Null means ignored. A value the user chose to create isn't kept, since next time it matches by name
 */
export interface TemplateMapping extends ReadSettings {
  /**
   * Name of the sheet the rows were read from
   */
  sheet: string
  autoCategorise: boolean
  /**
   * False when the user kept the payees as the file writes them. Undefined reads as true
   */
  walletPayees?: boolean
  /**
   * False when the user left out every recurring payment we found. Undefined reads as true
   */
  findRecurring?: boolean
  accounts: Record<string, string | null>
  categories: Record<string, string | null>
  labels: Record<string, string | null>
}

// share of a file's rows a template must read to fit it. A file with a single unreadable row also fits, such as one with a total at the bottom
const FITS = 0.9

// a headerless file is recognised by the kind of data its first rows hold
const SIGNATURE_ROWS = 20

function cellKind(cell: Cell): string {
  if (cell === null || cell === '') {
    return 'empty'
  }
  if (parseDate(cell, 'dmy') || parseDate(cell, 'mdy')) {
    return 'date'
  }
  if (parseAmount(cell, '.') !== null || parseAmount(cell, ',') !== null) {
    return 'number'
  }
  return 'text'
}

/**
 * Get what a file is recognised by: its header, whatever the case and spacing, or the kind of data in each column if it has none
 *
 * @param header Index of the header row, -1 if there is none
 */
export function sheetSignature(sheet: Sheet, header: number): string {
  if (header !== -1) {
    const names = sheet.rows[header]!.map((cell) =>
      words(String(cell ?? '')).join(' '),
    )
    while (names.at(-1) === '') {
      names.pop()
    }
    return `header:${names.join('|')}`
  }
  const rows = sheet.rows
    .filter((row) => row.some((cell) => cell !== null && cell !== ''))
    .slice(0, SIGNATURE_ROWS)
  const width = rows.reduce((widest, row) => Math.max(widest, row.length), 0)
  const kinds = Array.from({ length: width }, (_, c) => {
    const counts = new Map<string, number>()
    for (const row of rows) {
      const kind = cellKind(row[c] ?? null)
      counts.set(kind, (counts.get(kind) ?? 0) + 1)
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0]![0]
  })
  return `columns:${width}:${kinds.join('|')}`
}

/**
 * Get the user's template for files with `signature`, the most recently used one if there are several
 */
export async function findTemplate(
  tx: LocalDb | LocalTx,
  signature: string,
): Promise<schema.ImportTemplate | undefined> {
  const [template] = await tx
    .select()
    .from(schema.importTemplates)
    .where(
      and(
        eq(schema.importTemplates.signature, signature),
        not(schema.importTemplates.deleted),
      ),
    )
    .orderBy(desc(schema.importTemplates.usedAt))
    .limit(1)
  return template
}

/**
 * Save a template as used now
 *
 * @param template.id The template to update. Without it we add one
 * @returns The id of the template
 */
export async function saveTemplate(
  tx: LocalDb | LocalTx,
  template: Pick<schema.ImportTemplate, 'ownerId' | 'signature' | 'mapping'> & {
    id?: string
  },
): Promise<string> {
  // a template deleted on another device while this import ran comes back
  const values = { ...template, usedAt: new Date(), deleted: false }
  if (template.id) {
    await tx
      .update(schema.importTemplates)
      .set(values)
      .where(eq(schema.importTemplates.id, template.id))
    return template.id
  }
  const [inserted] = await tx
    .insert(schema.importTemplates)
    .values(values)
    .returning({ id: schema.importTemplates.id })
  return inserted!.id
}

/**
 * Add the user's decisions to `mapping`, by the name of the account, category or label each one picked
 *
 * A decision replaces the one `mapping` holds for the same value of the file. Decisions for values this file doesn't have are kept, so files with different accounts build up one template
 */
export async function rememberDecisions(
  tx: LocalDb | LocalTx,
  walletId: string,
  mapping: TemplateMapping,
  decisions: Decisions,
): Promise<TemplateMapping> {
  const own = await walletEntities(tx, walletId)
  const remember = (kind: keyof Sources) => {
    const names = new Map(own[kind].map((row) => [row.id, row.name]))
    const remembered = { ...mapping[kind] }
    for (const [source, decision] of decisions[kind]) {
      delete remembered[source]
      if (decision === 'ignore') {
        remembered[source] = null
      } else if (names.has(decision)) {
        remembered[source] = names.get(decision)!
      }
    }
    return remembered
  }
  return {
    ...mapping,
    accounts: remember('accounts'),
    categories: remember('categories'),
    labels: remember('labels'),
  }
}

/**
 * Get the decisions a template remembers for the accounts, categories and labels of a file, suggesting the others
 *
 * @returns The decisions, and whether the user can import without looking at them: none creates something, and the wallet still has every remembered account, category and label by its name
 */
export async function rememberedDecisions(
  tx: LocalDb | LocalTx,
  walletId: string,
  sources: Sources,
  mapping: TemplateMapping,
): Promise<{ decisions: Decisions; settled: boolean }> {
  const own = await walletEntities(tx, walletId)
  const decided: Decisions = {
    accounts: new Map(),
    categories: new Map(),
    labels: new Map(),
  }
  let missing = false
  for (const kind of ['accounts', 'categories', 'labels'] as const) {
    for (const source of sources[kind]) {
      if (!(source.id in mapping[kind])) {
        continue
      }
      const name = mapping[kind][source.id]
      const match =
        name === null
          ? 'ignore'
          : own[kind].find(
              (row) => fold(row.name.trim()) === fold(name!.trim()),
            )?.id
      if (match) {
        decided[kind].set(source.id, match)
      } else {
        missing = true
      }
    }
  }
  const decisions = await suggestDecisions(tx, walletId, sources, decided)
  const creates = Object.values(decisions).some((map: Map<string, string>) =>
    [...map.values()].includes('create'),
  )
  return { decisions, settled: !creates && !missing }
}

/**
 * Returns true if `mapping` reads `sheet`: the sheet has every column it maps, and nearly every row reads with a date and an amount
 */
export function templateFits(sheet: Sheet, mapping: TemplateMapping): boolean {
  const width = sheet.rows.reduce(
    (widest, row) => Math.max(widest, row.length),
    0,
  )
  const lastMapped = mapping.roles.findLastIndex((role) => role !== 'ignore')
  if (lastMapped >= width) {
    return false
  }
  const rows = readRows(sheet, mapping)
  const readable = rows.filter(
    (row) => row.datetime && row.value !== null,
  ).length
  return readable >= rows.length * FITS || readable >= rows.length - 1
}
