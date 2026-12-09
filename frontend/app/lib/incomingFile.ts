import { shallowRef } from 'vue'

/**
 * A file another app opened with the app, until a page takes it
 */
export interface IncomingFile {
  file: File
  /**
   * Id of the wallet the user chose to import the file into, or `new` for a new wallet. Undefined until they choose
   */
  target?: string
  /**
   * True if we created the target wallet for this file. We delete it again when the user cancels the import, unless it holds something by then
   */
  created?: boolean
}

export const incomingFile = shallowRef<IncomingFile | null>(null)
