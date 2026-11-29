"""Test setup: the API uses a fake in-memory database (mongomock),
so the tests never touch the real Atlas data."""
import os

os.environ.setdefault("MONGO_URI", "mongodb://test")

import mongomock  # noqa: E402
import pytest  # noqa: E402
from bson import ObjectId  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import get_db  # noqa: E402
from app.main import app  # noqa: E402

USER_ID = ObjectId()


class FakeCursor:
    def __init__(self, cursor):
        self.cursor = cursor

    def sort(self, *args):
        self.cursor = self.cursor.sort(*args)
        return self

    async def to_list(self):
        return list(self.cursor)


class FakeCollection:
    """mongomock is not async, so this wraps it with async methods."""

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
def client():
    db = mongomock.MongoClient()["tablequest"]
    db.users.insert_one({"_id": USER_ID, "companyId": "Linak-067", "name": "Test User"})
    db.quests.insert_many([
        make_quest("table-lat-stretch", 1, None),
        make_quest("chest-opener", 2, "table-lat-stretch"),
    ])
    app.dependency_overrides[get_db] = lambda: FakeDatabase(db)
    yield TestClient(app)
    app.dependency_overrides.clear()
