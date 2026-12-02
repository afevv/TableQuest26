from bson import ObjectId

from app.common import now
from tests.conftest import USER_ID


def test_desk_starts_at_bottom(client):
    assert client.get("/me").json()["desk"] == {"level": 0, "lastMovement": None, "traveled": 0}


def test_move_desk_adds_distance(client):
    res = client.post("/me/desk/move", json={"direction": "up"})
    assert res.json() == {"level": 1, "lastMovement": "up", "traveled": 0.1}
    res = client.post("/me/desk/move", json={"direction": "down"})
    assert res.json() == {"level": 0, "lastMovement": "down", "traveled": 0.2}
    assert client.get("/me").json()["desk"]["traveled"] == 0.2


def test_race_counts_this_month_by_department(client, db):
    client.put("/me/department", json={"department": "Engineering"})
    colleague = ObjectId()
    db.users.insert_one({"_id": colleague, "authId": "user_colleague", "name": "Ana",
                         "department": "Engineering"})
    db.deskMoves.insert_one({"userId": colleague, "department": "Engineering",
                             "meters": 0.5, "day": now().date().isoformat()})
    db.deskMoves.insert_one({"userId": USER_ID, "department": "Engineering",
                             "meters": 9, "day": "2000-01-01"})
    client.post("/me/desk/move", json={"direction": "up"})

    race = client.get("/race").json()
    assert race["goalMeters"] == 30
    assert race["departments"] == [{"name": "Engineering", "meters": 0.6},
                                   {"name": "Finance", "meters": 0}]
    assert race["members"] == [{"id": "user_colleague", "name": "Ana", "meters": 0.5},
                               {"id": "user_test123", "name": "Test User", "meters": 0.1}]


def test_member_meters_stay_in_their_department(client):
    client.put("/me/department", json={"department": "Engineering"})
    client.post("/me/desk/move", json={"direction": "up"})
    client.put("/me/department", json={"department": "Finance"})
    assert client.get("/race").json()["members"][0]["meters"] == 0

    client.post("/me/desk/move", json={"direction": "down"})
    client.put("/me/department", json={"department": "Engineering"})
    assert client.get("/race").json()["members"][0]["meters"] == 0.1


def test_race_without_department_has_no_members(client):
    client.post("/me/desk/move", json={"direction": "up"})
    race = client.get("/race").json()
    assert race["members"] == []
    assert all(d["meters"] == 0 for d in race["departments"])
