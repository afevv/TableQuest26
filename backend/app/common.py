from datetime import datetime
from typing import get_args
from zoneinfo import ZoneInfo

from bson import ObjectId

from app.config import get_settings
from app.quests.models import QuestType
from app.quests.progression import default_values, get_game_config, level_from_xp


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
    """user_id is the Clerk user id, stored as authId."""
    return await db.users.find_one({"authId": user_id})


def total_xp(user: dict, quest_type: str) -> int:
    return (user.get("progress", {}).get(quest_type) or {}).get("totalXp", 0)


async def user_out(db, user: dict) -> dict:
    config = await get_game_config(db)
    out = clean(user)
    # The public user id is the Clerk id; Mongo's _id stays internal.
    out["id"] = out.pop("authId", None) or out["id"]
    out.setdefault("settings", default_values(config["settings"]))
    out["progress"] = {
        quest_type: level_from_xp(total_xp(user, quest_type), config["levelXp"])
        for quest_type in get_args(QuestType)
    }
    return out
