"""Tests for completing quests: XP per path, unknown quests, doing a quest twice
and the quest that checks the desk height."""

import pytest

from app.quests.models import QuestFields
from scripts.set_desk_quest import CHANGES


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


@pytest.fixture
def desk_quest(client, monkeypatch):
    """Gives the first quest the desk height check. Returns a function that tries to
    complete it, going from one desk height to another in mm."""
    client.post("/admin/login", json={"password": "test-password"})
    quest = {"label": "Low-table squats", "duration": "3 min", "xpReward": 45, **CHANGES}
    res = client.put("/admin/quests/table-lat-stretch", json=QuestFields(**quest).model_dump())
    assert res.status_code == 200

    def complete(start, end):
        class FakeDeskService:
            async def get_position(self, desk_id):
                return end

        monkeypatch.setattr("app.quests.router.get_desk_service", lambda: FakeDeskService())
        return client.post("/me/quests/table-lat-stretch/complete", json={"deskStartPositionMm": start})

    return complete


def test_desk_quest_gives_xp_only_after_lowering_the_desk(client, move_desk, desk_quest):
    move_desk(1100)

    # 199 mm is just too little, and 200 mm is exactly enough.
    refused = desk_quest(start=1100, end=901)
    assert refused.status_code == 409
    assert refused.json()["detail"] == "Desk was not lowered enough"
    assert client.get("/me").json()["progress"]["exercise"]["totalXp"] == 0

    completed = desk_quest(start=1100, end=900)
    assert completed.status_code == 200
    assert completed.json()["totalXp"] == 45


def test_desk_quest_needs_a_start_position(move_desk, desk_quest):
    move_desk(1100)
    assert desk_quest(start=None, end=700).status_code == 400
