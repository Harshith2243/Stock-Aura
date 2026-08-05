from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from services.portfolio_service import add_holding, remove_holding, get_portfolio

router = APIRouter()

class HoldingIn(BaseModel):
    user_id: str
    ticker: str
    shares: float
    buy_price: float
    buy_date: Optional[str] = None

@router.get("/{user_id}")
def portfolio(user_id: str):
    return get_portfolio(user_id)

@router.post("/add")
def add(body: HoldingIn):
    return add_holding(body.user_id, body.ticker, body.shares, body.buy_price, body.buy_date)

@router.delete("/{user_id}/{holding_id}")
def remove(user_id: str, holding_id: str):
    success = remove_holding(user_id, holding_id)
    return {"success": success}
