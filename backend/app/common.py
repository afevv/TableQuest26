"""Small helpers shared by all services."""
from datetime import datetime
from zoneinfo import ZoneInfo

from bson import ObjectId
from fastapi import HTTPException

from app.config import get_settings

TIME_PATTERN = r"^([01]\d|2[0-3]):[0-5]\d$"  # "HH:MM", 24h


def to_object_id(value: str, what: str = "id") -> ObjectId:
    """Turn a text id from the URL into a MongoDB ObjectId, or answer 400."""
    if not ObjectId.is_valid(value):
        raise HTTPException(status_code=400, detail=f"Invalid {what}: {value}")
    return ObjectId(value)


def clean(value):
    """Make a MongoDB document safe to send as JSON:
    ObjectId -> str and "_id" -> "id" (also inside lists and sub-documents)."""
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, list):
        return [clean(v) for v in value]
    if isinstance(value, dict):
        return {("id" if k == "_id" else k): clean(v) for k, v in value.items()}
    return value


def now() -> datetime:
    return datetime.now(ZoneInfo(get_settings().timezone))


def work_day() -> str:
    """Today's date as "YYYY-MM-DD" in the office time zone."""
    return now().date().isoformat()


async def get_user_or_404(db, user_id: str) -> dict:
    user = await db.users.find_one({"_id": to_object_id(user_id, "user id")})
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user
