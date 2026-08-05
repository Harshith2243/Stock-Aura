"""
AI Trading Signals Service
Generates BUY / SELL / HOLD signals from:
1. Technical indicators (RSI, MACD, Bollinger, SMA crossovers)
2. LSTM price prediction
3. Optional: Gemini AI narrative explanation
"""
import traceback
import numpy as np
import pandas as pd
import yfinance as yf
from datetime import datetime
from services.stock_service import get_indicators, compute_rsi, compute_macd, compute_bollinger
from models.lstm_model import LSTMPredictor


predictor = LSTMPredictor()

# Total score ranges from -8 to +8 (4 components, each -2..+2).
# Previously required abs(total_score) >= 3 to leave HOLD, which in practice
# almost never triggered — RSI sits at 0 for any "neutral" 45-55 reading,
# SMA50/SMA200 often cancel each other out, and MACD alone rarely reaches +/-3
# without help from another component. Lowering to 2 means only two
# components need to agree instead of a near-unanimous vote.
BUY_SELL_THRESHOLD = 2
MAX_POSSIBLE_SCORE = 8


def _score_rsi(rsi: float) -> tuple[int, str]:
    """Returns (score -2..+2, reason)"""
    if rsi is None:
        return 0, "RSI unavailable"
    if rsi < 30:
        return 2, f"RSI {rsi:.1f} — Oversold, potential reversal upward"
    if rsi < 45:
        return 1, f"RSI {rsi:.1f} — Mildly oversold"
    if rsi > 70:
        return -2, f"RSI {rsi:.1f} — Overbought, potential pullback"
    if rsi > 55:
        return -1, f"RSI {rsi:.1f} — Mildly overbought"
    return 0, f"RSI {rsi:.1f} — Neutral zone"


def _score_macd(macd: float, signal: float) -> tuple[int, str]:
    if macd is None or signal is None:
        return 0, "MACD unavailable"
    diff = macd - signal
    if diff > 0 and macd > 0:
        return 2, f"MACD bullish crossover — momentum building"
    if diff > 0:
        return 1, f"MACD above signal but below zero — cautious bullish"
    if diff < 0 and macd < 0:
        return -2, f"MACD bearish — strong downward momentum"
    return -1, f"MACD below signal — bearish pressure"


def _score_sma(close: float, sma50: float | None, sma200: float | None) -> tuple[int, str]:
    score = 0
    reasons = []
    if sma50:
        if close > sma50:
            score += 1; reasons.append(f"Above SMA50 (${sma50:.2f})")
        else:
            score -= 1; reasons.append(f"Below SMA50 (${sma50:.2f})")
    if sma200:
        if close > sma200:
            score += 1; reasons.append(f"Above SMA200 (${sma200:.2f}) — long-term uptrend")
        else:
            score -= 1; reasons.append(f"Below SMA200 (${sma200:.2f}) — long-term downtrend")
    return score, "; ".join(reasons) if reasons else "SMA data unavailable"


def generate_signal(ticker: str) -> dict:
    """Main signal generator. Returns signal dict."""
    ind = get_indicators(ticker)
    if "error" in ind:
        return {"ticker": ticker, "signal": "UNKNOWN", "error": ind["error"]}

    current_close = ind["close"][-1] if ind["close"] else None
    rsi = ind["current_rsi"]
    macd = ind["current_macd"]
    signal_line = ind["current_signal"]
    sma50 = next((v for v in reversed(ind["sma50"]) if v), None)
    sma200 = next((v for v in reversed(ind["sma200"]) if v), None)

    rsi_score, rsi_reason = _score_rsi(rsi)
    macd_score, macd_reason = _score_macd(macd, signal_line)
    sma_score, sma_reason = _score_sma(current_close, sma50, sma200)

    # LSTM score
    lstm_score = 0
    lstm_reason = "LSTM unavailable"
    lstm_prediction = None
    try:
        lstm_result = predictor.predict(ticker)
        if "predicted_price" in lstm_result:
            pred = lstm_result["predicted_price"]
            change_pct = lstm_result["change_pct"]
            lstm_prediction = pred
            if change_pct > 2:
                lstm_score = 2; lstm_reason = f"LSTM predicts +{change_pct:.1f}% to ${pred:.2f}"
            elif change_pct > 0:
                lstm_score = 1; lstm_reason = f"LSTM predicts mild +{change_pct:.1f}% to ${pred:.2f}"
            elif change_pct < -2:
                lstm_score = -2; lstm_reason = f"LSTM predicts -{abs(change_pct):.1f}% drop to ${pred:.2f}"
            else:
                lstm_score = -1; lstm_reason = f"LSTM predicts slight -{abs(change_pct):.1f}% to ${pred:.2f}"
    except Exception as e:
        # Log the full traceback so a silently-failing LSTM (missing model
        # file, shape mismatch, etc.) is visible in the server console
        # instead of quietly zeroing out a quarter of the signal's range.
        print(f"LSTM prediction failed for {ticker}:\n{traceback.format_exc()}")
        lstm_reason = f"LSTM error: {str(e)[:60]}"

    total_score = rsi_score + macd_score + sma_score + lstm_score

    # Determine signal
    if total_score >= BUY_SELL_THRESHOLD:
        signal = "BUY"
        confidence = min(99, int(50 + (total_score / MAX_POSSIBLE_SCORE) * 50))
        color = "#00e676"
    elif total_score <= -BUY_SELL_THRESHOLD:
        signal = "SELL"
        confidence = min(99, int(50 + (abs(total_score) / MAX_POSSIBLE_SCORE) * 50))
        color = "#ff1744"
    else:
        signal = "HOLD"
        # Confidence reflects how close the score sits to the neutral
        # midpoint (0) versus the BUY/SELL threshold — a score near 0 reads
        # as a "confident" HOLD, a score near the threshold reads as a
        # near-miss HOLD that could flip soon.
        distance_from_neutral = abs(total_score)
        confidence = int(90 - (distance_from_neutral / BUY_SELL_THRESHOLD) * 40)
        color = "#ffab00"

    # Bollinger band position
    bb_upper = next((v for v in reversed(ind["bb_upper"]) if v), None)
    bb_lower = next((v for v in reversed(ind["bb_lower"]) if v), None)
    bb_note = ""
    if current_close and bb_upper and bb_lower:
        if current_close >= bb_upper:
            bb_note = "Price touching upper Bollinger Band — potential resistance"
        elif current_close <= bb_lower:
            bb_note = "Price touching lower Bollinger Band — potential support"

    return {
        "ticker": ticker.upper(),
        "signal": signal,
        "confidence": confidence,
        "color": color,
        "current_price": current_close,
        "lstm_prediction": lstm_prediction,
        "scores": {
            "rsi": {"score": rsi_score, "reason": rsi_reason},
            "macd": {"score": macd_score, "reason": macd_reason},
            "sma": {"score": sma_score, "reason": sma_reason},
            "lstm": {"score": lstm_score, "reason": lstm_reason},
        },
        "total_score": total_score,
        "bb_note": bb_note,
        "generated_at": datetime.now().isoformat(),
    }