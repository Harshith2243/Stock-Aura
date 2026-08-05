from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

from services.ai_service import get_ai_response

router = APIRouter()

class ChatMessage(BaseModel):
    message: str
    ticker: Optional[str] = None
    context: Optional[dict] = None

@router.post("/")
def chat(body: ChatMessage):
    try:
        reply = get_ai_response(
            body.message,
            body.ticker,
            body.context
        )

        return {
            "response": reply,
            "ticker": body.ticker
        }

    except Exception as e:
        return {
            "response": str(e)
        }