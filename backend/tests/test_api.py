from app.gateway.auth import get_clerk_id
from app.main import app
from tests.conftest import CLERK_ID

USER = CLERK_ID


def test_login_existing_user(client):
    res = client.post("/auth/login")
    assert res.status_code == 200
    assert res.json()["id"] == USER
    assert res.json()["companyId"] == "Linak-067"


def test_login_creates_new_user_as_plain_user(client, db):
    app.dependency_overrides[get_clerk_id] = lambda: "user_new456"
    res = client.post("/auth/login", json={"name": "Ana"})
    assert res.json()["id"] == "user_new456"
    assert res.json()["name"] == "Ana"
    assert res.json()["role"] == "user"
    # Logging in again returns the same user instead of creating another one.
    client.post("/auth/login", json={"name": "Ana"})
    assert db.users.count_documents({}) == 2


def test_login_without_token_is_refused(client):
    app.dependency_overrides.pop(get_clerk_id)
    assert client.post("/auth/login").status_code == 401
    assert client.get("/users/me").status_code == 401


def test_me_before_login_is_not_found(client):
    app.dependency_overrides[get_clerk_id] = lambda: "user_unknown"
    assert client.get("/users/me").status_code == 404


def test_get_me(client):
    res = client.get("/users/me")
    assert res.status_code == 200
    assert res.json()["id"] == USER
    assert res.json()["department"] is None


def test_set_and_leave_department(client):
    res = client.put("/users/me/department", json={"department": "Engineering"})
    assert res.json()["department"] == "Engineering"
    assert client.get("/users/me").json()["department"] == "Engineering"

    client.put("/users/me/department", json={"department": None})
    assert client.get("/users/me").json()["department"] is None


def test_complete_quest_gives_xp(client):
    res = client.post("/users/me/quests/table-lat-stretch/complete")
    assert res.status_code == 200
    assert res.json()["xpAwarded"] == 25
    assert res.json()["level"]["totalXp"] == 25


def test_locked_quest_is_refused(client):
    res = client.post("/users/me/quests/chest-opener/complete")
    assert res.status_code == 409
