import { useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import StockDetail from './pages/StockDetail.jsx'
import Signals from './pages/Signals.jsx'
import Portfolio from './pages/Portfolio.jsx'
import AIChat from './pages/AIChat.jsx'
import './App.css'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [activeTicker, setActiveTicker] = useState('AAPL')

  function goToStock(ticker) {
    setActiveTicker(ticker)
    setPage('detail')
  }

  const pages = {
    dashboard: <Dashboard onSelectTicker={goToStock} />,
    detail:    <StockDetail ticker={activeTicker} />,
    signals:   <Signals onSelectTicker={goToStock} />,
    portfolio: <Portfolio onSelectTicker={goToStock} />,
    chat:      <AIChat activeTicker={activeTicker} />,
  }

  return (
    <div className="app-shell">
      <Sidebar activePage={page} onNavigate={setPage} activeTicker={activeTicker} />
      <main className="app-content">
        {pages[page]}
      </main>
    </div>
  )
}
