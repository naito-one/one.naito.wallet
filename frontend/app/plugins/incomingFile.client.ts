import type { PluginListenerHandle } from '@capacitor/core'
import { incomingFile } from '~/lib/incomingFile'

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

// the apps receive the files other apps open with them, and the user chooses the wallet to import them into
export default defineNuxtPlugin(async () => {
  if (!import.meta.native) {
    return
  }
  const { Capacitor, registerPlugin } = await import('@capacitor/core')
  // a native build can also run in a browser while developing
  if (!Capacitor.isNativePlatform()) {
    return
  }
  const { Filesystem } = await import('@capacitor/filesystem')

  /**
   * Hand the file at `path` to the pages, and delete it from the app's storage
   */
  async function receive(path: string, name: string, type: string) {
    // the WebView reads the app's own files like any other URL
    const blob = await (await fetch(Capacitor.convertFileSrc(path))).blob()
    await Filesystem.deleteFile({ path })
    incomingFile.value = { file: new File([blob], name, { type }) }
  }

  if (Capacitor.getPlatform() === 'ios') {
    // iOS copies the file into Documents/Inbox and opens the app with its file:// URL. the event waits for this listener, so a file that started the app arrives too
    const { App } = await import('@capacitor/app')
    await App.addListener('appUrlOpen', ({ url }) => {
      if (!url.startsWith('file:')) {
        return
      }
      receive(url, decodeURIComponent(url.split('/').pop()!), '').catch((err) =>
        console.error('Failed to take the received file', err),
      )
    })
    return
  }

  const plugin = registerPlugin<IncomingFilePlugin>('IncomingFile')

  async function take() {
    const { path, name, type } = await plugin.take()
    if (!path || !name) {
      return
    }
    // the plugin copied the file into the cache
    await receive(path, name, type ?? '')
  }

  // the event waits for this listener, so a file that started the app arrives too
  await plugin.addListener('received', () => {
    take().catch((err) =>
      console.error('Failed to take the received file', err),
    )
  })
})
