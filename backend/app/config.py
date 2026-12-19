"""Reads the backend settings from backend/.env."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    mongo_uri: str
    mongo_db: str = "tablequest"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    timezone: str = "Europe/Copenhagen"
    clerk_issuer: str
    desk_api_url: str = "http://127.0.0.1:8001"
    desk_api_key: str = ""
    desk_id: str | None = None
    desk_timeout_seconds: float = 1.0
    desk_min_position_mm: int = 680
    desk_max_position_mm: int = 1320

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
