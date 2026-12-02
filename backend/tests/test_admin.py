from tests.conftest import CLERK_ID

USER = CLERK_ID
NEW_QUEST = {"slug": "neck-roll", "type": "exercise", "kind": "exercise", "title": "Neck roll",
             "xpReward": 10, "order": 3,
             "unit": {"id": "unit-1", "title": "Unit 1", "order": 1}}


def test_plain_user_is_refused(client):
    assert client.get("/admin/users").status_code == 403
    assert client.put("/admin/config", json={}).status_code == 403


def test_list_users(admin_client):
    res = admin_client.get("/admin/users")
    assert res.status_code == 200
    assert [u["companyId"] for u in res.json()] == ["Linak-067"]


def test_set_role(admin_client):
    res = admin_client.put(f"/admin/users/{USER}/role", json={"role": "user"})
    assert res.json()["role"] == "user"
    assert admin_client.get("/users/me").json()["role"] == "user"


def test_delete_user(admin_client, db):
    assert admin_client.delete(f"/admin/users/{USER}").status_code == 204
    assert db.users.count_documents({}) == 0


def test_create_update_deactivate_quest(admin_client):
    assert admin_client.post("/admin/quests", json=NEW_QUEST).status_code == 201
    assert admin_client.post("/admin/quests", json=NEW_QUEST).status_code == 409

    res = admin_client.put("/admin/quests/neck-roll", json={**NEW_QUEST, "xpReward": 50})
    assert res.json()["xpReward"] == 50

    assert admin_client.delete("/admin/quests/neck-roll").status_code == 204
    slugs = [q["slug"] for u in admin_client.get("/quests?type=exercise").json()["units"]
             for q in u["quests"]]
    assert "neck-roll" not in slugs


def test_replace_config(admin_client):
    config = admin_client.get("/config").json()
    config["levelXp"] = [1, 2, 3]
    assert admin_client.put("/admin/config", json=config).status_code == 200
    assert admin_client.get("/config").json()["levelXp"] == [1, 2, 3]
