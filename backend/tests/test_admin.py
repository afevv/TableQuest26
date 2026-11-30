from tests.conftest import USER_ID

USER = str(USER_ID)
NEW_QUEST = {"slug": "neck-roll", "type": "exercise", "kind": "exercise", "title": "Neck roll",
             "xpReward": 10, "order": 3,
             "unit": {"id": "unit-1", "title": "Unit 1", "order": 1}}


def test_list_users(client):
    res = client.get("/admin/users")
    assert res.status_code == 200
    assert [u["companyId"] for u in res.json()] == ["Linak-067"]


def test_set_role(client):
    res = client.put(f"/admin/users/{USER}/role", json={"role": "admin"})
    assert res.json()["role"] == "admin"
    assert client.get(f"/users/{USER}").json()["role"] == "admin"


def test_delete_user(client):
    assert client.delete(f"/admin/users/{USER}").status_code == 204
    assert client.get("/admin/users").json() == []


def test_create_update_deactivate_quest(client):
    assert client.post("/admin/quests", json=NEW_QUEST).status_code == 201
    assert client.post("/admin/quests", json=NEW_QUEST).status_code == 409

    res = client.put("/admin/quests/neck-roll", json={**NEW_QUEST, "xpReward": 50})
    assert res.json()["xpReward"] == 50

    assert client.delete("/admin/quests/neck-roll").status_code == 204
    slugs = [q["slug"] for u in client.get("/quests?type=exercise").json()["units"]
             for q in u["quests"]]
    assert "neck-roll" not in slugs


def test_replace_config(client):
    config = client.get("/config").json()
    config["levelXp"] = [1, 2, 3]
    assert client.put("/admin/config", json=config).json()["levelXp"] == [1, 2, 3]
