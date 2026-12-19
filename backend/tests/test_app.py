"""Tests for new users, XP and levels, the admin password, desk distance, the report, the quest editor and input checks."""

import asyncio

from bson import ObjectId

from app.db import get_db
from app.main import app
from app.quests.progression import level_from_xp
from app.users.auth import get_clerk_id
from app.users.router import build_report
from tests.conftest import ADMIN_PASSWORD


def test_new_user_gets_factory_values(client):
    app.dependency_overrides[get_clerk_id] = lambda: "user_new"
    user = client.post("/login", json={"name": "Ana"}).json()
    assert user["name"] == "Ana"
    assert user["role"] == "user"
    assert user["settings"]["water"]["goalMl"] == 2500
    assert user["progress"]["exercise"]["totalXp"] == 0
    assert user["desk"] == {"traveled": 0}


def test_complete_quest_gives_xp(client):
    res = client.post("/me/quests/table-lat-stretch/complete", json={})
    assert res.json() == {"completedIds": ["table-lat-stretch"], "totalXp": 25,
                          "level": 1, "xp": 25, "needed": 100}


def test_quests_are_done_in_order(client):
    assert client.post("/me/quests/chest-opener/complete", json={}).status_code == 409
    client.post("/me/quests/table-lat-stretch/complete", json={})
    assert client.post("/me/quests/chest-opener/complete", json={}).status_code == 200


def test_level_up_keeps_leftover_xp():
    assert level_from_xp(130, [100, 150]) == {"totalXp": 130, "level": 2, "xp": 30, "needed": 150}


def test_right_admin_password_makes_you_admin(client):
    user = client.post("/admin/login", json={"password": ADMIN_PASSWORD}).json()
    assert user["role"] == "admin"
    assert user["adminMode"] is True
    assert client.get("/me").json()["role"] == "admin"


def test_wrong_admin_password_is_refused(client):
    assert client.post("/admin/login", json={"password": "wrong"}).status_code == 403
    assert client.get("/me").json()["role"] == "user"


def test_desk_movement_adds_distance(client, move_desk):
    move_desk(700, 1000)
    assert client.get("/me").json()["desk"]["traveled"] == 0.3


def test_report_statistics(client):
    client.post("/me/quests/table-lat-stretch/complete", json={})

    db = app.dependency_overrides[get_db]()
    report = asyncio.run(build_report(db))
    assert report["participationPercent"] == 100
    assert report["notMovingDesk"] == ["Test User"]
    assert {"quest": "chest-opener (exercise)", "users": 1} in report["stuckQuests"]


NEW_QUEST = {"path": "exercise", "unitId": "reach", "label": "Wall push-ups",
             "duration": "2 min", "xpReward": 30}


def test_new_quest_goes_before_the_trophy(client):
    client.post("/admin/login", json={"password": ADMIN_PASSWORD})
    units = client.post("/admin/quests", json=NEW_QUEST).json()
    ids = [node["id"] for node in units[0]["nodes"]]
    assert ids[:2] == ["table-lat-stretch", "chest-opener"]
    assert ids[-1] == "reach-trophy"
    assert units[0]["nodes"][2]["label"] == "Wall push-ups"


def test_only_admins_can_edit_quests(client):
    assert client.post("/admin/quests", json=NEW_QUEST).status_code == 403


def test_admin_can_add_a_stop(client):
    client.post("/admin/login", json={"password": ADMIN_PASSWORD})
    stop = {"id": "moon", "name": "Moon mission", "distance": 100}
    assert client.post("/admin/milestones", json=stop).json() == [stop]
    assert client.get("/config").json()["milestones"] == [stop]


REMINDER = {"time": "09:00", "text": "Take your pill"}


def test_unknown_reminder_returns_404(client):
    assert client.put("/me/reminders/not-an-id", json=REMINDER).status_code == 404
    assert client.put(f"/me/reminders/{ObjectId()}", json=REMINDER).status_code == 404


def test_invalid_values_are_refused(client):
    assert client.post("/me/reminders", json={"time": "banana", "text": "x"}).status_code == 422
    settings = client.get("/me").json()["settings"]
    settings["water"]["goalMl"] = 0
    assert client.put("/me/settings", json=settings).status_code == 422
    settings["water"]["goalMl"] = 2500
    settings["workStart"] = "banana"
    assert client.put("/me/settings", json=settings).status_code == 422
