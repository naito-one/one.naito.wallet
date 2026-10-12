import * as z from 'zod'
import type * as schema from '~/db/schema'
import {
  contentRows,
  syncTables,
  WALLET_TABLES,
  type ClientSyncTable,
  type Row,
  type SyncTableName,
} from '~/sync/registry'
import { remapWallet } from '../wallet'
import { parseRow, serializeRow } from './rows'
import {
  ImportError,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'

/**
 * The app's own identifier, which an export file names itself by and an import recognises it by
 */
export const FORMAT_NAME = 'one.naito.wallet'

/**
 * The version of the format this release writes
 *
 * Raised whenever a file this release writes can no longer be read by the parser of the version before it, and a parser is kept for every version ever written, so a backup taken years ago still imports
 */
export const FORMAT_VERSION = 1

/**
 * The wallet an export file was taken from, which the import prefills the form with
 */
const walletSchema = z.object({
  id: z.string(),
  name: z.string(),
  currency: z.string(),
  created: z.string(),
})

const dataSchema = z.object({
  wallet: walletSchema,
  contents: z.record(z.string(), z.array(z.unknown())),
})

const envelopeSchema = z.object({
  formatName: z.literal(FORMAT_NAME),
  formatVersion: z.int().positive(),
  exportedAt: z.string(),
  data: dataSchema,
})

/**
 * An export file, which is the wallet it was taken from and the rows of every part of it the user chose
 */
export type WalletExport = z.infer<typeof envelopeSchema>

/**
 * What a version's parser answers with, which is the shape the rest of the app works in whatever version the file was written in
 */
interface ParsedExport {
  wallet: Pick<schema.Wallet, 'id' | 'name' | 'currency'>
  contents: Map<ClientSyncTable, Row[]>
}

/**
 * The parts of a wallet a file may name, by the name it names them under
 */
const CONTENT_TABLES: Record<string, ClientSyncTable> = Object.fromEntries(
  WALLET_TABLES.map((name: SyncTableName) => [
    syncTables[name].name,
    syncTables[name],
  ]),
)

function parseV1(envelope: WalletExport): ParsedExport {
  const contents = new Map<ClientSyncTable, Row[]>()
  for (const [name, rows] of Object.entries(envelope.data.contents)) {
    const table = CONTENT_TABLES[name]
    if (!table) {
      throw new ImportError(
        'malformed',
        `The file names a part of a wallet this version does not know: ${name}`,
      )
    }
    contents.set(
      table,
      rows.map((row) => parseRow(table, row, envelope.data.wallet.id)),
    )
  }
  return { wallet: envelope.data.wallet, contents }
}

// one parser per version ever written, each answering with the shape the current app works in. a version this app does not hold is a file it cannot read, whether the file is older than every parser or newer than this release
const PARSERS: Record<number, (envelope: WalletExport) => ParsedExport> = {
  1: parseV1,
}

/**
 * The file an export writes, as the object `JSON.stringify` is handed
 *
 * A part of the wallet the selection holds no row of is left out rather than written as an empty list, so a file of one account carries only the parts it has something to say about. The import reads whatever the file names and treats the rest as empty
 *
 * @param selection The rows to write, which `selectForExport` narrowed to what the user asked for
 */
export function buildWalletExport(
  wallet: schema.Wallet,
  selection: Map<ClientSyncTable, Row[]>,
  exportedAt: Date,
): WalletExport {
  return {
    formatName: FORMAT_NAME,
    formatVersion: FORMAT_VERSION,
    exportedAt: exportedAt.toISOString(),
    data: {
      wallet: {
        id: wallet.id,
        name: wallet.name,
        currency: wallet.currency,
        created: wallet.created.toISOString(),
      },
      contents: Object.fromEntries(
        [...selection]
          .filter(([, rows]) => rows.length > 0)
          .map(([table, rows]) => [
            table.name,
            rows.map((row) => serializeRow(table, row)),
          ]),
      ),
    },
  }
}

export const oneNaitoWalletFormat: ImportFormat = {
  name: FORMAT_NAME,
  label: 'Naito Wallet',

  detect(source: ImportSource): ImportDetection | null {
    const json = source.json
    if (
      typeof json !== 'object' ||
      json === null ||
      (json as { formatName?: unknown }).formatName !== FORMAT_NAME
    ) {
      return null
    }
    const version = (json as { formatVersion?: unknown }).formatVersion
    if (typeof version === 'number' && version > FORMAT_VERSION) {
      throw new ImportError(
        'newerVersion',
        `The file was written by a newer version of the app: ${version}`,
      )
    }
    const envelope = envelopeSchema.safeParse(json)
    if (!envelope.success) {
      throw new ImportError('malformed', z.prettifyError(envelope.error))
    }
    const parser = PARSERS[envelope.data.formatVersion]
    if (!parser) {
      throw new ImportError(
        'malformed',
        `No version of the app ever wrote version ${envelope.data.formatVersion}`,
      )
    }
    const parsed = parser(envelope.data)
    return {
      formatName: FORMAT_NAME,
      formatVersion: envelope.data.formatVersion,
      recordCount: contentRows(parsed.contents, 'records').length,
      wallet: { name: parsed.wallet.name, currency: parsed.wallet.currency },
      // the file carries the wallet's own categories, so seeding the defaults beside them would leave the wallet holding two sets
      seedDefaults: false,
      build: (walletId) =>
        remapWallet(parsed.contents, parsed.wallet.id, walletId),
    }
  },
}
