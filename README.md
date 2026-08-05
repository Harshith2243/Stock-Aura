<div align="center">

# 📈 Stock Aura AI

### AI-Powered Stock Market Analysis Platform

Analyze stocks using **Artificial Intelligence**, **Machine Learning**, and **Technical Analysis** with real-time market data.

![React](https://img.shields.io/badge/React-19-blue?logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi)
![Python](https://img.shields.io/badge/Python-3.11-yellow?logo=python)
![Vite](https://img.shields.io/badge/Vite-Frontend-purple?logo=vite)
![License](https://img.shields.io/badge/License-MIT-green)

</div>

---

# 📑 Table of Contents

- About
- Features
- Technology Stack
- Architecture
- Project Structure
- Installation
- Environment Variables
- API Endpoints
- AI Signal Engine
- Screenshots
- Roadmap
- Future Improvements
- Disclaimer
- Author

---

# 📖 About

Stock Aura AI is a modern AI-powered stock market analysis platform designed for investors, traders, finance students, and market enthusiasts.

The platform combines:

- 📊 Live Market Data
- 🤖 Artificial Intelligence
- 📈 Technical Analysis
- 🧠 Machine Learning
- 💼 Portfolio Management
- 💬 AI Financial Assistant

Unlike traditional stock applications, Stock Aura explains market movements and trading signals in an easy-to-understand way.

---

# ✨ Features

## 📊 Live Stock Market

- Live stock prices
- Historical OHLCV data
- Yahoo Finance integration
- Interactive charts

---

## 🤖 AI Trading Signals

Generate intelligent:

- 🟢 BUY
- 🟡 HOLD
- 🔴 SELL

Signals with confidence score.

---

## 📈 Technical Indicators

Supports:

- RSI (14)
- MACD (12,26,9)
- Bollinger Bands
- SMA 50
- SMA 200
- Volume Analysis

---

## 💼 Portfolio Manager

- Add Holdings
- Portfolio Allocation
- Profit & Loss
- Performance Tracking

---

## 🔍 Smart Search

Search stocks using ticker symbols with autocomplete.

Examples:

```
AAPL
TSLA
NVDA
GOOGL
MSFT
```

---

## 💬 AI Financial Assistant

Powered by **Groq AI (Llama 3.3 70B)**

Ask questions like:

> Should I buy Tesla?

> Explain RSI.

> Why is Apple falling today?

---

## 🧠 Machine Learning

Uses LSTM Neural Networks for

- Price Forecasting
- Trend Prediction
- Future Closing Price Estimation

---

# 🛠 Technology Stack

## Frontend

- React 19
- Vite
- React Router
- Recharts
- CSS

---

## Backend

- FastAPI
- Python
- Uvicorn
- Pydantic

---

## AI & ML

- TensorFlow
- Keras
- LSTM
- NumPy
- Pandas

---

## APIs

- Yahoo Finance
- Groq AI
- Alpha Vantage (Optional)

---

# 🏗 System Architecture

```
                User
                  │
                  ▼
         React Frontend
                  │
      REST API Requests
                  │
                  ▼
          FastAPI Backend
                  │
    ┌─────────────┼──────────────┐
    │             │              │
Yahoo Finance   AI Engine     Portfolio
    │          (Groq AI)       Manager
    │             │              │
    └─────────────┼──────────────┘
                  │
          Technical Indicators
                  │
             Machine Learning
                  │
                  ▼
              User Dashboard
```

---

# 📂 Project Structure

```
Stock-Aura/
│
├── backend/
│   ├── routes/
│   ├── services/
│   ├── models/
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   ├── utils/
│   └── package.json
│
├── README.md
└── .gitignore
```

---

# 🚀 Installation

## Clone Repository

```bash
git clone https://github.com/Harshith2243/Stock-Aura.git

cd Stock-Aura
```

---

## Backend Setup

```bash
cd backend

pip install -r requirements.txt

uvicorn main:app --reload
```

Backend:

```
http://localhost:8000
```

Swagger Docs:

```
http://localhost:8000/docs
```

---

## Frontend Setup

```bash
cd frontend

npm install

npm run dev
```

Frontend:

```
http://localhost:5173
```

---

# 🔑 Environment Variables

Create

```
backend/.env
```

Example

```env
GROQ_API_KEY=your_key

ALPHA_VANTAGE_KEY=your_key
```

---

# 📡 REST API

| Method | Endpoint | Description |
|---------|----------|------------|
| GET | /api/stocks/quote/{ticker} | Stock Quote |
| GET | /api/stocks/history/{ticker} | History |
| GET | /api/stocks/indicators/{ticker} | Indicators |
| GET | /api/stocks/search | Search |
| GET | /api/signals/{ticker} | Trading Signal |
| GET | /api/portfolio | Portfolio |
| POST | /api/chat | AI Chat |

---

# 🧠 AI Signal Engine

The recommendation engine evaluates

✅ RSI

✅ MACD

✅ SMA

✅ LSTM Prediction

Each indicator contributes to an overall score.

| Score | Recommendation |
|--------|---------------|
| ≥ +3 | BUY |
| ≤ -3 | SELL |
| Otherwise | HOLD |

---

# 📸 Screenshots

Add screenshots here.

```
screenshots/

dashboard.png
<img width="1919" height="910" alt="image" src="https://github.com/user-attachments/assets/b27715d5-2d9c-462b-ba88-ea590737a954" />


portfolio.png
<img width="1916" height="902" alt="image" src="https://github.com/user-attachments/assets/c2fdb980-8473-41a3-bcc6-72eed41a7dde" />


signals.png
<img width="1919" height="914" alt="image" src="https://github.com/user-attachments/assets/e16b22a4-bb48-4d4c-b124-4b050b039cb5" />


chat.png

<img width="1919" height="901" alt="image" src="https://github.com/user-attachments/assets/66c43544-7a94-4f8a-bc52-7c7d2da99831" />
Ai-chart.png
<img width="1918" height="915" alt="image" src="https://github.com/user-attachments/assets/16636e20-cb87-4dd3-b8e8-860be0f4b15e" />

```

---

# 🛣 Roadmap

- Live WebSocket Streaming
- News Sentiment Analysis
- Options Chain
- Docker Deployment
- JWT Authentication
- Voice Assistant
- Push Notifications
- Backtesting Engine

---

# 🌟 Future Improvements

- Multi-user Authentication
- AI Portfolio Optimizer
- Stock Comparison
- Fundamental Analysis
- Mobile Application
- Cloud Deployment
- Dark Mode
- Watchlists

---

# ⚠ Disclaimer

This project is intended for **educational purposes only**.

It should **not** be considered financial advice.

Always perform your own research before investing.

---

# 👨‍💻 Author

**Harshith**

B.Tech Computer Science Engineering

Malla Reddy University

GitHub:

https://github.com/Harshith2243

---

<div align="center">

### ⭐ If you like this project, don't forget to Star the repository!

</div>
