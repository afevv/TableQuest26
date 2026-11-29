"""MongoDB connection. Routers get the database through the get_db dependency,
so tests can swap it for an in-memory one."""
from pymongo import AsyncMongoClient

from app.config import get_settings

_client: AsyncMongoClient | None = None


def get_client() -> AsyncMongoClient:
    global _client
    if _client is None:
        _client = AsyncMongoClient(get_settings().mongo_uri, tz_aware=True)
    return _client


def get_db():
    return get_client()[get_settings().mongo_db]


async def close_client() -> None:
    global _client
    if _client is not None:
        await _client.close()
        _client = None
