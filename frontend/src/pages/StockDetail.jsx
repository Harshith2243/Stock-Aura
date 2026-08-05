import { useState, useEffect } from 'react'
import { fetchQuote, fetchIndicators, fetchSignal, fetchHistory } from '../utils/api.js'
import { Card, StatBox, SignalBadge, Spinner } from '../components/UI.jsx'
import TickerSearch from '../components/TickerSearch.jsx'
import LivePrice from '../components/LivePrice.jsx'
import {
  ComposedChart, Line, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine, CartesianGrid
} from 'recharts'
import './StockDetail.css'
import CandlestickChart from "../components/CandlestickChart";
const PERIODS = ['1mo','3mo','6mo','1y','2y','5y']

export default function StockDetail({ ticker: initialTicker }) {
  const [ticker, setTicker] = useState(initialTicker)
  const [period, setPeriod] = useState('6mo')
  const [quote, setQuote] = useState(null)
  const [indicators, setIndicators] = useState(null)
  const [signal, setSignal] = useState(null)
  const [history, setHistory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)       // only for total failure (quote itself)
  const [historyError, setHistoryError] = useState(null) // chart-specific, non-blocking
  const [activeChart, setActiveChart] = useState('price') // price | rsi | macd

  useEffect(() => { load() }, [ticker, period])

  async function load() {
    setLoading(true)
    setError(null)
    setHistoryError(null)

    // allSettled instead of all — a single failing endpoint (e.g. history
    // on a long period like 5y hitting a data quirk) should not blank out
    // the other three that succeeded. Each result is handled on its own.
    const [qRes, indRes, sigRes, histRes] = await Promise.allSettled([
      fetchQuote(ticker),
      fetchIndicators(ticker, period),
      fetchSignal(ticker),
      fetchHistory(ticker, period)
    ])

    if (qRes.status === 'fulfilled') {
      setQuote(qRes.value)
    } else {
      console.error('Failed to load quote:', qRes.reason)
      setQuote(null)
    }

    if (indRes.status === 'fulfilled') {
      setIndicators(indRes.value)
    } else {
      console.error('Failed to load indicators:', indRes.reason)
      setIndicators(null)
    }

    if (sigRes.status === 'fulfilled') {
      setSignal(sigRes.value)
    } else {
      console.error('Failed to load signal:', sigRes.reason)
      setSignal(null)
    }

    if (histRes.status === 'fulfilled') {
      setHistory(histRes.value)
      setHistoryError(histRes.value?.error || null)
    } else {
      console.error('Failed to load history:', histRes.reason)
      setHistory(null)
      setHistoryError('Failed to load chart data for this period.')
    }

    // Only treat the whole page as failed if the quote itself is missing —
    // that's the one piece everything else (header, stats) depends on.
    // history/indicators/signal failures degrade gracefully in their own
    // sections instead of taking down the page.
    if (qRes.status === 'rejected') {
      setError('Failed to load data for this ticker. Please try again.')
    }

    setLoading(false)
  }

  // Build indicator chart data (RSI / MACD) — unrelated to candlesticks
  const chartData = indicators?.dates?.map((d, i) => ({
    date: d.slice(5),       // MM-DD
    close: indicators.close[i],
    bb_upper: indicators.bb_upper[i],
    bb_middle: indicators.bb_middle[i],
    bb_lower: indicators.bb_lower[i],
    sma50: indicators.sma50[i],
    sma200: indicators.sma200[i],
    volume: indicators.volume[i],
    rsi: indicators.rsi[i],
    macd: indicators.macd[i],
    macd_signal: indicators.macd_signal[i],
    macd_histogram: indicators.macd_histogram[i],
  })) || []

  // Build candlestick data from the /history endpoint (array-of-objects shape),
  // NOT from /indicators (which doesn't carry OHLC).
  // Guard against any row with a missing field — lightweight-charts throws
  // on a single bad point and kills the whole series.
  const candleData = (history?.data || [])
    .map(d => ({
      time: d.date?.split('T')[0], // strict yyyy-mm-dd, strip any time component
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }))
    .filter(c =>
      c.time &&
      Number.isFinite(c.open) &&
      Number.isFinite(c.high) &&
      Number.isFinite(c.low) &&
      Number.isFinite(c.close)
    )

  const recentData = chartData.slice(-120)

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null
    return (
      <div className="custom-tooltip">
        <div className="ct-date">{label}</div>
        {payload.map(p => (
          <div key={p.dataKey} className="ct-row" style={{ color: p.color }}>
            <span>{p.name}</span>
            <span>{typeof p.value === 'number' ? p.value.toFixed(2) : '—'}</span>
          </div>
        ))}
      </div>
    )
  }

  const rsi = indicators?.current_rsi
  const rsiColor = rsi < 30 ? 'var(--green)' : rsi > 70 ? 'var(--red)' : 'var(--yellow)'

  return (
    <div className="stock-detail">
      <div className="sd-header">
        <div className="sd-title-row">
          <div>
            <h1 className="page-title">{ticker}</h1>
            {quote && !quote.error && (
              <LivePrice ticker={ticker} initialPrice={quote.price} initialChangePct={quote.change_pct} />
            )}
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            {signal && <SignalBadge signal={signal.signal} size="lg" />}
            <TickerSearch onSelect={setTicker} placeholder="Switch ticker…" />
          </div>
        </div>

        {/* Stat row */}
        {quote && !quote.error && (
          <div className="sd-stats">
            <StatBox label="Prev Close" value={`$${quote.prev_close?.toFixed(2)}`} />
            <StatBox label="52W High" value={quote.fifty_two_week_high ? `$${quote.fifty_two_week_high?.toFixed(2)}` : '—'} color="var(--green)" />
            <StatBox label="52W Low"  value={quote.fifty_two_week_low  ? `$${quote.fifty_two_week_low?.toFixed(2)}`  : '—'} color="var(--red)" />
            <StatBox label="RSI(14)" value={rsi?.toFixed(1) ?? '—'} color={rsiColor} />
            <StatBox label="MACD" value={indicators?.current_macd?.toFixed(4) ?? '—'} />
            <StatBox label="Volume" value={quote.volume ? (quote.volume/1e6).toFixed(1)+'M' : '—'} />
          </div>
        )}
      </div>

      {/* Period selector */}
      <div className="period-row">
        <div className="period-tabs">
          {PERIODS.map(p => (
            <button key={p} className={`period-btn ${period === p ? 'active' : ''}`} onClick={() => setPeriod(p)}>
              {p.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="chart-tabs">
          {['price','rsi','macd'].map(c => (
            <button key={c} className={`period-btn ${activeChart === c ? 'active' : ''}`} onClick={() => setActiveChart(c)}>
              {c.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {loading ? <Spinner /> : error ? (
        <Card title="Error">
          <div style={{ padding: 20, color: 'var(--red)', fontFamily: 'var(--mono)', fontSize: 13 }}>
            {error}
          </div>
        </Card>
      ) : (
        <>
          {/* Candlestick Chart */}
          {activeChart === 'price' && (
            <Card title="Candlestick Chart">
              {historyError ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--red)', fontFamily: 'var(--mono)', fontSize: 13 }}>
                  {historyError}
                </div>
              ) : candleData.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)', fontFamily: 'var(--mono)', fontSize: 13 }}>
                  No chart data available for this period.
                </div>
              ) : (
                <CandlestickChart data={candleData} />
              )}
            </Card>
          )}

          {/* RSI Chart */}
          {activeChart === 'rsi' && (
            <Card title="RSI (14)">
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={recentData}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text3)', fontSize: 10, fontFamily: 'monospace' }} interval={Math.floor(recentData.length / 8)} />
                  <YAxis domain={[0, 100]} tick={{ fill: 'var(--text3)', fontSize: 10, fontFamily: 'monospace' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={70} stroke="var(--red)"   strokeDasharray="4 2" label={{ value: 'Overbought 70', fill: 'var(--red)',   fontSize: 10 }} />
                  <ReferenceLine y={30} stroke="var(--green)" strokeDasharray="4 2" label={{ value: 'Oversold 30',   fill: 'var(--green)', fontSize: 10 }} />
                  <Line type="monotone" dataKey="rsi" stroke="var(--accent)" dot={false} strokeWidth={2} name="RSI" />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* MACD Chart */}
          {activeChart === 'macd' && (
            <Card title="MACD (12, 26, 9)">
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={recentData}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text3)', fontSize: 10, fontFamily: 'monospace' }} interval={Math.floor(recentData.length / 8)} />
                  <YAxis tick={{ fill: 'var(--text3)', fontSize: 10, fontFamily: 'monospace' }} width={55} />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={0} stroke="var(--border2)" />
                  <Bar dataKey="macd_histogram" fill="var(--accent2)" name="Histogram" />
                  <Line type="monotone" dataKey="macd"        stroke="var(--accent)" dot={false} strokeWidth={2} name="MACD" />
                  <Line type="monotone" dataKey="macd_signal" stroke="var(--red)"    dot={false} strokeWidth={1.5} name="Signal" />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>
          )}
        </>
      )}
    </div>
  )
}