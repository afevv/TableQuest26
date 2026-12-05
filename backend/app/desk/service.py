from typing import Any

import httpx

from app.config import get_settings


class DeskServiceError(Exception):
    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail


class DeskService:
    def __init__(self):
        settings = get_settings()
        if settings.desk_provider not in {"simulator", "linak"}:
            raise DeskServiceError(500, "Unsupported desk provider")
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


def get_desk_service() -> DeskService:
    return DeskService()
