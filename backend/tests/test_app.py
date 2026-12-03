from app.main import app
from app.quests.progression import level_from_xp
from app.Users.auth import get_clerk_id
from tests.conftest import ADMIN_PASSWORD


def test_new_user_gets_factory_values(client):
    app.dependency_overrides[get_clerk_id] = lambda: "user_new"
    user = client.post("/login", json={"name": "Ana"}).json()
    assert user["name"] == "Ana"
    assert user["role"] == "user"
    assert user["settings"]["water"]["goalMl"] == 2500
    assert user["progress"]["exercise"]["totalXp"] == 0
    assert user["desk"] == {"level": 0, "lastMovement": None, "traveled": 0}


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


def test_admin_can_turn_admin_mode_off(client):
    client.post("/admin/login", json={"password": ADMIN_PASSWORD})
    client.put("/me/admin-mode", json={"adminMode": False})
    assert client.get("/me").json()["adminMode"] is False


def test_only_admins_can_change_admin_mode(client):
    assert client.put("/me/admin-mode", json={"adminMode": True}).status_code == 403


def test_config_hides_admin_password(client):
    assert "adminPasswordHash" not in client.get("/config").json()


def test_move_desk_adds_distance(client):
    client.post("/me/desk/move", json={"direction": "up"})
    res = client.post("/me/desk/move", json={"direction": "down"})
    assert res.json() == {"level": 0, "lastMovement": "down", "traveled": 0.2}


def become_admin(client):
    client.post("/admin/login", json={"password": ADMIN_PASSWORD})


def quest_ids(units):
    return [node["id"] for node in units[0]["nodes"]]


NEW_QUEST = {"path": "exercise", "unitId": "reach", "label": "Wall push-ups",
             "duration": "2 min", "xpReward": 30}


def test_new_quest_goes_before_the_trophy(client):
    become_admin(client)
    units = client.post("/admin/quests", json=NEW_QUEST).json()
    ids = quest_ids(units)
    assert ids[:2] == ["table-lat-stretch", "chest-opener"]
    assert ids[-1] == "reach-trophy"
    assert units[0]["nodes"][2]["label"] == "Wall push-ups"


def test_edit_quest(client):
    become_admin(client)
    changes = {"label": "Big stretch", "duration": "3 min", "xpReward": 40}
    units = client.put("/admin/quests/chest-opener", json=changes).json()
    assert units[0]["nodes"][1]["label"] == "Big stretch"
    assert units[0]["nodes"][1]["xpReward"] == 40


def test_hidden_quest_leaves_the_path(client):
    become_admin(client)
    client.put("/admin/quests/chest-opener/active", json={"active": False})
    assert "chest-opener" not in quest_ids(client.get("/paths/exercise").json()["units"])
    assert "chest-opener" in quest_ids(client.get("/admin/quests/exercise").json())


def test_move_quest_down(client):
    become_admin(client)
    units = client.post("/admin/quests/table-lat-stretch/move", json={"direction": "down"}).json()
    assert quest_ids(units) == ["chest-opener", "table-lat-stretch", "reach-trophy"]
    assert client.post("/admin/quests/reach-trophy/move", json={"direction": "up"}).status_code == 400


def test_set_levels(client):
    become_admin(client)
    levels = {"names": ["A", "B", "C", "D"], "levelXp": [10, 20, 30]}
    assert client.put("/admin/levels/exercise", json=levels).status_code == 200
    assert client.get("/config").json()["levelXp"] == [10, 20, 30]
    assert client.get("/paths/exercise").json()["levels"] == ["A", "B", "C", "D"]
    wrong = {"names": ["A", "B"], "levelXp": [10, 20, 30]}
    assert client.put("/admin/levels/exercise", json=wrong).status_code == 400


def test_only_admins_can_edit_quests(client):
    assert client.post("/admin/quests", json=NEW_QUEST).status_code == 403
    assert client.put("/admin/quests/chest-opener/active", json={"active": False}).status_code == 403
