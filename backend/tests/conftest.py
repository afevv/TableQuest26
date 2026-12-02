import os

os.environ.setdefault("MONGO_URI", "mongodb://test")

import mongomock
import pytest
from bson import ObjectId
from fastapi.testclient import TestClient

from app.db import get_db
from app.gateway.auth import get_clerk_id
from app.main import app

USER_ID = ObjectId()
CLERK_ID = "user_test123"
GAME_CONFIG = {
    "levelXp": [100, 150, 200],
    "departments": ["Finance", "Engineering"],
    "desk": {"maxLevel": 2, "metersPerStep": 0.1},
    "race": {"goalMeters": 30},
    "paths": {
        "exercise": {"title": "From trees to desk", "levels": ["Branch Reacher", "Tree Climber"]},
        "social": {"title": "From pair to tribe", "levels": ["Quiet Observer"]},
    },
    "settings": {
        "alertMode": {"default": "both"},
        "steadyLight": {"default": True},
        "alertIntervalMin": {"default": 30, "min": 5, "max": 120},
        "workStart": {"default": "09:00"},
        "shiftHours": {"default": 8, "min": 1, "max": 12},
        "water": {
            "goalMl": {"default": 2500, "min": 500, "max": 5000},
            "perAlertMl": {"default": 350, "min": 100, "max": 1000},
            "glassSizeMl": {"default": 250, "min": 100, "max": 1000},
        },
    },
}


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

    async def replace_one(self, *args, **kwargs):
        return self.c.replace_one(*args, **kwargs)

    async def delete_one(self, *args):
        return self.c.delete_one(*args)


class FakeDatabase:
    def __init__(self, db):
        self.db = db

    def __getattr__(self, name):
        return FakeCollection(self.db[name])


def make_quest(quest_id, order, kind="exercise", xp=25):
    return {"_id": quest_id, "path": "exercise", "kind": kind, "label": quest_id,
            "duration": "2 min", "xpReward": xp, "order": order,
            "unit": {"id": "reach", "title": "Stage 1 · Reach", "emoji": "🌳", "order": 1},
            "active": True}


@pytest.fixture
def db():
    return mongomock.MongoClient()["tablequest"]


@pytest.fixture
def client(db):
    db.users.insert_one({"_id": USER_ID, "authId": CLERK_ID, "companyId": "Linak-067",
                         "name": "Test User", "role": "user"})
    db.gameConfig.insert_one({"_id": "default", **GAME_CONFIG})
    db.quests.insert_many([
        make_quest("table-lat-stretch", 1),
        make_quest("chest-opener", 2),
        make_quest("exercise-reach-trophy", 3, kind="trophy", xp=0),
    ])
    app.dependency_overrides[get_db] = lambda: FakeDatabase(db)
    app.dependency_overrides[get_clerk_id] = lambda: CLERK_ID
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def admin_client(client, db):
    db.users.update_one({"authId": CLERK_ID}, {"$set": {"role": "admin"}})
    return client
