"""Test setup: a fake in-memory database with one user, a few quests and the game settings."""

import os

os.environ.setdefault("MONGO_URI", "mongodb://test")
os.environ.setdefault("CLERK_ISSUER", "https://clerk.test")

import mongomock
import pytest
from fastapi.testclient import TestClient

from app.common import hash_password
from app.db import get_db
from app.users.auth import get_clerk_id, new_user
from app.main import app

CLERK_ID = "user_test123"
ADMIN_PASSWORD = "test-password"
GAME_CONFIG = {
    "adminPasswordHash": hash_password(ADMIN_PASSWORD),
    "levelXp": [100, 150, 200],
    "paths": {
        "exercise": {
            "title": "From trees to desk",
            "levels": ["Branch Reacher", "Tree Climber", "First Stander", "Upright Walker",
                       "Forager", "Skilled Gatherer", "Trail Roamer", "Endurance Walker",
                       "Active Adapter", "TableQuest Legend"],
        },
        "social": {
            "title": "From pair to tribe",
            "levels": ["Quiet Observer", "Friendly Neighbor", "Bond Builder", "Trusted Friend",
                       "Generous Sharer", "Trusted Helper", "Campfire Storyteller",
                       "Circle Gatherer", "Tribe Builder", "TableQuest Legend"],
        },
    },
    "departments": ["Finance", "HR", "Engineering", "Logistics"],
    "race": {"goalMeters": 30},
    "settings": {
        "alertMode": {"default": "both"},
        "steadyLight": {"default": True},
        "alertIntervalMin": {"default": 30},
        "workStart": {"default": "09:00"},
        "shiftHours": {"default": 8},
        "water": {
            "goalMl": {"default": 2500},
            "perAlertMl": {"default": 350},
            "glassSizeMl": {"default": 250},
        },
    },
}


# Fake MongoDB
class FakeCursor:
    def __init__(self, cursor):
        self.cursor = cursor

    def sort(self, *args):
        self.cursor = self.cursor.sort(*args)
        return self

    async def to_list(self):
        return list(self.cursor)


class FakeCollection:
    def __init__(self, collection):
        self.c = collection

    def find(self, *args):
        return FakeCursor(self.c.find(*args))

    async def find_one(self, *args):
        return self.c.find_one(*args)

    async def insert_one(self, doc):
        return self.c.insert_one(doc)

    async def update_one(self, *args):
        return self.c.update_one(*args)

    async def find_one_and_update(self, *args, **kwargs):
        return self.c.find_one_and_update(*args, **kwargs)


class FakeDatabase:
    def __init__(self, db):
        self.db = db

    def __getattr__(self, name):
        return FakeCollection(self.db[name])


# Test data
def make_quest(quest_id, order, kind="exercise", path="exercise"):
    return {"_id": quest_id, "path": path, "kind": kind, "label": quest_id,
            "xpReward": 25, "order": order, "active": True,
            "unit": {"id": "reach", "title": "Reach", "order": 1}}


@pytest.fixture
def client():
    db = mongomock.MongoClient()["tablequest"]
    db.users.insert_one(new_user(CLERK_ID, "Test User", None, GAME_CONFIG))
    db.gameConfig.insert_one({"_id": "default", **GAME_CONFIG})
    db.quests.insert_many([
        make_quest("table-lat-stretch", 1),
        make_quest("chest-opener", 2),
        make_quest("reach-trophy", 3, kind="trophy"),
        make_quest("say-hello", 1, kind="social", path="social"),
    ])
    app.dependency_overrides[get_db] = lambda: FakeDatabase(db)
    app.dependency_overrides[get_clerk_id] = lambda: CLERK_ID
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def move_desk(client, monkeypatch):
    """Moves the test user's desk through the given heights in mm, like the website does."""
    def move(*heights):
        positions = iter(heights)

        class FakeDeskService:
            async def list_desks(self):
                return ["desk-1"]

            async def get_desk(self, desk_id):
                return {"state": {"position_mm": next(positions)}}

        monkeypatch.setattr("app.desk.router.get_desk_service", lambda: FakeDeskService())
        client.put("/me/desk-assignment", json={"deskId": "desk-1"})
        for _ in heights:
            client.get("/me/desk")

    return move
