from datetime import timedelta

from bson import ObjectId

from app.common import now
from tests.conftest import USER_ID


def add_colleague(db, clerk_id, name):
    db.users.insert_one({"_id": ObjectId(), "authId": clerk_id, "name": name})


def log_talk(db, colleague_id, days_ago):
    day = (now().date() - timedelta(days=days_ago)).isoformat()
    db.questLogs.insert_one({"userId": USER_ID, "path": "social", "questId": "q",
                             "status": "completed", "colleagueId": colleague_id,
                             "workDay": day})


def test_list_colleagues_excludes_me(client, db):
    add_colleague(db, "user_ana", "Ana")
    assert client.get("/users").json() == [{"id": "user_ana", "name": "Ana"}]


def test_complete_with_colleague_counts_this_week(client, db):
    add_colleague(db, "user_ana", "Ana")
    client.post("/me/quests/table-lat-stretch/complete", json={"colleagueId": "user_ana"})
    client.post("/me/quests/chest-opener/complete", json={"colleagueId": "user_ana"})
    assert client.get("/me/people").json() == {
        "people": [{"id": "user_ana", "name": "Ana"}], "lastWeekCount": 0}


def test_last_week_counts_distinct_people(client, db):
    add_colleague(db, "user_ana", "Ana")
    add_colleague(db, "user_bo", "Bo")
    weekday = now().date().weekday()
    log_talk(db, "user_ana", weekday + 1)
    log_talk(db, "user_ana", weekday + 2)
    log_talk(db, "user_bo", weekday + 3)
    log_talk(db, "user_bo", weekday + 8)
    assert client.get("/me/people").json() == {"people": [], "lastWeekCount": 2}


def test_quest_without_colleague_is_not_counted(client):
    client.post("/me/quests/table-lat-stretch/complete")
    assert client.get("/me/people").json() == {"people": [], "lastWeekCount": 0}
