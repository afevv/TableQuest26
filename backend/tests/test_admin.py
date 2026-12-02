def test_plain_user_cannot_add_xp(client):
    assert client.post("/admin/xp", json={"path": "exercise", "amount": 25}).status_code == 403


def test_admin_adds_xp_to_themself(admin_client):
    admin_client.post("/me/quests/table-lat-stretch/complete")
    res = admin_client.post("/admin/xp", json={"path": "exercise", "amount": 25})
    assert res.json() == {"completedIds": ["table-lat-stretch"], "totalXp": 50,
                          "level": 1, "xp": 50, "needed": 100}
    assert admin_client.get("/me").json()["progress"]["exercise"]["totalXp"] == 50
