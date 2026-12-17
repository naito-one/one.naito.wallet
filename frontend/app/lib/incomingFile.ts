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

/**
 * Hand the file the phone put at `path` in the app's storage to the pages, and delete it from the storage
 */
export async function receiveFile(path: string, name: string, type: string) {
  const { Capacitor } = await import('@capacitor/core')
  const { Filesystem } = await import('@capacitor/filesystem')
  // the WebView reads the app's own files like any other URL
  const blob = await (await fetch(Capacitor.convertFileSrc(path))).blob()
  await Filesystem.deleteFile({ path })
  incomingFile.value = { file: new File([blob], name, { type }) }
}
