"""TableQuest backend. Start with:  uvicorn app.main:app --reload
Interactive docs: http://localhost:8000/docs"""
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db import close_client, get_db
from app.gateway.router import router as gateway_router
from app.quests.router import router as quests_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await close_client()


app = FastAPI(title="TableQuest API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["system"])
async def health(db=Depends(get_db)):
    """Checks that the API is running and can reach the database."""
    try:
        await db.command("ping")
    except Exception as error:  # noqa: BLE001 - report any connection problem
        raise HTTPException(status_code=503, detail=f"Database not reachable: {error}")
    return {"status": "ok", "database": "connected"}


app.include_router(gateway_router)
app.include_router(quests_router)
