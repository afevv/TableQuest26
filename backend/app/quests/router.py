from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException

from app.common import clean, find_user, now
from app.db import get_db
from app.gateway.auth import get_current_user
from app.quests.models import CompleteRequest, PathKind, PathProgress, People, QuestPath
from app.quests.progression import (
    active_quests,
    completed_ids,
    get_game_config,
    level_from_xp,
    total_xp,
)

router = APIRouter(tags=["quests"])


@router.get("/paths/{path}", response_model=QuestPath)
async def get_path(path: PathKind, db=Depends(get_db)):
    config = await get_game_config(db)
    units: dict[str, dict] = {}
    for quest in await active_quests(db, path):
        unit = quest["unit"]
        units.setdefault(unit["id"], {**unit, "nodes": []})["nodes"].append(clean(quest))
    return {"kind": path, **config["paths"][path], "units": list(units.values())}


@router.post("/me/quests/{quest_id}/complete", response_model=PathProgress)
async def complete_quest(quest_id: str, body: CompleteRequest | None = None,
                         user=Depends(get_current_user), db=Depends(get_db)):
    body = body or CompleteRequest()
    quest = await db.quests.find_one({"_id": quest_id, "active": True})
    path = quest["path"]
    done = await completed_ids(db, user["_id"], path)
    next_quest = next((q for q in await active_quests(db, path) if q["_id"] not in done), None)
    if next_quest is None or next_quest["_id"] != quest_id:
        raise HTTPException(status_code=409, detail="Quest is locked or already completed")

    xp = quest.get("xpReward", 0)
    timestamp = now()
    await db.questLogs.insert_one({
        "userId": user["_id"], "questId": quest_id, "path": path, "label": quest["label"],
        "status": "completed", "xpAwarded": xp, "workDay": timestamp.date().isoformat(),
        "completedAt": timestamp, "moodRating": body.moodRating,
        "colleagueId": body.colleagueId,
    })

    new_total = total_xp(user, path) + xp
    await db.users.update_one({"_id": user["_id"]},
                              {"$set": {f"progress.{path}.totalXp": new_total}})
    level_xp = (await get_game_config(db))["levelXp"]
    return {"completedIds": [*done, quest_id], **level_from_xp(new_total, level_xp)}


@router.get("/me/people", response_model=People)
async def get_people(user=Depends(get_current_user), db=Depends(get_db)):
    today = now().date()
    week_start = (today - timedelta(days=today.weekday())).isoformat()
    last_week_start = (today - timedelta(days=today.weekday() + 7)).isoformat()
    logs = await db.questLogs.find({
        "userId": user["_id"], "colleagueId": {"$ne": None},
        "workDay": {"$gte": last_week_start},
    }).to_list()

    this_week = {log["colleagueId"] for log in logs if log["workDay"] >= week_start}
    last_week = {log["colleagueId"] for log in logs if log["workDay"] < week_start}
    people = []
    for colleague_id in sorted(this_week):
        colleague = await find_user(db, colleague_id)
        if colleague:
            people.append({"id": colleague_id, "name": colleague["name"]})
    return {"people": people, "lastWeekCount": len(last_week)}
