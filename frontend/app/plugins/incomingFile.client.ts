import type { PluginListenerHandle } from '@capacitor/core'
import { incomingFile } from '~/lib/incomingFile'

/**
 * Native side in `IncomingFilePlugin.java`
 */
interface IncomingFilePlugin {
  /**
   * Resolves with an empty object when no file is waiting
   */
  take(): Promise<{ path?: string; name?: string; type?: string | null }>
  addListener(
    event: 'received',
    listener: () => void,
  ): Promise<PluginListenerHandle>
}

// the Android app receives the files other apps open with it, and the user chooses the wallet to import them into
export default defineNuxtPlugin(async () => {
  if (!import.meta.native) {
    return
  }
  const { Capacitor, registerPlugin } = await import('@capacitor/core')
  if (Capacitor.getPlatform() !== 'android') {
    return
  }
  const { Filesystem } = await import('@capacitor/filesystem')
  const plugin = registerPlugin<IncomingFilePlugin>('IncomingFile')

  async function take() {
    const { path, name, type } = await plugin.take()
    if (!path || !name) {
      return
    }
    // the plugin copied the file into the cache, which the WebView reads like any other URL
    const blob = await (await fetch(Capacitor.convertFileSrc(path))).blob()
    await Filesystem.deleteFile({ path })
    incomingFile.value = { file: new File([blob], name, { type: type ?? '' }) }
  }

  // the event waits for this listener, so a file that started the app arrives too
  await plugin.addListener('received', () => {
    take().catch((err) =>
      console.error('Failed to take the received file', err),
    )
  })
})
