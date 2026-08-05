import { useState, useEffect } from 'react'
import { fetchPortfolio, addHolding, removeHolding } from '../utils/api.js'
import { Card, StatBox, Spinner, PnlText, SectionTitle } from '../components/UI.jsx'
import TickerSearch from '../components/TickerSearch.jsx'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import './Portfolio.css'

const COLORS = ['#0af0d0','#ff3d57','#ffb300','#7c4dff','#00e676','#2979ff','#f06292','#ff6d00']

export default function Portfolio({ onSelectTicker }) {
  const [portfolio, setPortfolio] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ ticker: '', shares: '', buy_price: '', buy_date: '' })
  const [adding, setAdding] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    const p = await fetchPortfolio('default')
    setPortfolio(p)
    setLoading(false)
  }

  function handleTickerSelect(symbol) {
    setForm(p => ({ ...p, ticker: symbol }))
  }

  function clearTicker() {
    setForm(p => ({ ...p, ticker: '' }))
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!form.ticker || !form.shares || !form.buy_price) return
    setAdding(true)
    await addHolding({
      ticker: form.ticker.toUpperCase(),
      shares: parseFloat(form.shares),
      buy_price: parseFloat(form.buy_price),
      buy_date: form.buy_date || undefined
    })
    setForm({ ticker: '', shares: '', buy_price: '', buy_date: '' })
    setShowForm(false)
    setAdding(false)
    await load()
  }

  async function handleRemove(id) {
    await removeHolding(id)
    await load()
  }

  const alloc = portfolio?.allocation
    ? Object.entries(portfolio.allocation).map(([name, value]) => ({ name, value }))
    : []

  const summary = portfolio?.summary || {}

  return (
    <div className="portfolio-page">
      <div className="portfolio-header">
        <div>
          <h1 className="page-title">Portfolio</h1>
          <p className="page-sub">Track your investments in real-time</p>
        </div>
        <button className="add-btn" onClick={() => setShowForm(p => !p)}>
          {showForm ? '✕ Cancel' : '+ Add Holding'}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <Card title="Add New Holding" className="add-form-card">
          <form className="add-form" onSubmit={handleAdd}>
            <div className="pf-ticker-field">
              {form.ticker ? (
                // Once a real ticker is picked from search results, show it
                // as a confirmed, non-editable badge — prevents free-typing
                // an invalid symbol like "NVIDIA" instead of "NVDA" after
                // selection, and makes it obvious a valid pick was made.
                <div className="pf-ticker-chip">
                  <span>{form.ticker}</span>
                  <button type="button" className="pf-ticker-chip-clear" onClick={clearTicker}>×</button>
                </div>
              ) : (
                <TickerSearch onSelect={handleTickerSelect} placeholder="Search ticker (e.g. AAPL)…" />
              )}
            </div>
            <input className="pf-input" type="number" placeholder="Shares" value={form.shares}
              onChange={e => setForm(p => ({ ...p, shares: e.target.value }))} required step="0.0001" />
            <input className="pf-input" type="number" placeholder="Buy Price ($)" value={form.buy_price}
              onChange={e => setForm(p => ({ ...p, buy_price: e.target.value }))} required step="0.01" />
            <input className="pf-input" type="date" value={form.buy_date}
              onChange={e => setForm(p => ({ ...p, buy_date: e.target.value }))} />
            <button className="submit-btn" type="submit" disabled={adding || !form.ticker}>
              {adding ? 'Adding…' : 'Add'}
            </button>
          </form>
        </Card>
      )}

      {loading ? <Spinner /> : (
        <>
          {/* Summary stats */}
          <div className="portfolio-stats">
            <StatBox label="Total Invested" value={`$${summary.total_invested?.toFixed(2)}`} />
            <StatBox label="Current Value"  value={`$${summary.total_current_value?.toFixed(2)}`} />
            <StatBox
              label="Total P&L"
              value={`${summary.total_pnl >= 0 ? '+' : ''}$${summary.total_pnl?.toFixed(2)}`}
              color={summary.total_pnl >= 0 ? 'var(--green)' : 'var(--red)'}
            />
            <StatBox
              label="Return %"
              value={`${summary.total_pnl_pct >= 0 ? '+' : ''}${summary.total_pnl_pct?.toFixed(2)}%`}
              color={summary.total_pnl_pct >= 0 ? 'var(--green)' : 'var(--red)'}
            />
            <StatBox label="Holdings" value={summary.num_holdings} />
          </div>

          <div className="portfolio-layout">
            {/* Holdings table */}
            <Card title="Holdings">
              {portfolio?.holdings?.length === 0 ? (
                <p className="empty-msg">No holdings yet. Add one above!</p>
              ) : (
                <div className="holdings-table">
                  <div className="ht-head">
                    <span>Ticker</span><span>Shares</span><span>Buy</span>
                    <span>Current</span><span>Invested</span><span>Value</span>
                    <span>P&L</span><span>P&L %</span><span></span>
                  </div>
                  {portfolio?.holdings?.map(h => (
                    <div key={h.id} className="ht-row" onClick={() => onSelectTicker(h.ticker)}>
                      <span className="ht-ticker">{h.ticker}</span>
                      <span className="ht-mono">{h.shares}</span>
                      <span className="ht-mono">${h.buy_price?.toFixed(2)}</span>
                      <span className="ht-mono">{h.current_price ? `$${h.current_price}` : '…'}</span>
                      <span className="ht-mono">${h.invested_value?.toFixed(2)}</span>
                      <span className="ht-mono">${h.current_value?.toFixed(2)}</span>
                      <span><PnlText value={h.pnl} /></span>
                      <span><PnlText value={h.pnl_pct} suffix="%" /></span>
                      <button className="ht-remove" onClick={e => { e.stopPropagation(); handleRemove(h.id) }}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Allocation chart */}
            {alloc.length > 0 && (
              <Card title="Allocation">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={alloc} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={50}>
                      {alloc.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip
                      formatter={(v, n) => [`${v.toFixed(1)}%`, n]}
                      contentStyle={{ background: 'var(--bg2)', border: '1px solid var(--border2)', borderRadius: 8, fontFamily: 'monospace', fontSize: 11 }}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11, fontFamily: 'monospace' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  )
}