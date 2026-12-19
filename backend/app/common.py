"""Small helpers shared by the routes: JSON conversion, password hashing, the current time and the user response."""

import hashlib
from datetime import datetime
from zoneinfo import ZoneInfo

from bson import ObjectId

from app.config import get_settings
from app.quests.progression import PATHS, path_progress


def to_json(value):
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, list):
        return [to_json(v) for v in value]
    if isinstance(value, dict):
        return {("id" if k == "_id" else k): to_json(v) for k, v in value.items()}
    return value


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def now() -> datetime:
    return datetime.now(ZoneInfo(get_settings().timezone))


async def find_user(db, user_id: str) -> dict:
    return await db.users.find_one({"authId": user_id})


async def user_response(db, user: dict) -> dict:
    response = to_json(user)
    response["id"] = user["authId"]
    response["progress"] = {}
    for path in PATHS:
        response["progress"][path] = await path_progress(db, user, path)
    return response
