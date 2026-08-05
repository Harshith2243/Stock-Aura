from fastapi import APIRouter
from services.stock_service import get_quote, get_historical, get_indicators, search_tickers

router = APIRouter()

@router.get("/quote/{ticker}")
def quote(ticker: str):
    return get_quote(ticker.upper())

@router.get("/history/{ticker}")
def history(ticker: str, period: str = "6mo"):
    return get_historical(ticker.upper(), period=period)

@router.get("/indicators/{ticker}")
def indicators(ticker: str, period: str = "6mo"):
    return get_indicators(ticker.upper(), period)

@router.get("/search")
def search(q: str):
    return search_tickers(q)
