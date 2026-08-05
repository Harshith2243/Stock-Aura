import { useEffect, useRef, useState } from 'react'
import { useLiveQuote } from '../hooks/useLiveQuote.js'
import './LivePrice.css'

/**
 * Drop-in live price display. Falls back to the initial REST-fetched quote
 * until the WebSocket delivers its first tick, then takes over.
 */
export default function LivePrice({ ticker, initialPrice, initialChangePct }) {
  const { quote, connected, lastUpdated } = useLiveQuote(ticker)
  const [flash, setFlash] = useState(null) // 'up' | 'down' | null
  const prevPrice = useRef(initialPrice)

  const price = quote?.price ?? initialPrice
  const changePct = quote?.change_pct ?? initialChangePct
  const pos = (changePct || 0) >= 0

  useEffect(() => {
    if (quote?.price == null) return
    if (prevPrice.current != null && quote.price !== prevPrice.current) {
      setFlash(quote.price > prevPrice.current ? 'up' : 'down')
      const t = setTimeout(() => setFlash(null), 600)
      prevPrice.current = quote.price
      return () => clearTimeout(t)
    }
    prevPrice.current = quote.price
  }, [quote?.price])

  const secondsAgo = lastUpdated ? Math.max(0, Math.floor((Date.now() - lastUpdated) / 1000)) : null

  return (
    <div className="live-price-row">
      <span className={`live-price ${flash ? `flash-${flash}` : ''}`}>
        ${price?.toFixed(2) ?? '—'}
      </span>
      <span className="live-change" style={{ color: pos ? 'var(--green)' : 'var(--red)' }}>
        {pos ? '+' : ''}{changePct?.toFixed(2) ?? '—'}%
      </span>
      <span className={`live-dot ${connected ? 'live' : 'stale'}`} title={connected ? 'Live' : 'Reconnecting…'} />
      {secondsAgo !== null && (
        <span className="live-updated">{secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`}</span>
      )}
    </div>
  )
}