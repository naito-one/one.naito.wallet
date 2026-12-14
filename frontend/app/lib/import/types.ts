import type * as schema from '~/db/schema'
import type { ClientSyncTable, Row } from '~/sync/registry'
import { newIdKey } from '../uuid'
import type { SqliteFile } from './sqlite'

/**
 * Gives the rows a format builds their ids, from a key naming the source row, such as its id in the file. The same key always names the same row
 */
export interface IdSource {
  id(key: string): string
  idKey(key: string): Uint8Array
}

/**
 * Random ids, for a new wallet
 */
export const RANDOM_IDS: IdSource = {
  id: () => crypto.randomUUID(),
  idKey: () => newIdKey(),
}

/**
 * File chosen by the user, as text, as parsed JSON and as a SQLite database. Parsed once for every format, because a file can be megabytes
 */
export interface ImportSource {
  /**
   * Empty for a SQLite database
   */
  text: string
  /**
   * Parsed JSON. Undefined if the text isn't JSON
   */
  json: unknown
  /**
   * Null if the file isn't a SQLite database
   */
  sqlite: SqliteFile | null
}

/**
 * Reason a file can't be imported, shown to the user
 *
 * `unsupported` means no format recognised the file. The others mean a known format failed to read it
 */
export type ImportFailure =
  'unsupported' | 'newerVersion' | 'malformed' | 'tooLarge'

/**
 * Thrown when a file can't be imported
 */
export class ImportError extends Error {
  readonly reason: ImportFailure

  constructor(reason: ImportFailure, message?: string) {
    super(message ?? reason)
    this.name = 'ImportError'
    this.reason = reason
  }
}

/**
 * Result of a format reading a file, before the wallet exists
 */
export interface ImportDetection {
  /**
   * The detected format name. Used as id to get the corresponding label with `importFormatLabel`
   */
  formatName: string
  /**
   * Version of the format. Null for formats without versions
   */
  formatVersion: number | null
  /**
   * How many records the file adds
   */
  recordCount: number
  /**
   * Optional fields defining the wallet. Proposed as defaults in the creation form
   */
  wallet: {
    name: string | null
    currency: string | null
    /**
     * See `wallets.rate`. Null for a format without one
     */
    rate: string | null
    /**
     * See `wallets.decimals`. Null for a format without them
     */
    decimals: number | null
  }
  /**
   * Currencies of the file's accounts, sorted. An account without one takes the wallet's and isn't counted
   */
  currencies: string[]
  /**
   * True if the new wallet needs the default categories
   *
   * False for a format that brings its own categories
   */
  seedDefaults: boolean
  /**
   * Build the rows to store for the new wallet
   *
   * @param currency Used for accounts without a currency in the file
   * @param categoryNames Translated names of the keyed default categories, by key. Used by a format that brings the default categories itself
   * @param ids `RANDOM_IDS` for a new wallet. A merge passes ids derived from the source, so merging the same file twice adds its rows once
   */
  build(
    wallet: Pick<schema.Wallet, 'id' | 'idKey'>,
    currency: string,
    categoryNames?: Partial<Record<string, string>>,
    ids?: IdSource,
  ): Map<ClientSyncTable, Row[]>
}

/**
 * One format the app can read
 */
export interface ImportFormat {
  name: string
  /**
   * User-facing name of the format. Defined by the format's vendor
   */
  label: string
  /**
   * True to hide the format from the list of supported formats. We still read its files
   */
  unlisted?: boolean
  /**
   * Read the file. Null if the file isn't of this format
   *
   * @throws ImportError if the file is of this format but can't be read, so the user learns what is wrong instead of seeing `unsupported`
   */
  detect(source: ImportSource): ImportDetection | null
}
