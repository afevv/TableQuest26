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
# A small game config for tests, so they don't depend on the real one in the database.
GAME_CONFIG = {
    "levelXp": [100, 150, 200],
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


def make_quest(slug, order, prerequisite):
    return {"slug": slug, "type": "exercise", "kind": "exercise", "title": slug,
            "xpReward": 25, "order": order, "prerequisiteSlug": prerequisite,
            "unit": {"id": "unit-1", "title": "Unit 1", "order": 1}, "active": True}


@pytest.fixture
def db():
    return mongomock.MongoClient()["tablequest"]


@pytest.fixture
def client(db):
    db.users.insert_one({"_id": USER_ID, "authId": CLERK_ID, "companyId": "Linak-067",
                         "name": "Test User", "role": "user"})
    db.gameConfig.insert_one({"_id": "default", **GAME_CONFIG})
    db.quests.insert_many([
        make_quest("table-lat-stretch", 1, None),
        make_quest("chest-opener", 2, "table-lat-stretch"),
    ])
    app.dependency_overrides[get_db] = lambda: FakeDatabase(db)
    app.dependency_overrides[get_clerk_id] = lambda: CLERK_ID
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def admin_client(client, db):
    """The same client, with the test user made an admin."""
    db.users.update_one({"authId": CLERK_ID}, {"$set": {"role": "admin"}})
    return client
