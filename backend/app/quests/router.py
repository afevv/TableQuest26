"""Quest service: the quest path, user progress, completing quests with XP and
levels. FR-04, FR-05, FR-11."""
from fastapi import APIRouter, Depends, HTTPException, Query

from app.common import clean, get_user_or_404, now, work_day
from app.db import get_db
from app.quests.models import (
    CompleteRequest,
    CompleteResult,
    Quest,
    QuestPath,
    QuestProgress,
    QuestType,
)
from app.quests.progression import level_from_xp

router = APIRouter(tags=["quests"])

PATH_SORT = [("unit.order", 1), ("order", 1)]


async def _active_quests(db, quest_type: str) -> list[dict]:
    cursor = db.quests.find({"type": quest_type, "active": True}).sort(PATH_SORT)
    return await cursor.to_list()


async def _completed_slugs(db, user_oid, quest_type: str) -> set[str]:
    logs = await db.questLogs.find(
        {"userId": user_oid, "type": quest_type, "status": "completed",
         "source": "catalog"},
        {"questSlug": 1},
    ).to_list()
    return {log["questSlug"] for log in logs if log.get("questSlug")}


def _total_xp(user: dict, quest_type: str) -> int:
    return (user.get("progress", {}).get(quest_type) or {}).get("totalXp", 0)


# ---------- Quest path ----------

@router.get("/quests", response_model=QuestPath)
async def get_quest_path(type: QuestType = Query(...), db=Depends(get_db)):
    """All active quests of one type, grouped by stage in path order."""
    units: dict[str, dict] = {}
    for quest in await _active_quests(db, type):
        unit = quest["unit"]
        units.setdefault(unit["id"], {**unit, "quests": []})["quests"].append(clean(quest))
    return {"type": type, "units": list(units.values())}


@router.get("/quests/{slug}", response_model=Quest)
async def get_quest(slug: str, db=Depends(get_db)):
    quest = await db.quests.find_one({"slug": slug, "active": True})
    if quest is None:
        raise HTTPException(status_code=404, detail="Quest not found")
    return clean(quest)


# ---------- User progress ----------

@router.get("/users/{user_id}/quests/progress", response_model=QuestProgress)
async def get_progress(user_id: str, type: QuestType = Query(...), db=Depends(get_db)):
    user = await get_user_or_404(db, user_id)
    quests = await _active_quests(db, type)
    completed = await _completed_slugs(db, user["_id"], type)
    next_quest = next((q for q in quests if q["slug"] not in completed), None)
    return {
        "type": type,
        "completed": [q["slug"] for q in quests if q["slug"] in completed],
        "current": next_quest["slug"] if next_quest else None,
        "level": level_from_xp(_total_xp(user, type)),
    }


@router.post("/users/{user_id}/quests/{slug}/complete", response_model=CompleteResult)
async def complete_quest(user_id: str, slug: str, body: CompleteRequest | None = None,
                         db=Depends(get_db)):
    """Complete the next node on the path: saves a log, adds XP, levels up.
    Quests are done in order, so only the node after the last completed one works."""
    body = body or CompleteRequest()
    user = await get_user_or_404(db, user_id)
    quest = await db.quests.find_one({"slug": slug, "active": True})
    if quest is None:
        raise HTTPException(status_code=404, detail="Quest not found")

    completed = await _completed_slugs(db, user["_id"], quest["type"])
    if slug in completed:
        raise HTTPException(status_code=409, detail="Quest already completed")
    pre = quest.get("prerequisiteSlug")
    if pre is not None and pre not in completed:
        raise HTTPException(status_code=409, detail=f"Quest is locked: complete '{pre}' first")

    xp = quest.get("xpReward", 0)
    timestamp = now()
    await db.questLogs.insert_one({
        "userId": user["_id"], "questId": quest["_id"], "questSlug": slug,
        "source": "catalog", "title": quest["title"], "type": quest["type"],
        "xpReward": xp, "status": "completed", "workDay": work_day(),
        "offeredAt": timestamp, "completedAt": timestamp, "xpAwarded": xp,
        "moodRating": body.moodRating, "deskVerified": None,
    })

    old_total = _total_xp(user, quest["type"])
    await db.users.update_one({"_id": user["_id"]},
                              {"$set": {f"progress.{quest['type']}.totalXp": old_total + xp}})
    before, after = level_from_xp(old_total), level_from_xp(old_total + xp)
    return {"slug": slug, "xpAwarded": xp, "leveledUp": after["level"] > before["level"],
            "level": after}
