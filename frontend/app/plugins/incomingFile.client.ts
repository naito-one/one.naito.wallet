import type { PluginListenerHandle } from '@capacitor/core'
import { receiveFile } from '~/lib/incomingFile'

/**
 * Native side in `IncomingFilePlugin.java`, in the Android app only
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
// the iOS app gets such a file as a URL, in the app links plugin
export default defineNuxtPlugin(async () => {
  if (!import.meta.native) {
    return
  }
  const { Capacitor, registerPlugin } = await import('@capacitor/core')
  if (Capacitor.getPlatform() !== 'android') {
    return
  }
  const plugin = registerPlugin<IncomingFilePlugin>('IncomingFile')

  async function take() {
    const { path, name, type } = await plugin.take()
    if (!path || !name) {
      return
    }
    // the plugin copied the file into the cache
    await receiveFile(path, name, type ?? '')
  }

  // the event waits for this listener, so a file that started the app arrives too
  await plugin.addListener('received', () => {
    take().catch((err) =>
      console.error('Failed to take the received file', err),
    )
  })
})
