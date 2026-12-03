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
import { fromBase64, toBase64 } from '~/utils'
import { MAX_DECIMALS } from '../currencies'
import { remapWallet } from '../wallet'
import { accountCurrencies, parseRow, serializeRow } from './rows'
import {
  ImportError,
  type IdSource,
  type ImportDetection,
  type ImportFormat,
  type ImportSource,
} from './types'

/**
 * Format name of our own export files
 */
export const FORMAT_NAME = 'one.naito.wallet'

/**
 * Version of the format this release writes
 */
// bump it when the previous parser can't read new files. we keep a parser for every version, so old backups still import
export const FORMAT_VERSION = 1

/**
 * Wallet fields of an export file. Proposed as defaults in the creation form
 */
const walletSchema = z.object({
  id: z.string(),
  /**
   * Base64 `idKey` of the wallet. The ids of its default categories derive from it, so the import can recognise them. Older files don't have it
   */
  idKey: z.string().optional(),
  name: z.string(),
  currency: z.string(),
  /**
   * See `wallets.rate`. Older files don't have it
   */
  rate: z.string().optional(),
  /**
   * See `wallets.decimals`. Older files don't have it
   */
  decimals: z.int().min(0).max(MAX_DECIMALS).optional(),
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
 * Export file, with the wallet and its rows
 */
export type WalletExport = z.infer<typeof envelopeSchema>

/**
 * Parser result, the same for every version
 */
interface ParsedExport {
  wallet: Pick<schema.Wallet, 'id' | 'name' | 'currency'> & {
    idKey: Uint8Array | null
    rate?: string
    decimals?: number
  }
  contents: Map<ClientSyncTable, Row[]>
}

/**
 * Tables an export file may contain, by their key in the file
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
  const { idKey, ...wallet } = envelope.data.wallet
  return {
    wallet: { ...wallet, idKey: idKey ? fromBase64(idKey) : null },
    contents,
  }
}

// one parser per version. we can't read a file with any other version
const PARSERS: Record<number, (envelope: WalletExport) => ParsedExport> = {
  1: parseV1,
}

/**
 * Build the export file, before `JSON.stringify`
 *
 * Tables without rows are left out
 *
 * @param selection Rows to write, from `selectForExport`
 */
export function buildWalletExport(
  wallet: Pick<
    schema.Wallet,
    'id' | 'idKey' | 'name' | 'currency' | 'rate' | 'decimals' | 'created'
  >,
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
        idKey: toBase64(wallet.idKey),
        name: wallet.name,
        currency: wallet.currency,
        rate: wallet.rate,
        decimals: wallet.decimals,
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
      wallet: {
        name: parsed.wallet.name,
        currency: parsed.wallet.currency,
        rate: parsed.wallet.rate ?? null,
        decimals: parsed.wallet.decimals ?? null,
      },
      currencies: accountCurrencies(parsed.contents),
      seedDefaults: false,
      build: (wallet, _currency, _categoryNames, ids?: IdSource) =>
        remapWallet(parsed.contents, parsed.wallet, wallet, ids),
    }
  },
}
