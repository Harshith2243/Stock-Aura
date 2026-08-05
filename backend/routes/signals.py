from fastapi import APIRouter
from services.signal_service import generate_signal

router = APIRouter()

@router.get("/{ticker}")
def signal(ticker: str):
    return generate_signal(ticker.upper())
