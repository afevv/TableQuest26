from tests.conftest import CLERK_ID

USER = CLERK_ID
NEW_QUEST = {"id": "neck-roll", "path": "exercise", "kind": "exercise", "label": "Neck roll",
             "duration": "1 min", "xpReward": 10, "order": 4,
             "unit": {"id": "reach", "title": "Stage 1 · Reach", "order": 1}}
QUEST_UPDATE = {k: v for k, v in NEW_QUEST.items() if k != "id"}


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

    ids = [n["id"] for u in admin_client.get("/paths/exercise").json()["units"]
           for n in u["nodes"]]
    assert "neck-roll" in ids

    res = admin_client.put("/admin/quests/neck-roll", json={**QUEST_UPDATE, "xpReward": 50})
    assert res.json()["xpReward"] == 50
    assert admin_client.put("/admin/quests/nope", json=QUEST_UPDATE).status_code == 404

    assert admin_client.delete("/admin/quests/neck-roll").status_code == 204
    ids = [n["id"] for u in admin_client.get("/paths/exercise").json()["units"]
           for n in u["nodes"]]
    assert "neck-roll" not in ids


def test_replace_config(admin_client):
    config = admin_client.get("/config").json()
    config["levelXp"] = [1, 2, 3]
    assert admin_client.put("/admin/config", json=config).status_code == 200
    assert admin_client.get("/config").json()["levelXp"] == [1, 2, 3]
