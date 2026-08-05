import { useState, useRef, useEffect } from 'react'
import { searchTickers } from '../utils/api.js'
import './TickerSearch.css'

export default function TickerSearch({ onSelect, placeholder = 'Search ticker…' }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const containerRef = useRef(null)
  const debounceRef = useRef(null)

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      setOpen(false)
      return
    }

    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await searchTickers(query.trim())
        setResults(Array.isArray(res) ? res : [])
        setOpen(true)
        setActiveIndex(-1)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 300) // debounce so we don't hit the backend on every keystroke

    return () => clearTimeout(debounceRef.current)
  }, [query])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleSelect(result) {
    onSelect(result.symbol)
    setQuery('')
    setResults([])
    setOpen(false)
  }

  function handleKeyDown(e) {
    if (!open || results.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex(i => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault()
      handleSelect(results[activeIndex])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="ticker-search" ref={containerRef}>
      <div className="ticker-search-input-row">
        <span className="ticker-search-icon">🔍</span>
        <input
          className="ticker-search-input"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
        />
      </div>

      {open && (
        <div className="ticker-search-dropdown">
          {loading && (
            <div className="ticker-search-status">Searching…</div>
          )}

          {!loading && results.length === 0 && (
            <div className="ticker-search-status">No matches found</div>
          )}

          {!loading && results.map((r, i) => (
            <div
              key={`${r.symbol}-${r.exchange}`}
              className={`ticker-result ${i === activeIndex ? 'active' : ''}`}
              onMouseDown={() => handleSelect(r)}
              onMouseEnter={() => setActiveIndex(i)}
            >
              <div className="ticker-result-main">
                <span className="ticker-result-symbol">{r.symbol}</span>
                <span className="ticker-result-name">{r.name || '—'}</span>
              </div>
              <div className="ticker-result-meta">
                {r.exchange && <span className="ticker-badge ticker-badge-exchange">{r.exchange}</span>}
                {r.type && <span className="ticker-badge ticker-badge-type">{r.type}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}