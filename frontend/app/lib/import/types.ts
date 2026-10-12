import type { ClientSyncTable, Row } from '~/sync/registry'

/**
 * A file the user chose, as both the text it holds and whatever JSON it parsed to
 *
 * Parsed once rather than by each format in turn, since a dump of a year of records is megabytes of text and every format but one would throw the parse away
 */
export interface ImportSource {
  text: string
  /**
   * What the text parsed to, or undefined when it is not JSON at all, which a format reading another shape still recognises off the text
   */
  json: unknown
}

/**
 * Why a file cannot be imported, which is what the modal names to the user
 *
 * `unsupported` is the one that offers to open a ticket for a new format: no format recognised the file at all. The others are a file of a format we do know that we still cannot read
 */
export type ImportFailure =
  'unsupported' | 'newerVersion' | 'malformed' | 'tooLarge'

/**
 * A file we refuse, carrying the reason the modal shows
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
 * What a format read off a file, before a wallet exists to put it in
 *
 * Everything here is known from the file alone, so the modal can show the format and the number of records while the user is still typing the wallet's name
 */
export interface ImportDetection {
  /**
   * The identifier of the format that recognised the file, which names it to the user through `importFormatLabel`
   */
  formatName: string
  /**
   * The version of the format the file was written in, or null for a format that carries none
   */
  formatVersion: number | null
  /**
   * How many records the file would add to the wallet
   */
  recordCount: number
  /**
   * What the file names the wallet, which prefills the form. Either field is null when the file does not say
   */
  wallet: {
    name: string | null
    currency: string | null
  }
  /**
   * Whether the new wallet still needs the default categories
   *
   * True for a format naming its categories by name, whose records are filed under the defaults. False for a format carrying categories of its own, which would otherwise end up beside a set of defaults nothing uses
   */
  seedDefaults: boolean
  /**
   * The rows to store, under the wallet being created
   *
   * Left until the wallet's identifier and currency are known, since every row points at the wallet and an account the file gives no currency falls back to the wallet's
   */
  build(walletId: string, currency: string): Map<ClientSyncTable, Row[]>
}

/**
 * One format the app can read
 */
export interface ImportFormat {
  name: string
  /**
   * How the format is named on screen, which is the other app's own spelling of its name
   */
  label: string
  /**
   * What the format read off the file, or null when this is not a file of this format
   *
   * Throws an `ImportError` for a file that is of this format and still cannot be read, since falling through to the next format would end up telling the user the format is unsupported rather than naming what is wrong with the file
   */
  detect(source: ImportSource): ImportDetection | null
}
