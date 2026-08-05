import './UI.css'

export function Card({ children, className = '', title, action }) {
  return (
    <div className={`card ${className}`}>
      {(title || action) && (
        <div className="card-header">
          {title && <span className="card-title">{title}</span>}
          {action}
        </div>
      )}
      {children}
    </div>
  )
}

export function StatBox({ label, value, sub, color }) {
  return (
    <div className="stat-box">
      <span className="stat-label">{label}</span>
      <span className="stat-value" style={color ? { color } : {}}>{value ?? '—'}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  )
}

export function SignalBadge({ signal, size = 'md' }) {
  const map = {
    BUY:  { color: 'var(--green)', bg: 'var(--green-dim)' },
    SELL: { color: 'var(--red)',   bg: 'var(--red-dim)' },
    HOLD: { color: 'var(--yellow)',bg: 'var(--yellow-dim)' },
  }
  const s = map[signal] || { color: 'var(--text2)', bg: 'var(--border)' }
  return (
    <span
      className={`signal-badge signal-${size}`}
      style={{ color: s.color, background: s.bg, borderColor: s.color }}
    >
      {signal || '—'}
    </span>
  )
}

export function Spinner() {
  return <div className="spinner" />
}

export function PnlText({ value, suffix = '' }) {
  const pos = value >= 0
  return (
    <span style={{ color: pos ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--mono)' }}>
      {pos ? '+' : ''}{value?.toFixed(2)}{suffix}
    </span>
  )
}

export function SectionTitle({ children }) {
  return <h2 className="section-title">{children}</h2>
}
