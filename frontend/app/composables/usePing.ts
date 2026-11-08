import { Duration } from 'luxon'

/**
 * Ping interval in milliseconds
 */
const INTERVAL = Duration.fromObject({ seconds: 45 }).toMillis()

export default async function usePing(ws: WebSocket) {
  let interval: ReturnType<typeof setInterval>

  function end() {
    if (interval) {
      clearInterval(interval)
    }
  }

  if (ws.readyState === WebSocket.CONNECTING) {
    // wait for the socket to open
    await new Promise((resolve) => {
      ws.addEventListener('open', resolve, { once: true })
    })
  }

  ws.addEventListener('close', end, { once: true })

  // TODO: only ping INTERVAL after last transmission to reduce traffic
  interval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send('ping')
    } else {
      end()
    }
  }, INTERVAL)
}
