import { useState, useRef, useEffect } from 'react'
import { sendChat } from '../utils/api.js'
import { Card } from '../components/UI.jsx'
import './AIChat.css'

const SUGGESTIONS = [
  'What is RSI and how to use it?',
  'Explain MACD crossover signals',
  'What does overbought mean?',
  'How does LSTM predict stock prices?',
  'Difference between SMA and EMA?',
]

export default function AIChat({ activeTicker }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I'm **Stock Aura AI** — your intelligent investment assistant.\n\nI can explain technical indicators, analyze stocks, help you understand signals, and answer any finance questions.\n\nCurrently watching: **${activeTicker}**. Ask me anything!`
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(text) {
    const msg = text || input.trim()
    if (!msg || loading) return
    setInput('')
    setMessages(p => [...p, { role: 'user', content: msg }])
    setLoading(true)
    try {
      const data = await sendChat(msg, activeTicker)
      setMessages(p => [...p, { role: 'assistant', content: data.response || 'No response.' }])
    } catch (err) {
  console.error(err);

  setMessages(p => [...p, {
    role: 'assistant',
    content: 'Sorry! Unable to connect to the AI assistant. Please try again.'
  }]);
}
    setLoading(false)
  }

  function renderContent(text) {
    // Simple markdown-ish render
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>')
  }

  return (
    <div className="aichat-page">
      <div className="aichat-header">
        <h1 className="page-title">AI Chat</h1>
        <span className="chat-ticker-badge">Watching: {activeTicker}</span>
      </div>

      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((m, i) => (
            <div key={i} className={`chat-bubble ${m.role}`}>
              {m.role === 'assistant' && <span className="bubble-icon">⬡</span>}
              <div
                className="bubble-text"
                dangerouslySetInnerHTML={{ __html: renderContent(m.content) }}
              />
            </div>
          ))}
          {loading && (
            <div className="chat-bubble assistant">
              <span className="bubble-icon">⬡</span>
              <div className="bubble-text typing">
                <span/><span/><span/>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        <div className="chat-suggestions">
          {SUGGESTIONS.map(s => (
            <button key={s} className="suggestion-btn" onClick={() => send(s)}>{s}</button>
          ))}
        </div>

        {/* Input */}
        <div className="chat-input-row">
          <input
            className="chat-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            placeholder={`Ask about ${activeTicker} or any finance topic…`}
            disabled={loading}
          />
          <button className="chat-send-btn" onClick={() => send()} disabled={loading || !input.trim()}>
            Send →
          </button>
        </div>
      </div>
    </div>
  )
}
