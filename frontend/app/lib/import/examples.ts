import type { Categoriser, PayeeNamer } from './categorise'
import {
  readRows,
  type ReadSettings,
  type Sheet,
  type SourceRow,
} from './sheet'

/**
 * Get a row whose payee we find in its description, read with and without finding it. We prefer a row that keeps a description once the payee is out. Null without such a row
 *
 * A row with a payee of its own keeps it, so in a file with a payee column only the rows where that cell is empty count
 */
export function payeeExample(
  sheet: Sheet,
  settings: ReadSettings,
): { on: SourceRow; off: SourceRow } | null {
  const found = readRows(sheet, { ...settings, cleanText: true })
  const raw = readRows(sheet, { ...settings, cleanText: false })
  const changed = found.flatMap((row, i) =>
    row.payee !== null && raw[i]!.payee === null ? [i] : [],
  )
  const i = changed.find((one) => found[one]!.description) ?? changed[0]
  return i === undefined ? null : { on: found[i]!, off: raw[i]! }
}

/**
 * Get the first row whose payee the wallet spells another way, with the payee it gets with the option on and off. Null without such a row
 *
 * We find the row as if payees were taken out of the descriptions, so the example stays in place while the user toggles that. Both payees follow `settings.cleanText`, so they are equal when the row has no payee without it
 */
export function payeeNameExample(
  sheet: Sheet,
  settings: ReadSettings,
  named: PayeeNamer,
): { on: string | null; off: string | null } | null {
  const i = readRows(sheet, { ...settings, cleanText: true }).findIndex(
    (row) => named(row.payee) !== row.payee,
  )
  if (i === -1) {
    return null
  }
  const { payee } = readRows(sheet, settings)[i]!
  return { on: named(payee), off: payee }
}

/**
 * Get the first row the automatic categories file under a category other than Missing, with that category. Null without such a row
 *
 * Rows with a category of their own and transfers keep their category, so they never count
 *
 * We read the rows with the payee taken out of the description, whatever `settings.cleanText` says, so the example stays the same while the user toggles it
 */
export function categoryExample(
  sheet: Sheet,
  settings: ReadSettings,
  categorise: Categoriser,
  missingId: string,
): { row: SourceRow; categoryId: string } | null {
  for (const row of readRows(sheet, { ...settings, cleanText: true })) {
    if (row.category || row.transfer || row.value === null) {
      continue
    }
    const categoryId = categorise({ ...row, value: row.value })
    if (categoryId !== missingId) {
      return { row, categoryId }
    }
  }
  return null
}
