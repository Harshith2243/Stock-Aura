import { useState, useEffect } from 'react'
import { fetchSignal } from '../utils/api.js'
import { Card, SignalBadge, Spinner, SectionTitle } from '../components/UI.jsx'
import TickerSearch from '../components/TickerSearch.jsx'
import './Signals.css'

const DEFAULT_TICKERS = ['AAPL', 'TSLA', 'NVDA', 'MSFT', 'AMZN']

export default function Signals({ onSelectTicker }) {
  const [tickers, setTickers] = useState(DEFAULT_TICKERS)
  const [signals, setSignals] = useState({})
  const [loading, setLoading] = useState({})
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    tickers.forEach(t => { if (!signals[t]) loadSignal(t) })
  }, [])

  async function loadSignal(ticker) {
    setLoading(p => ({ ...p, [ticker]: true }))
    const s = await fetchSignal(ticker)
    setSignals(p => ({ ...p, [ticker]: s }))
    setLoading(p => ({ ...p, [ticker]: false }))
  }

  function addTicker(t) {
    if (!tickers.includes(t)) {
      setTickers(p => [...p, t])
      loadSignal(t)
    }
    setSelected(t)
  }

  const detail = selected ? signals[selected] : null

  return (
    <div className="signals-page">
      <div className="signals-header">
        <div>
          <h1 className="page-title">AI Signals</h1>
          <p className="page-sub">BUY · SELL · HOLD powered by technical indicators + LSTM</p>
        </div>
        <TickerSearch onSelect={addTicker} placeholder="Analyze ticker…" />
      </div>

      <div className="signals-layout">
        {/* Signal cards grid */}
        <div className="signals-grid">
          {tickers.map(t => {
            const s = signals[t]
            const isLoading = loading[t]
            return (
              <div key={t} className={`signal-card ${selected === t ? 'selected' : ''}`} onClick={() => setSelected(selected === t ? null : t)}>
                <div className="sc-top">
                  <span className="sc-ticker">{t}</span>
                  {isLoading ? <Spinner /> : s ? <SignalBadge signal={s.signal} size="md" /> : null}
                </div>
                {s && !isLoading && (
                  <>
                    <div className="sc-price">${s.current_price?.toFixed(2) ?? '—'}</div>
                    <div className="sc-conf">
                      <div className="conf-bar-bg">
                        <div className="conf-bar-fill" style={{ width: `${s.confidence}%`, background: s.color }} />
                      </div>
                      <span className="conf-num">{s.confidence}%</span>
                    </div>
                    {s.lstm_prediction && (
                      <div className="sc-lstm">LSTM → ${s.lstm_prediction?.toFixed(2)}</div>
                    )}
                  </>
                )}
                <button className="sc-view" onClick={e => { e.stopPropagation(); onSelectTicker(t) }}>View Chart →</button>
              </div>
            )
          })}
        </div>

        {/* Detail panel */}
        {detail && (
          <Card className="signal-detail" title={`${selected} · Signal Breakdown`}>
            <div className="sd-signal-hero">
              <SignalBadge signal={detail.signal} size="lg" />
              <span className="sd-confidence">{detail.confidence}% confidence</span>
            </div>

            {detail.bb_note && (
              <div className="sd-bb-note">⚡ {detail.bb_note}</div>
            )}

            <SectionTitle>Indicator Scores</SectionTitle>
            <div className="score-list">
              {detail.scores && Object.entries(detail.scores).map(([key, val]) => {
                // Scores range from -2 to +2. The bar is centered at 50%
                // (neutral) and extends left or right from there — so it
                // only ever has HALF the track (50%) to work with in each
                // direction, not the full 100%. Previously this scaled
                // Math.abs(score)/2 up to 100%, which at a max score of
                // ±2 needed 50% (margin) + 100% (width) = 150% of the
                // track, overflowing past the card on every max-score bar.
                const fillPercent = (Math.abs(val.score) / 2) * 50 // max 50%, not 100%
                const isPositive = val.score >= 0
                return (
                  <div key={key} className="score-row">
                    <div className="score-key">{key.toUpperCase()}</div>
                    <div className="score-bar-wrap">
                      <div className="score-bar-track">
                        <div
                          className="score-bar-fill"
                          style={{
                            width: `${fillPercent}%`,
                            background: isPositive ? 'var(--green)' : 'var(--red)',
                            marginLeft: isPositive ? '50%' : `${50 - fillPercent}%`
                          }}
                        />
                      </div>
                      <span className="score-num" style={{ color: val.score > 0 ? 'var(--green)' : val.score < 0 ? 'var(--red)' : 'var(--text3)' }}>
                        {val.score > 0 ? '+' : ''}{val.score}
                      </span>
                    </div>
                    <div className="score-reason">{val.reason}</div>
                  </div>
                )
              })}
            </div>

            <div className="score-total">
              Total Score: <span style={{ color: detail.total_score >= 0 ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--mono)' }}>
                {detail.total_score > 0 ? '+' : ''}{detail.total_score} / 8
              </span>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}