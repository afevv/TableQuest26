"""Starts the FastAPI server, adds all the routes and the /health check."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db import close_client, get_db
from app.desk.router import router as desk_router
from app.users.router import router as users_router
from app.quests.router import router as quests_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    await get_db().users.create_index("authId", unique=True, sparse=True)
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
    await db.command("ping")
    return {"status": "ok", "database": "connected"}


app.include_router(users_router)
app.include_router(quests_router)
app.include_router(desk_router)