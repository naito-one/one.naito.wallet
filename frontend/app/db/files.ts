// downloads the files of PGlite through the page, when the browser doesn't let the worker download them
/**
 * Message type of a worker asking its page for a file. The page answers on the port sent with it
 */
export const FILE_REQUEST = 'nt1:file'

/**
 * Make `fetch` in this worker go through the page while the worker can't download files itself
 *
 * @param webcat True if WEBCAT's extension checks the files of the page
 */
export function fetchThroughPage(webcat: boolean) {
  const fetchDirectly = self.fetch.bind(self)
  self.fetch = async (input, init) => {
    // the extension never lets a worker finish downloading a file of the manifest (docs/living/webcat.md)
    // Firefox refuses every `fetch` of a worker while offline, before it reaches the service worker or the HTTP cache
    if (!webcat && navigator.onLine) {
      return fetchDirectly(input, init)
    }
    const { url } = new Request(input, init)
    const { port1, port2 } = new MessageChannel()
    const answer = new Promise<Blob | undefined>((resolve) => {
      port1.onmessage = (event) => resolve(event.data)
    })
    postMessage({ type: FILE_REQUEST, url }, { transfer: [port2] })
    const file = await answer
    port1.close()
    if (!file) {
      throw new TypeError(`The page failed to download ${url}`)
    }
    // the blob carries the content type, which compiling WebAssembly from a response needs
    return new Response(file)
  }
}

/**
 * Download the file a worker asked for in a `FILE_REQUEST` message, and answer with it. Answers undefined if the download fails
 */
export async function answerFileRequest(event: MessageEvent) {
  const file = await fetch(event.data.url)
    .then((response) => (response.ok ? response.blob() : undefined))
    .catch(() => undefined)
  event.ports[0]!.postMessage(file)
}
