"""
Portfolio Service - In-memory portfolio tracking with P&L calculations.
In production, swap the dict store for a SQLite/Postgres DB.
"""
from datetime import datetime
import yfinance as yf
from typing import Optional

# Simple in-memory store (replace with DB in production)
_portfolios: dict[str, list] = {}


def _get_current_price(ticker: str) -> float | None:
    try:
        t = yf.Ticker(ticker)
        hist = t.history(period="1d")
        if not hist.empty:
            return float(hist["Close"].iloc[-1])
    except Exception:
        pass
    return None


def add_holding(user_id: str, ticker: str, shares: float, buy_price: float, buy_date: str | None = None) -> dict:
    if user_id not in _portfolios:
        _portfolios[user_id] = []
    holding = {
        "id": f"{ticker}_{datetime.now().timestamp()}",
        "ticker": ticker.upper(),
        "shares": shares,
        "buy_price": buy_price,
        "buy_date": buy_date or datetime.now().strftime("%Y-%m-%d"),
        "added_at": datetime.now().isoformat(),
    }
    _portfolios[user_id].append(holding)
    return holding


def remove_holding(user_id: str, holding_id: str) -> bool:
    if user_id not in _portfolios:
        return False
    before = len(_portfolios[user_id])
    _portfolios[user_id] = [h for h in _portfolios[user_id] if h["id"] != holding_id]
    return len(_portfolios[user_id]) < before


def get_portfolio(user_id: str) -> dict:
    holdings = _portfolios.get(user_id, [])
    enriched = []
    total_invested = 0.0
    total_current = 0.0
    allocation: dict[str, float] = {}

    for h in holdings:
        current_price = _get_current_price(h["ticker"])
        invested = h["shares"] * h["buy_price"]
        current_val = h["shares"] * current_price if current_price else invested
        pnl = current_val - invested
        pnl_pct = (pnl / invested * 100) if invested else 0

        total_invested += invested
        total_current += current_val
        allocation[h["ticker"]] = allocation.get(h["ticker"], 0) + current_val

        enriched.append({
            **h,
            "current_price": round(current_price, 2) if current_price else None,
            "current_value": round(current_val, 2),
            "invested_value": round(invested, 2),
            "pnl": round(pnl, 2),
            "pnl_pct": round(pnl_pct, 2),
        })

    # Allocation percentages
    alloc_pct = {}
    if total_current > 0:
        for t, val in allocation.items():
            alloc_pct[t] = round(val / total_current * 100, 2)

    total_pnl = total_current - total_invested
    total_pnl_pct = (total_pnl / total_invested * 100) if total_invested else 0

    return {
        "user_id": user_id,
        "holdings": enriched,
        "summary": {
            "total_invested": round(total_invested, 2),
            "total_current_value": round(total_current, 2),
            "total_pnl": round(total_pnl, 2),
            "total_pnl_pct": round(total_pnl_pct, 2),
            "num_holdings": len(holdings),
        },
        "allocation": alloc_pct,
    }
