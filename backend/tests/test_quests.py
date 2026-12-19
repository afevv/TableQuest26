"""Tests for completing quests: XP per path, unknown quests and doing a quest twice."""

def test_exercise_and_social_xp_are_counted_separately(client):
    exercise = client.post("/me/quests/table-lat-stretch/complete", json={}).json()
    social = client.post("/me/quests/say-hello/complete", json={}).json()

    # Each quest gives 25 XP. If the paths shared XP, social would show 50.
    assert exercise["totalXp"] == 25
    assert social["totalXp"] == 25
    assert social["completedIds"] == ["say-hello"]


def test_quest_that_does_not_exist_gives_404(client):
    res = client.post("/me/quests/not-a-real-quest/complete", json={})
    assert res.status_code == 404


def test_same_quest_twice_gives_409(client):
    first = client.post("/me/quests/table-lat-stretch/complete", json={})
    second = client.post("/me/quests/table-lat-stretch/complete", json={})
    assert first.status_code == 200
    assert second.status_code == 409
