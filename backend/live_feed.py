"""
Live price feed - WebSocket broadcast layer.

Design: one background polling loop per ticker (shared across all
connected clients), instead of every browser tab independently polling
yfinance. This avoids rate-limiting and keeps a single source of truth
for "the current price" server-side.

Usage from a frontend WebSocket client:
    ws://localhost:8000/ws/quotes/AAPL

Every message pushed to the client looks like:
    {
      "ticker": "AAPL",
      "price": 333.74,
      "change": 0.48,
      "change_pct": 0.14,
      "timestamp": "2026-07-20T14:10:46.511745"
    }
"""
import asyncio
import json
from datetime import datetime

import yfinance as yf
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter()

POLL_INTERVAL_SECONDS = 5


class TickerFeed:
    """Manages one background polling task + a set of subscribers for a single ticker."""

    def __init__(self, ticker: str):
        self.ticker = ticker
        self.subscribers: set[WebSocket] = set()
        self.task: asyncio.Task | None = None
        self._last_payload: dict | None = None

    def add_subscriber(self, ws: WebSocket):
        self.subscribers.add(ws)
        if self.task is None or self.task.done():
            self.task = asyncio.create_task(self._poll_loop())

    def remove_subscriber(self, ws: WebSocket):
        self.subscribers.discard(ws)
        if not self.subscribers and self.task:
            self.task.cancel()
            self.task = None

    async def _poll_loop(self):
        t = yf.Ticker(self.ticker)
        while True:
            try:
                # fast_info is a lightweight, low-latency accessor compared
                # to .history() — better fit for frequent polling.
                info = t.fast_info
                price = float(info["lastPrice"])
                prev_close = float(info["previousClose"])
                change = price - prev_close
                change_pct = (change / prev_close) * 100 if prev_close else 0.0

                payload = {
                    "ticker": self.ticker,
                    "price": round(price, 2),
                    "change": round(change, 2),
                    "change_pct": round(change_pct, 2),
                    "timestamp": datetime.now().isoformat(),
                }

                # Only broadcast when the price actually changed — avoids
                # spamming identical payloads (and unnecessary re-renders)
                # between real ticks.
                if payload != self._last_payload:
                    self._last_payload = payload
                    await self._broadcast(payload)

            except Exception as e:
                await self._broadcast({"ticker": self.ticker, "error": str(e)})

            await asyncio.sleep(POLL_INTERVAL_SECONDS)

    async def _broadcast(self, payload: dict):
        dead = []
        for ws in self.subscribers:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.subscribers.discard(ws)


class FeedManager:
    def __init__(self):
        self.feeds: dict[str, TickerFeed] = {}

    def get_feed(self, ticker: str) -> TickerFeed:
        ticker = ticker.upper()
        if ticker not in self.feeds:
            self.feeds[ticker] = TickerFeed(ticker)
        return self.feeds[ticker]


manager = FeedManager()


@router.websocket("/ws/quotes/{ticker}")
async def quote_stream(websocket: WebSocket, ticker: str):
    await websocket.accept()
    feed = manager.get_feed(ticker)
    feed.add_subscriber(websocket)

    # Send the last known price immediately on connect, if we have one,
    # so the UI isn't blank while waiting for the next poll tick.
    if feed._last_payload:
        await websocket.send_json(feed._last_payload)

    try:
        while True:
            # We don't expect messages from the client — this just keeps
            # the connection open and lets us detect disconnects.
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass
    finally:
        feed.remove_subscriber(websocket)