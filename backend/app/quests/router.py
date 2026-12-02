from datetime import timedelta

from fastapi import APIRouter, HTTPException

from app.common import find_user, now, to_json
from app.db import Database
from app.quests.models import CompleteRequest, PathKind, PathProgress, People, QuestPath
from app.quests.progression import active_quests, add_xp, completed_ids, get_game_config
from app.Users.auth import CurrentUser

router = APIRouter(tags=["quests"])


@router.get("/paths/{path}", response_model=QuestPath)
async def get_path(path: PathKind, db: Database):
    config = await get_game_config(db)
    path_info = config["paths"][path]

    units = {}
    for quest in await active_quests(db, path):
        unit_id = quest["unit"]["id"]
        if unit_id not in units:
            units[unit_id] = quest["unit"].copy()
            units[unit_id]["nodes"] = []
        units[unit_id]["nodes"].append(to_json(quest))

    return {
        "kind": path,
        "title": path_info["title"],
        "levels": path_info["levels"],
        "units": list(units.values()),
    }


@router.post("/me/quests/{quest_id}/complete", response_model=PathProgress)
async def complete_quest(quest_id: str, details: CompleteRequest, user: CurrentUser,
                         db: Database):
    quest = await db.quests.find_one({"_id": quest_id, "active": True})
    if quest is None:
        raise HTTPException(status_code=404, detail="Quest not found")

    path = quest["path"]
    done = await completed_ids(db, user["_id"], path)

    next_quest = None
    for candidate in await active_quests(db, path):
        if candidate["_id"] not in done:
            next_quest = candidate
            break

    if next_quest is None or next_quest["_id"] != quest_id:
        raise HTTPException(status_code=409, detail="Quest is locked or already completed")

    timestamp = now()
    await db.questLogs.insert_one({
        "userId": user["_id"],
        "questId": quest_id,
        "path": path,
        "label": quest["label"],
        "status": "completed",
        "xpAwarded": quest["xpReward"],
        "workDay": timestamp.date().isoformat(),
        "completedAt": timestamp,
        "colleagueId": details.colleagueId,
    })

    return await add_xp(db, user["_id"], path, quest["xpReward"])


@router.get("/me/people", response_model=People)
async def get_people(user: CurrentUser, db: Database):
    today = now().date()
    this_monday = (today - timedelta(days=today.weekday())).isoformat()
    last_monday = (today - timedelta(days=today.weekday() + 7)).isoformat()

    logs = await db.questLogs.find({
        "userId": user["_id"],
        "colleagueId": {"$ne": None},
        "workDay": {"$gte": last_monday},
    }).to_list()

    this_week = set()
    last_week = set()
    for log in logs:
        if log["workDay"] >= this_monday:
            this_week.add(log["colleagueId"])
        else:
            last_week.add(log["colleagueId"])

    people = []
    for colleague_id in sorted(this_week):
        colleague = await find_user(db, colleague_id)
        if colleague is not None:
            people.append({"id": colleague_id, "name": colleague["name"]})

    return {"people": people, "lastWeekCount": len(last_week)}
