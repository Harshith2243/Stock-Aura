import './Sidebar.css'

const NAV = [
  { id: 'dashboard', label: 'Dashboard',  icon: '▦' },
  { id: 'detail',    label: 'Chart',      icon: '◈' },
  { id: 'signals',   label: 'Signals',    icon: '◉' },
  { id: 'portfolio', label: 'Portfolio',  icon: '◎' },
  { id: 'chat',      label: 'AI Chat',    icon: '◇' },
]

export default function Sidebar({ activePage, onNavigate, activeTicker }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="logo-icon">⬡</span>
        <span className="logo-text">STOCK<br/><em>AURA</em></span>
        <span className="logo-version">v2</span>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(n => (
          <button
            key={n.id}
            className={`nav-item ${activePage === n.id ? 'active' : ''}`}
            onClick={() => onNavigate(n.id)}
          >
            <span className="nav-icon">{n.icon}</span>
            <span className="nav-label">{n.label}</span>
            {activePage === n.id && <span className="nav-dot" />}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="ticker-badge">
          <span className="tb-label">ACTIVE</span>
          <span className="tb-ticker">{activeTicker}</span>
        </div>
      </div>
    </aside>
  )
}
