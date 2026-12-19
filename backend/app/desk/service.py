"""Talks to the desk API (the simulator or a real LINAK desk), records desk movement
and works out the department race."""

from typing import Any

import httpx

from app.common import now
from app.config import get_settings


class DeskServiceError(Exception):
    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail


# Desk movement and the department race
async def record_simulator_movement(db, user: dict, desk_id: str, position_mm: float) -> float:
    previous_desk_id = user.get("simulatorDeskId")
    previous_position = user.get("simulatorPositionMm")

    meters = 0
    if previous_desk_id == desk_id and previous_position is not None:
        meters = round(abs(position_mm - previous_position) / 1000, 3)

    if meters > 0 and user.get("department"):
        await db.deskMoves.insert_one({
            "userId": user["_id"],
            "department": user["department"],
            "deskId": desk_id,
            "meters": meters,
            "day": now().date().isoformat(),
            "recordedAt": now(),
            "source": "simulator",
        })

    await db.users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {"simulatorDeskId": desk_id, "simulatorPositionMm": position_mm},
            "$inc": {"desk.traveled": meters},
        },
    )
    return meters


async def department_race(db, departments: list[str]) -> list[dict]:
    """Meters moved this month per department, ranked by meters per member
    so big departments don't always win."""
    month_start = now().date().replace(day=1).isoformat()
    moves = await db.deskMoves.find({"day": {"$gte": month_start}}).to_list()
    users = await db.users.find({"department": {"$ne": None}}).to_list()

    scores = []
    for name in departments:
        members = len([user for user in users if user["department"] == name])
        meters = sum(move["meters"] for move in moves if move["department"] == name)
        scores.append({
            "name": name,
            "members": members,
            "meters": round(meters, 3),
            "metersPerMember": round(meters / members, 3) if members else 0,
        })
    scores.sort(key=lambda score: score["metersPerMember"], reverse=True)
    return scores


# Desk API client
class DeskService:
    def __init__(self):
        settings = get_settings()
        if not settings.desk_api_key:
            raise DeskServiceError(503, "Desk API key is not configured")
        self.base_url = settings.desk_api_url.rstrip("/")
        self.api_key = settings.desk_api_key
        self.timeout = settings.desk_timeout_seconds

    def _url(self, desk_id: str | None = None, category: str | None = None) -> str:
        url = f"{self.base_url}/api/v2/{self.api_key}/desks"
        if desk_id:
            url += f"/{desk_id}"
        if category:
            url += f"/{category}"
        return url

    async def request(self, method: str, desk_id: str | None = None,
                      category: str | None = None, json: dict | None = None) -> Any:
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.request(method, self._url(desk_id, category), json=json)
        except httpx.RequestError as error:
            raise DeskServiceError(503, f"Desk service unavailable: {error}") from error

        if response.status_code == 401:
            raise DeskServiceError(502, "Desk service rejected the API key")
        if response.status_code == 404:
            raise DeskServiceError(404, "Desk not found")
        if response.status_code >= 400:
            raise DeskServiceError(502, "Desk service returned an error")

        try:
            return response.json()
        except ValueError as error:
            raise DeskServiceError(502, "Desk service returned invalid JSON") from error

    async def list_desks(self) -> list[str]:
        desks = await self.request("GET")
        if not isinstance(desks, list) or not all(isinstance(desk, str) for desk in desks):
            raise DeskServiceError(502, "Desk service returned an invalid desk list")
        return desks

    async def get_desk(self, desk_id: str) -> dict:
        desk = await self.request("GET", desk_id)
        if not isinstance(desk, dict) or not isinstance(desk.get("state"), dict):
            raise DeskServiceError(502, "Desk service returned invalid desk data")
        if not isinstance(desk["state"].get("position_mm"), (int, float)):
            raise DeskServiceError(502, "Desk service returned invalid position data")
        return desk

    async def get_position(self, desk_id: str) -> float:
        desk = await self.get_desk(desk_id)
        return desk["state"]["position_mm"]

    async def set_position(self, desk_id: str, position_mm: int) -> dict:
        settings = get_settings()
        if not settings.desk_min_position_mm <= position_mm <= settings.desk_max_position_mm:
            raise DeskServiceError(400, "Desk position is outside the permitted range")
        return await self.request("PUT", desk_id, "state", {"position_mm": position_mm})

    async def set_anti_collision(self, desk_id: str, enabled: bool) -> dict:
        return await self.request("PUT", desk_id, "state", {"anti_collision_enabled": enabled})

    async def set_control_mode(self, desk_id: str, mode: str) -> dict:
        return await self.request("PUT", desk_id, "state", {"control_mode": mode})


def get_desk_service() -> DeskService:
    return DeskService()
