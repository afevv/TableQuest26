"""Tests for reminders, the department race and the exercise path."""

REMINDER = {"time": "09:00", "text": "Take your pill"}


def test_reminder_add_edit_delete(client):
    reminder = client.post("/me/reminders", json=REMINDER).json()
    url = f"/me/reminders/{reminder['id']}"
    edited = client.put(url, json={"time": "10:30", "text": "Call mum"}).json()
    assert edited == {"id": reminder["id"], "time": "10:30", "text": "Call mum", "enabled": True}
    assert client.get("/me").json()["reminders"] == [edited]
    assert client.delete(url).status_code == 204
    assert client.get("/me").json()["reminders"] == []


def test_department_race(client, move_desk):
    assert client.put("/me/department", json={"department": "Banana"}).status_code == 400
    user = client.put("/me/department", json={"department": "Engineering"}).json()
    assert user["department"] == "Engineering"
    move_desk(700, 800, 700)
    race = client.get("/race").json()
    assert race["goalMeters"] == 30
    assert race["departments"][0] == {"name": "Engineering", "members": 1, "meters": 0.2, "metersPerMember": 0.2}


def test_exercise_path(client):
    path = client.get("/paths/exercise").json()
    assert path["title"] == "From trees to desk"
    ids = [node["id"] for node in path["units"][0]["nodes"]]
    assert ids == ["table-lat-stretch", "chest-opener", "reach-trophy"]
