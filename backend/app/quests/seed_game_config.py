import json
from pathlib import Path

from pymongo import MongoClient

from app.config import get_settings

config = json.loads((Path(__file__).parent / "game_config.json").read_text(encoding="utf-8"))
settings = get_settings()
MongoClient(settings.mongo_uri)[settings.mongo_db].gameConfig.replace_one(
    {"_id": "default"}, config, upsert=True
)
