from app.gateway.auth import get_clerk_id
from app.main import app
from tests.conftest import CLERK_ID

USER = CLERK_ID


def test_login_existing_user(client):
    res = client.post("/login")
    assert res.status_code == 200
    assert res.json()["id"] == USER
    assert res.json()["companyId"] == "Linak-067"


def test_login_creates_new_user_as_plain_user(client, db):
    app.dependency_overrides[get_clerk_id] = lambda: "user_new456"
    res = client.post("/login", json={"name": "Ana", "avatarUrl": "https://img/ana.png"})
    assert res.json()["id"] == "user_new456"
    assert res.json()["name"] == "Ana"
    assert res.json()["avatarUrl"] == "https://img/ana.png"
    assert res.json()["settings"]["water"]["goalMl"] == 2500
    assert res.json()["role"] == "user"
    client.post("/login", json={"name": "Ana"})
    assert db.users.count_documents({}) == 2


def test_login_without_token_is_refused(client):
    app.dependency_overrides.pop(get_clerk_id)
    assert client.post("/login").status_code == 401
    assert client.get("/me").status_code == 401


def test_me_before_login_is_not_found(client):
    app.dependency_overrides[get_clerk_id] = lambda: "user_unknown"
    assert client.get("/me").status_code == 404


def test_get_me(client):
    res = client.get("/me")
    assert res.status_code == 200
    assert res.json()["id"] == USER
    assert res.json()["department"] is None


def test_set_and_leave_department(client):
    res = client.put("/me/department", json={"department": "Engineering"})
    assert res.json()["department"] == "Engineering"
    assert client.get("/me").json()["department"] == "Engineering"

    client.put("/me/department", json={"department": None})
    assert client.get("/me").json()["department"] is None


def test_unknown_department_is_refused(client):
    assert client.put("/me/department", json={"department": "Marketing"}).status_code == 422


def test_save_settings(client):
    settings = client.get("/me").json()["settings"]
    settings["alertIntervalMin"] = 60
    settings["water"]["goalMl"] = 3000
    assert client.put("/me/settings", json=settings).status_code == 200
    assert client.get("/me").json()["settings"] == settings


def test_reminders(client):
    res = client.post("/me/reminders", json={"time": "10:30", "text": "Stretch"})
    assert res.status_code == 201
    reminder = res.json()
    assert reminder["enabled"] is True
    assert client.get("/me").json()["reminders"] == [reminder]

    res = client.put(f"/me/reminders/{reminder['id']}",
                     json={"time": "10:30", "text": "Stretch", "enabled": False})
    assert res.json()["enabled"] is False
    assert client.get("/me").json()["reminders"][0]["enabled"] is False

    assert client.delete(f"/me/reminders/{reminder['id']}").status_code == 204
    assert client.get("/me").json()["reminders"] == []


def test_unknown_reminder_is_not_found(client):
    body = {"time": "10:30", "text": "Stretch"}
    assert client.put("/me/reminders/not-an-id", json=body).status_code == 404
    assert client.put("/me/reminders/0123456789abcdef01234567", json=body).status_code == 404


def test_get_path_uses_frontend_names(client):
    res = client.get("/paths/exercise")
    assert res.status_code == 200
    path = res.json()
    assert path["kind"] == "exercise"
    assert path["title"] == "From trees to desk"
    assert path["levels"] == ["Branch Reacher", "Tree Climber"]
    [unit] = path["units"]
    assert unit == {**unit, "id": "reach", "title": "Stage 1 · Reach", "emoji": "🌳"}
    assert [n["id"] for n in unit["nodes"]] == [
        "table-lat-stretch", "chest-opener", "exercise-reach-trophy"]
    assert unit["nodes"][0] == {
        "id": "table-lat-stretch", "kind": "exercise", "label": "table-lat-stretch",
        "description": "", "alternative": None, "guideSteps": [], "muscleWiki": None,
        "duration": "2 min", "xpReward": 25,
    }


def test_complete_quest_gives_xp(client):
    res = client.post("/me/quests/table-lat-stretch/complete")
    assert res.status_code == 200
    assert res.json() == {"completedIds": ["table-lat-stretch"], "totalXp": 25,
                          "level": 1, "xp": 25, "needed": 100}


def test_progress_is_part_of_me(client):
    client.post("/me/quests/table-lat-stretch/complete")
    progress = client.get("/me").json()["progress"]
    assert progress["exercise"]["completedIds"] == ["table-lat-stretch"]
    assert progress["exercise"]["totalXp"] == 25
    assert progress["social"]["completedIds"] == []


def test_quests_are_done_in_order(client):
    assert client.post("/me/quests/chest-opener/complete").status_code == 409
    client.post("/me/quests/table-lat-stretch/complete")
    assert client.post("/me/quests/table-lat-stretch/complete").status_code == 409
    assert client.post("/me/quests/chest-opener/complete").status_code == 200


def test_trophy_gives_no_xp(client):
    client.post("/me/quests/table-lat-stretch/complete")
    client.post("/me/quests/chest-opener/complete")
    res = client.post("/me/quests/exercise-reach-trophy/complete")
    assert res.json()["totalXp"] == 50


def test_unknown_quest_is_not_found(client):
    assert client.post("/me/quests/nope/complete").status_code == 404
