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
}

export const incomingFile = shallowRef<IncomingFile | null>(null)
