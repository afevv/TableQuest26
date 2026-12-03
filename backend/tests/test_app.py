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
