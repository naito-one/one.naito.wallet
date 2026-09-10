/**
 * Ping interval in milliseconds
 */
const INTERVAL = 45000

export default async function usePing(ws: WebSocket) {
  let interval: ReturnType<typeof setInterval>

  function end() {
    if (interval) {
      clearInterval(interval)
    }
  }

  if (ws.readyState === WebSocket.CONNECTING) {
    // await that the socket is opened
    await new Promise((resolve) => {
      ws.addEventListener('open', resolve, { once: true })
    })
  }

  ws.addEventListener('close', end, { once: true })

  // TODO: only ping INTERVAL after last transmission to reduce traffic
  interval = setInterval(() => {
    console.debug('ping')
    if (ws.readyState === WebSocket.OPEN) {
      ws.send('ping')
    } else {
      end()
    }
  }, INTERVAL)
}
