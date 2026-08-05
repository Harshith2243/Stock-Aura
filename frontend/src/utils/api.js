const BASE = 'http://localhost:8000/api'

export async function fetchQuote(ticker) {
  const r = await fetch(`${BASE}/stocks/quote/${ticker}`)
  return r.json()
}

export async function fetchHistory(ticker, period = '6mo') {
  const r = await fetch(`${BASE}/stocks/history/${ticker}?period=${period}`)
  return r.json()
}

export async function fetchIndicators(ticker, period = "6mo") {
  const r = await fetch(
    `${BASE}/stocks/indicators/${ticker}?period=${period}`
  )
  return r.json()
}

export async function fetchSignal(ticker) {
  const r = await fetch(`${BASE}/signals/${ticker}`)
  return r.json()
}

export async function fetchPortfolio(userId = 'default') {
  const r = await fetch(`${BASE}/portfolio/${userId}`)
  return r.json()
}

export async function addHolding(data) {
  const r = await fetch(`${BASE}/portfolio/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: 'default', ...data })
  })
  return r.json()
}

export async function removeHolding(holdingId) {
  const r = await fetch(`${BASE}/portfolio/default/${holdingId}`, { method: 'DELETE' })
  return r.json()
}

export async function sendChat(message, ticker = null, context = null) {
  const r = await fetch(`${BASE}/chat/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, ticker, context })
  })
  return r.json()
}

export async function searchTickers(q) {
  const r = await fetch(`${BASE}/stocks/search?q=${encodeURIComponent(q)}`)
  return r.json()
}
