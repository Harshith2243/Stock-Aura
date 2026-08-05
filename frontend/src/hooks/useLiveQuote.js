import { useEffect, useRef, useState } from 'react'

const WS_BASE = 'ws://localhost:8000'

/**
 * Subscribes to a live price feed for a single ticker over WebSocket.
 * Falls back gracefully (stays on last known price) if the connection drops,
 * and auto-reconnects after a short delay.
 */
export function useLiveQuote(ticker) {
  const [quote, setQuote] = useState(null)
  const [connected, setConnected] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const wsRef = useRef(null)
  const reconnectTimer = useRef(null)

  useEffect(() => {
    if (!ticker) return
    let cancelled = false

    function connect() {
      const ws = new WebSocket(`${WS_BASE}/ws/quotes/${ticker}`)
      wsRef.current = ws

      ws.onopen = () => {
        if (cancelled) return
        setConnected(true)
      }

      ws.onmessage = (event) => {
        if (cancelled) return
        try {
          const data = JSON.parse(event.data)
          if (data.error) return // keep showing last good price on transient errors
          setQuote(data)
          setLastUpdated(Date.now())
        } catch {
          // ignore malformed frame
        }
      }

      ws.onclose = () => {
        if (cancelled) return
        setConnected(false)
        // Auto-reconnect after 3s — covers dev-server restarts, brief network drops, etc.
        reconnectTimer.current = setTimeout(connect, 3000)
      }

      ws.onerror = () => {
        ws.close()
      }
    }

    connect()

    return () => {
      cancelled = true
      clearTimeout(reconnectTimer.current)
      wsRef.current?.close()
    }
  }, [ticker])

  return { quote, connected, lastUpdated }
}