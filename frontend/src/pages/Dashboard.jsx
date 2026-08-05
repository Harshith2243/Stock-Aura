import { useState, useEffect, useCallback } from 'react'
import { fetchQuote, fetchSignal } from '../utils/api.js'
import { Card, SignalBadge, Spinner, SectionTitle } from '../components/UI.jsx'
import TickerSearch from '../components/TickerSearch.jsx'
import './Dashboard.css'

const DEFAULT_WATCHLIST = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'GOOGL', 'AMZN']

export default function Dashboard({ onSelectTicker }) {
  const [watchlist, setWatchlist] = useState(DEFAULT_WATCHLIST)
  const [quotes, setQuotes] = useState({})
  const [signals, setSignals] = useState({})
  const [loading, setLoading] = useState(true)

  const loadAll = useCallback(async () => {
    setLoading(true)
    const results = await Promise.allSettled(watchlist.map(t => fetchQuote(t)))
    const sigResults = await Promise.allSettled(watchlist.map(t => fetchSignal(t)))
    const q = {}; const s = {}
    watchlist.forEach((t, i) => {
      if (results[i].status === 'fulfilled') q[t] = results[i].value
      if (sigResults[i].status === 'fulfilled') s[t] = sigResults[i].value
    })
    setQuotes(q); setSignals(s); setLoading(false)
  }, [watchlist])

  useEffect(() => { loadAll() }, [loadAll])

  function addToWatchlist(ticker) {
    if (!watchlist.includes(ticker)) setWatchlist(prev => [...prev, ticker])
  }
  function removeFromWatchlist(ticker) {
    setWatchlist(prev => prev.filter(t => t !== ticker))
  }

  const marketSummary = Object.values(quotes).filter(q => !q.error)

  // Only real gainers/losers — previously this sliced top/bottom 3 regardless
  // of sign, so on an all-red day the "least negative" tickers showed up
  // in Top Gainers with a stray "+" glued onto a negative number.
  const gainers = [...marketSummary]
    .filter(q => (q.change_pct ?? 0) > 0)
    .sort((a, b) => b.change_pct - a.change_pct)
    .slice(0, 3)

  const losers = [...marketSummary]
    .filter(q => (q.change_pct ?? 0) < 0)
    .sort((a, b) => a.change_pct - b.change_pct)
    .slice(0, 3)

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">Live market overview</p>
        </div>
        <div className="dash-search">
          <TickerSearch onSelect={addToWatchlist} placeholder="Add ticker to watchlist…" />
        </div>
      </div>

      {/* Market movers */}
      <div className="movers-row">
        <Card title="Top Gainers" className="mover-card">
          {gainers.length === 0 ? (
            <div className="mover-empty">No gainers today</div>
          ) : gainers.map(q => (
            <div key={q.ticker} className="mover-item" onClick={() => onSelectTicker(q.ticker)}>
              <span className="mover-ticker">{q.ticker}</span>
              <span style={{ color: 'var(--green)', fontFamily: 'var(--mono)', fontSize: 13 }}>
                +{q.change_pct?.toFixed(2)}%
              </span>
            </div>
          ))}
        </Card>
        <Card title="Top Losers" className="mover-card">
          {losers.length === 0 ? (
            <div className="mover-empty">No losers today</div>
          ) : losers.map(q => (
            <div key={q.ticker} className="mover-item" onClick={() => onSelectTicker(q.ticker)}>
              <span className="mover-ticker">{q.ticker}</span>
              <span style={{ color: 'var(--red)', fontFamily: 'var(--mono)', fontSize: 13 }}>
                {q.change_pct?.toFixed(2)}%
              </span>
            </div>
          ))}
        </Card>
        <Card title="Signals Today" className="mover-card">
          {Object.entries(signals).slice(0, 3).map(([t, s]) => (
            <div key={t} className="mover-item" onClick={() => onSelectTicker(t)}>
              <span className="mover-ticker">{t}</span>
              <SignalBadge signal={s.signal} size="sm" />
            </div>
          ))}
        </Card>
      </div>

      {/* Watchlist table */}
      <Card>
        <div className="card-header">
          <span className="card-title">Watchlist</span>
          <button className="refresh-btn" onClick={loadAll}>↺ Refresh</button>
        </div>
        {loading ? <Spinner /> : (
          <div className="watchlist-table">
            <div className="wl-thead">
              <span>Ticker</span><span>Price</span><span>Change</span>
              <span>Change %</span><span>Signal</span><span>Volume</span><span></span>
            </div>
            {watchlist.map(ticker => {
              const q = quotes[ticker] || {}
              const s = signals[ticker] || {}
              const pos = (q.change_pct || 0) >= 0
              return (
                <div key={ticker} className="wl-row" onClick={() => onSelectTicker(ticker)}>
                  <span className="wl-ticker">{ticker}</span>
                  <span className="wl-price">${q.price?.toFixed(2) ?? '…'}</span>
                  <span style={{ color: pos ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--mono)' }}>
                    {pos ? '+' : ''}{q.change?.toFixed(2) ?? '…'}
                  </span>
                  <span style={{ color: pos ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--mono)' }}>
                    {pos ? '+' : ''}{q.change_pct?.toFixed(2) ?? '…'}%
                  </span>
                  <SignalBadge signal={s.signal} size="sm" />
                  <span className="wl-vol">{q.volume ? (q.volume / 1e6).toFixed(1) + 'M' : '—'}</span>
                  <button className="wl-remove" onClick={e => { e.stopPropagation(); removeFromWatchlist(ticker) }}>×</button>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}