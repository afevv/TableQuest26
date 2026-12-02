from datetime import datetime
from zoneinfo import ZoneInfo

from bson import ObjectId

from app.config import get_settings
from app.quests.progression import PATHS, default_values, get_game_config, path_progress


def clean(value):
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, list):
        return [clean(v) for v in value]
    if isinstance(value, dict):
        return {("id" if k == "_id" else k): clean(v) for k, v in value.items()}
    return value


def now() -> datetime:
    return datetime.now(ZoneInfo(get_settings().timezone))


async def find_user(db, user_id: str) -> dict:
    return await db.users.find_one({"authId": user_id})


async def user_out(db, user: dict) -> dict:
    config = await get_game_config(db)
    out = clean(user)
    out["id"] = out.pop("authId", None) or out["id"]
    out.setdefault("settings", default_values(config["settings"]))
    out["progress"] = {
        path: await path_progress(db, user, path, config["levelXp"]) for path in PATHS
    }
    return out
