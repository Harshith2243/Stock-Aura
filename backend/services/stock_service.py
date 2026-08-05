"""
Stock Data Service - Real-time data via yfinance + Alpha Vantage fallback
Computes RSI, MACD, Bollinger Bands, Volume Analysis
"""
import yfinance as yf
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Optional
import os, requests

ALPHA_VANTAGE_KEY = os.getenv("ALPHA_VANTAGE_KEY", "demo")


def get_quote(ticker: str) -> dict:
    try:
        t = yf.Ticker(ticker)
        hist = t.history(period="5d")
        if hist.empty:
            return {"error": f"No data for {ticker}"}

        current = hist["Close"].iloc[-1]
        prev_close = hist["Close"].iloc[-2] if len(hist) > 1 else current
        change = current - prev_close
        change_pct = (change / prev_close) * 100

        # 52-week high/low
        hist_1y = t.history(period="1y")
        fifty_two_week_high = round(float(hist_1y["High"].max()), 2) if not hist_1y.empty else None
        fifty_two_week_low = round(float(hist_1y["Low"].min()), 2) if not hist_1y.empty else None

        return {
            "ticker": ticker.upper(),
            "price": round(float(current), 2),
            "prev_close": round(float(prev_close), 2),
            "change": round(float(change), 2),
            "change_pct": round(float(change_pct), 2),
            "volume": int(hist["Volume"].iloc[-1]),
            "fifty_two_week_high": fifty_two_week_high,
            "fifty_two_week_low": fifty_two_week_low,
            "timestamp": datetime.now().isoformat(),
        }
    except Exception as e:
        print("ERROR:", e)
        return {"error": str(e)}
 
def get_historical(ticker: str, period: str = "6mo", interval: str = "1d") -> dict:
    """Fetch OHLCV historical data."""
    try:
        t = yf.Ticker(ticker)
        hist = t.history(period=period, interval=interval)
        if hist.empty:
            return {"error": f"No history for {ticker}"}
        hist.index = hist.index.strftime("%Y-%m-%d")

        def safe_round(val):
            # Longer periods (2y/5y) are far more likely to contain a NaN
            # row (data gaps, corporate action adjustments, etc.). The
            # default float("nan") serializes to the literal token `NaN`
            # in Python's json.dumps output, which is NOT valid JSON —
            # response.json() on the frontend throws a SyntaxError on it,
            # and because that was wrapped in Promise.all with three other
            # fetches, the failure silently blanked out data that had
            # already loaded successfully. Returning None here lets it
            # serialize as JSON `null`, which the frontend already knows
            # how to handle safely (Number.isFinite() filters it out).
            if val is None or pd.isna(val):
                return None
            return round(float(val), 2)

        data = []
        for idx, row in hist.iterrows():
            open_, high, low, close = (
                safe_round(row["Open"]),
                safe_round(row["High"]),
                safe_round(row["Low"]),
                safe_round(row["Close"]),
            )
            # Skip rows where every price field is missing — a row with
            # partial data (e.g. valid Close but null Open) is still worth
            # keeping since the frontend already filters incomplete
            # candles before charting; a fully-empty row is not.
            if open_ is None and high is None and low is None and close is None:
                continue
            data.append({
                "date": str(idx),
                "open": open_,
                "high": high,
                "low": low,
                "close": close,
                "volume": int(row["Volume"]) if pd.notna(row["Volume"]) else 0,
            })

        return {
            "ticker": ticker.upper(),
            "period": period,
            "data": data,
        }
    except Exception as e:
        return {"error": str(e)}

def compute_rsi(prices: pd.Series, period: int = 14) -> pd.Series:
    delta = prices.diff()
    gain = delta.clip(lower=0)
    loss = -delta.clip(upper=0)
    avg_gain = gain.ewm(com=period - 1, min_periods=period).mean()
    avg_loss = loss.ewm(com=period - 1, min_periods=period).mean()
    rs = avg_gain / avg_loss
    return 100 - (100 / (1 + rs))


def compute_macd(prices: pd.Series, fast=12, slow=26, signal=9) -> dict:
    ema_fast = prices.ewm(span=fast, adjust=False).mean()
    ema_slow = prices.ewm(span=slow, adjust=False).mean()
    macd_line = ema_fast - ema_slow
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    histogram = macd_line - signal_line
    return {"macd": macd_line, "signal": signal_line, "histogram": histogram}


def compute_bollinger(prices: pd.Series, period: int = 20, std_dev: float = 2.0) -> dict:
    sma = prices.rolling(window=period).mean()
    std = prices.rolling(window=period).std()
    upper = sma + (std * std_dev)
    lower = sma - (std * std_dev)
    return {"upper": upper, "middle": sma, "lower": lower}


def get_indicators(ticker: str, period: str = "6mo") -> dict:
    """Compute all technical indicators."""
    try:
        t = yf.Ticker(ticker)
        hist = t.history(period=period)
        if hist.empty or len(hist) < 30:
            return {"error": "Not enough data"}
        closes = hist["Close"]
        dates = hist.index.strftime("%Y-%m-%d").tolist()

        # RSI
        rsi = compute_rsi(closes)
        # MACD
        macd_data = compute_macd(closes)
        # Bollinger
        bb = compute_bollinger(closes)
        # SMA 50 & 200
        sma50 = closes.rolling(50).mean()
        sma200 = closes.rolling(200).mean()

        def safe_list(s):
            return [round(float(v), 4) if not pd.isna(v) else None for v in s]

        return {
            "ticker": ticker.upper(),
            "dates": dates,
            "open": safe_list(hist["Open"]),
"high": safe_list(hist["High"]),
"low": safe_list(hist["Low"]),
            "close": safe_list(closes),
            "rsi": safe_list(rsi),
            "macd": safe_list(macd_data["macd"]),
            "macd_signal": safe_list(macd_data["signal"]),
            "macd_histogram": safe_list(macd_data["histogram"]),
            "bb_upper": safe_list(bb["upper"]),
            "bb_middle": safe_list(bb["middle"]),
            "bb_lower": safe_list(bb["lower"]),
            "sma50": safe_list(sma50),
            "sma200": safe_list(sma200),
            "volume": [int(v) for v in hist["Volume"].tolist()],
            "current_rsi": round(float(rsi.iloc[-1]), 2) if not pd.isna(rsi.iloc[-1]) else None,
            "current_macd": round(float(macd_data["macd"].iloc[-1]), 4) if not pd.isna(macd_data["macd"].iloc[-1]) else None,
            "current_signal": round(float(macd_data["signal"].iloc[-1]), 4) if not pd.isna(macd_data["signal"].iloc[-1]) else None,
        }
    except Exception as e:
        return {"error": str(e)}


def search_tickers(query: str) -> list:
    """Search tickers via yfinance."""
    try:
        results = yf.Search(query, max_results=8)
        quotes = results.quotes
        return [
            {
                "symbol": q.get("symbol", ""),
                "name": q.get("longname") or q.get("shortname", ""),
                "type": q.get("quoteType", ""),
                "exchange": q.get("exchange", ""),
            }
            for q in quotes
        ]
    except Exception:
        return []
