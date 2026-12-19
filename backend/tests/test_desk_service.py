"""Tests for the desk service: reading desks, bad keys, unknown desks and heights out of range."""

import asyncio
from types import SimpleNamespace

import httpx
import pytest
from fastapi import HTTPException

from app.desk import service
from app.quests.models import CompleteRequest
from app.quests.router import verify_desk_quest


class FakeClient:
    def __init__(self, response=None, error=None):
        self.response = response
        self.error = error
        self.requests = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return None

    async def request(self, method, url, json=None):
        self.requests.append((method, url, json))
        if self.error:
            raise self.error
        return self.response


def settings(**changes):
    values = {
        "desk_api_url": "http://simulator",
        "desk_api_key": "valid-key",
        "desk_timeout_seconds": 1.0,
        "desk_min_position_mm": 680,
        "desk_max_position_mm": 1320,
        "desk_id": "desk-1",
    }
    values.update(changes)
    return SimpleNamespace(**values)


def test_service_reads_ids_and_position(monkeypatch):
    clients = []

    def make_client(**kwargs):
        client = FakeClient(httpx.Response(200, json=["desk-1"]))
        clients.append(client)
        return client

    monkeypatch.setattr(service, "get_settings", lambda: settings())
    monkeypatch.setattr(service.httpx, "AsyncClient", make_client)
    desk_service = service.DeskService()

    assert asyncio.run(desk_service.list_desks()) == ["desk-1"]
    assert clients[0].requests[0][1].endswith("/api/v2/valid-key/desks")


def test_service_rejects_bad_key_and_connection_failure(monkeypatch):
    monkeypatch.setattr(service, "get_settings", lambda: settings())
    monkeypatch.setattr(
        service.httpx,
        "AsyncClient",
        lambda **kwargs: FakeClient(httpx.Response(401, json={"error": "Unauthorized"})),
    )
    with pytest.raises(service.DeskServiceError, match="rejected"):
        asyncio.run(service.DeskService().list_desks())

    monkeypatch.setattr(
        service.httpx,
        "AsyncClient",
        lambda **kwargs: FakeClient(error=httpx.ConnectError("offline")),
    )
    with pytest.raises(service.DeskServiceError, match="unavailable"):
        asyncio.run(service.DeskService().list_desks())


def test_service_rejects_unknown_desk_and_invalid_position(monkeypatch):
    monkeypatch.setattr(service, "get_settings", lambda: settings())
    monkeypatch.setattr(
        service.httpx,
        "AsyncClient",
        lambda **kwargs: FakeClient(httpx.Response(404, json={"error": "Desk not found"})),
    )
    with pytest.raises(service.DeskServiceError, match="Desk not found"):
        asyncio.run(service.DeskService().get_desk("unknown"))
    with pytest.raises(service.DeskServiceError, match="outside"):
        asyncio.run(service.DeskService().set_position("desk-1", 500))


def test_api_key_is_required(monkeypatch):
    monkeypatch.setattr(service, "get_settings", lambda: settings(desk_api_key=""))
    with pytest.raises(service.DeskServiceError, match="API key"):
        service.DeskService()


def test_desk_quest_requires_enough_lowering(monkeypatch):
    class FakeDeskService:
        async def get_position(self, desk_id):
            return 800

    monkeypatch.setattr("app.quests.router.get_settings", lambda: settings(desk_id="desk-1"))
    monkeypatch.setattr("app.quests.router.get_desk_service", lambda: FakeDeskService())
    quest = {"deskPositionDropMm": 100}
    user = {"deskId": "desk-1"}

    asyncio.run(verify_desk_quest(quest, user, CompleteRequest(deskStartPositionMm=950)))
    with pytest.raises(HTTPException) as error:
        asyncio.run(verify_desk_quest(quest, user, CompleteRequest(deskStartPositionMm=850)))
    assert error.value.detail == "Desk was not lowered enough"
