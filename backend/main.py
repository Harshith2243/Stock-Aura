from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from routes import stocks, portfolio, signals, chat
from live_feed import router as live_feed_router
 
load_dotenv()

app = FastAPI(
    title="Stock Aura API",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://your-vercel-app.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stocks.router, prefix="/api/stocks", tags=["Stocks"])
app.include_router(portfolio.router, prefix="/api/portfolio", tags=["Portfolio"])
app.include_router(signals.router, prefix="/api/signals", tags=["Signals"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(live_feed_router)
@app.get("/")
def root():
    return {
        "message": "Stock Aura v2 API Running",
        "version": "2.0.0"
    }