from fastapi import APIRouter, Depends, HTTPException, Query

from app.common import clean, now, total_xp
from app.db import get_db
from app.gateway.auth import get_current_user
from app.quests.models import (
    CompleteRequest,
    CompleteResult,
    Quest,
    QuestPath,
    QuestProgress,
    QuestType,
)
from app.quests.progression import get_game_config, level_from_xp

router = APIRouter(tags=["quests"])


async def _active_quests(db, quest_type: str) -> list[dict]:
    cursor = db.quests.find({"type": quest_type, "active": True})
    cursor = cursor.sort([("unit.order", 1), ("order", 1)])
    return await cursor.to_list()


async def _completed_slugs(db, user_oid, quest_type: str) -> set[str]:
    logs = await db.questLogs.find(
        {"userId": user_oid, "type": quest_type, "status": "completed",
         "source": "catalog"},
        {"questSlug": 1},
    ).to_list()
    return {log["questSlug"] for log in logs}


@router.get("/quests", response_model=QuestPath)
async def get_quest_path(type: QuestType = Query(...), db=Depends(get_db)):
    units: dict[str, dict] = {}
    for quest in await _active_quests(db, type):
        unit = quest["unit"]
        units.setdefault(unit["id"], {**unit, "quests": []})["quests"].append(clean(quest))
    return {"type": type, "units": list(units.values())}


@router.get("/quests/{slug}", response_model=Quest)
async def get_quest(slug: str, db=Depends(get_db)):
    return clean(await db.quests.find_one({"slug": slug, "active": True}))


@router.get("/users/me/quests/progress", response_model=QuestProgress)
async def get_progress(type: QuestType = Query(...), user=Depends(get_current_user),
                       db=Depends(get_db)):
    quests = await _active_quests(db, type)
    completed = await _completed_slugs(db, user["_id"], type)
    next_quest = next((q for q in quests if q["slug"] not in completed), None)
    return {
        "type": type,
        "completed": [q["slug"] for q in quests if q["slug"] in completed],
        "current": next_quest["slug"] if next_quest else None,
        "level": level_from_xp(total_xp(user, type), (await get_game_config(db))["levelXp"]),
    }


@router.post("/users/me/quests/{slug}/complete", response_model=CompleteResult)
async def complete_quest(slug: str, body: CompleteRequest | None = None,
                         user=Depends(get_current_user), db=Depends(get_db)):
    body = body or CompleteRequest()
    quest = await db.quests.find_one({"slug": slug, "active": True})

    completed = await _completed_slugs(db, user["_id"], quest["type"])
    pre = quest.get("prerequisiteSlug")
    if slug in completed or (pre is not None and pre not in completed):
        raise HTTPException(status_code=409, detail="Quest already completed")

    xp = quest.get("xpReward", 0)
    timestamp = now()
    await db.questLogs.insert_one({
        "userId": user["_id"], "questId": quest["_id"], "questSlug": slug,
        "source": "catalog", "title": quest["title"], "type": quest["type"],
        "xpReward": xp, "status": "completed", "workDay": timestamp.date().isoformat(),
        "offeredAt": timestamp, "completedAt": timestamp, "xpAwarded": xp,
        "moodRating": body.moodRating, "deskVerified": None,
    })

    old_total = total_xp(user, quest["type"])
    await db.users.update_one({"_id": user["_id"]},
                              {"$set": {f"progress.{quest['type']}.totalXp": old_total + xp}})
    level_xp = (await get_game_config(db))["levelXp"]
    before, after = level_from_xp(old_total, level_xp), level_from_xp(old_total + xp, level_xp)
    return {"slug": slug, "xpAwarded": xp, "leveledUp": after["level"] > before["level"],
            "level": after}
