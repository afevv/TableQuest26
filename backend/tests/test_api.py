from tests.conftest import USER_ID

USER = str(USER_ID)


def test_login(client):
    assert client.post("/auth/login", json={"companyId": "Linak-067"}).status_code == 200
    assert client.post("/auth/login", json={"companyId": "Linak-999"}).status_code == 404


def test_complete_quest_gives_xp(client):
    res = client.post(f"/users/{USER}/quests/table-lat-stretch/complete")
    assert res.status_code == 200
    assert res.json()["xpAwarded"] == 25
    assert res.json()["level"]["totalXp"] == 25


def test_locked_quest_is_refused(client):
    # chest-opener comes after table-lat-stretch on the path
    res = client.post(f"/users/{USER}/quests/chest-opener/complete")
    assert res.status_code == 409
