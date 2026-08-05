"""
LSTM Price Predictor - enhanced version of the original model

Key changes from the original:
1. Raises exceptions on failure instead of returning a plain {"error": ...}
   dict. The old version let a failed download or insufficient data pass
   through as a "successful" return with no predicted_price key — the
   caller (signal_service.py) never saw an exception, so nothing was ever
   logged and every ticker silently reported "LSTM unavailable" with zero
   visibility into why.
2. Caches the trained model per ticker with a TTL instead of retraining a
   fresh network from scratch (5yr download + 3 epochs) on every single API
   call. That was slow (seconds to tens of seconds per request, on CPU) and
   made the whole signals endpoint fragile — any Yahoo Finance hiccup during
   that window silently killed the LSTM component for that request.
"""
import time
import datetime
import numpy as np
import yfinance as yf
from sklearn.preprocessing import MinMaxScaler

try:
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import LSTM, Dense, Dropout
    TF_AVAILABLE = True
except ImportError:
    TF_AVAILABLE = False


class LSTMPredictionError(Exception):
    """Raised when a prediction can't be produced for a ticker."""
    pass


class LSTMPredictor:
    # How long a trained model + prediction stays valid before retraining.
    # 52-week price action barely shifts hour to hour, so there's no need
    # to retrain on every request — this trades a bit of staleness for a
    # huge reliability and latency win.
    CACHE_TTL_SECONDS = 60 * 60  # 1 hour

    def __init__(self):
        self.look_back = 60
        # ticker -> {"model": ..., "scaler": ..., "result": {...}, "trained_at": float}
        self._cache: dict[str, dict] = {}

    def _is_cache_fresh(self, ticker: str) -> bool:
        entry = self._cache.get(ticker)
        if not entry:
            return False
        age = time.time() - entry["trained_at"]
        return age < self.CACHE_TTL_SECONDS

    def _fetch_closes(self, ticker: str) -> np.ndarray:
        end = datetime.datetime.now()
        start = end - datetime.timedelta(days=365 * 5)
        data = yf.download(ticker, start=start, end=end, progress=False)

        if data is None or data.empty:
            raise LSTMPredictionError(f"yfinance returned no data for {ticker}")

        # Newer yfinance versions can return MultiIndex columns even for a
        # single ticker (e.g. ('Close', 'AAPL')) — flatten defensively so
        # data[["Close"]] doesn't silently KeyError or shift columns.
        if isinstance(data.columns, __import__("pandas").MultiIndex):
            data.columns = data.columns.get_level_values(0)

        if "Close" not in data.columns:
            raise LSTMPredictionError(f"No Close column returned for {ticker}")

        if len(data) < self.look_back + 20:
            raise LSTMPredictionError(
                f"Not enough history for {ticker}: got {len(data)} rows, "
                f"need at least {self.look_back + 20}"
            )

        return data[["Close"]].values.astype("float32")

    def _train(self, ticker: str) -> dict:
        closes = self._fetch_closes(ticker)

        scaler = MinMaxScaler(feature_range=(0, 1))
        scaled = scaler.fit_transform(closes)

        X, y = [], []
        for i in range(len(scaled) - self.look_back - 1):
            X.append(scaled[i: i + self.look_back, 0])
            y.append(scaled[i + self.look_back, 0])

        if not X:
            raise LSTMPredictionError(f"Could not build training windows for {ticker}")

        X = np.array(X).reshape(-1, self.look_back, 1)
        y = np.array(y)

        model = Sequential([
            LSTM(50, return_sequences=True, input_shape=(self.look_back, 1)),
            Dropout(0.2),
            LSTM(50, return_sequences=False),
            Dropout(0.2),
            Dense(25),
            Dense(1),
        ])
        model.compile(optimizer="adam", loss="mean_squared_error")
        model.fit(X, y, batch_size=32, epochs=3, verbose=0)

        last = scaled[-self.look_back:].reshape(1, self.look_back, 1)
        pred_scaled = model.predict(last, verbose=0)
        pred_price = float(scaler.inverse_transform(pred_scaled)[0][0])
        current = float(closes[-1][0])
        change = pred_price - current
        change_pct = (change / current) * 100 if current else 0.0

        result = {
            "ticker": ticker.upper(),
            "current_price": round(current, 2),
            "predicted_price": round(pred_price, 2),
            "change": round(change, 2),
            "change_pct": round(change_pct, 2),
            "direction": "UP" if change > 0 else "DOWN",
        }

        self._cache[ticker] = {
            "model": model,
            "scaler": scaler,
            "result": result,
            "trained_at": time.time(),
        }
        return result

    def predict(self, ticker: str) -> dict:
        """
        Returns a prediction dict on success. Raises LSTMPredictionError
        (or lets underlying exceptions propagate) on failure — callers
        should catch and log, not expect a silent {"error": ...} dict.
        """
        if not TF_AVAILABLE:
            raise LSTMPredictionError("TensorFlow is not installed in this environment")

        ticker = ticker.upper()

        if self._is_cache_fresh(ticker):
            return self._cache[ticker]["result"]

        return self._train(ticker)