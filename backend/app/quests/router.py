"""Routes for the quest paths, completing quests, quest buddies and the admin quest editor."""

from datetime import timedelta

from bson import ObjectId
from fastapi import APIRouter, HTTPException

from app.common import find_user, now, to_json
from app.desk.service import DeskServiceError, get_desk_service
from app.config import get_settings
from app.db import Database
from app.quests.models import (
    ActiveUpdate,
    AdminUnit,
    CompleteRequest,
    LevelsUpdate,
    MoveRequest,
    NewQuest,
    PathKind,
    PathProgress,
    People,
    QuestFields,
    QuestPath,
)
from app.quests.progression import active_quests, add_xp, completed_ids, get_game_config
from app.users.auth import Admin, CurrentUser

router = APIRouter(tags=["quests"])


# Helpers
async def verify_desk_quest(quest: dict, user: dict, details: CompleteRequest) -> None:
    required_drop = quest.get("deskPositionDropMm")
    if required_drop is None:
        return

    desk_id = user.get("deskId") or get_settings().desk_id
    if desk_id is None or details.deskStartPositionMm is None:
        raise HTTPException(status_code=400, detail="Desk position verification requires a desk and start position")
    try:
        current_position = await get_desk_service().get_position(desk_id)
    except DeskServiceError as error:
        raise HTTPException(error.status_code, error.detail) from error
    if current_position > details.deskStartPositionMm - required_drop:
        raise HTTPException(status_code=409, detail="Desk was not lowered enough")


def group_by_unit(quests: list[dict]) -> list[dict]:
    units = {}
    for quest in quests:
        unit_id = quest["unit"]["id"]
        if unit_id not in units:
            units[unit_id] = quest["unit"].copy()
            units[unit_id]["nodes"] = []
        units[unit_id]["nodes"].append(to_json(quest))
    return list(units.values())


async def all_quests(db, path: str) -> list[dict]:
    quests = db.quests.find({"path": path})
    return await quests.sort([("unit.order", 1), ("order", 1)]).to_list()


async def admin_units(db, path: str) -> list[dict]:
    return group_by_unit(await all_quests(db, path))


async def find_quest(db, quest_id: str) -> dict:
    quest = await db.quests.find_one({"_id": quest_id})
    if quest is None:
        raise HTTPException(status_code=404, detail="Quest not found")
    return quest


# Quest paths
@router.get("/paths/{path}", response_model=QuestPath)
async def get_path(path: PathKind, db: Database):
    config = await get_game_config(db)
    path_info = config["paths"][path]

    return {
        "kind": path,
        "title": path_info["title"],
        "levels": path_info["levels"],
        "units": group_by_unit(await active_quests(db, path)),
    }


# Admin quest editor
@router.get("/admin/quests/{path}", response_model=list[AdminUnit])
async def list_all_quests(path: PathKind, admin: Admin, db: Database):
    return await admin_units(db, path)


@router.post("/admin/quests", response_model=list[AdminUnit], status_code=201)
async def create_quest(new_quest: NewQuest, admin: Admin, db: Database):
    quests = await all_quests(db, new_quest.path)
    unit_quests = [q for q in quests if q["unit"]["id"] == new_quest.unitId]
    if not unit_quests:
        raise HTTPException(status_code=404, detail="Unit not found")

    last_order = max(q["order"] for q in quests)
    trophy = next((q for q in unit_quests if q["kind"] == "trophy"), None)

    quest = new_quest.model_dump(exclude={"unitId"})
    quest["_id"] = str(ObjectId())
    quest["kind"] = new_quest.path
    quest["unit"] = unit_quests[0]["unit"]
    quest["active"] = True

    if trophy is None:
        quest["order"] = last_order + 1
    else:
        quest["order"] = trophy["order"]
        await db.quests.update_one({"_id": trophy["_id"]}, {"$set": {"order": last_order + 1}})

    await db.quests.insert_one(quest)
    return await admin_units(db, new_quest.path)


@router.put("/admin/quests/{quest_id}", response_model=list[AdminUnit])
async def edit_quest(quest_id: str, changes: QuestFields, admin: Admin, db: Database):
    quest = await find_quest(db, quest_id)
    await db.quests.update_one({"_id": quest_id}, {"$set": changes.model_dump()})
    return await admin_units(db, quest["path"])


@router.put("/admin/quests/{quest_id}/active", response_model=list[AdminUnit])
async def set_quest_active(quest_id: str, change: ActiveUpdate, admin: Admin, db: Database):
    quest = await find_quest(db, quest_id)
    if quest["kind"] == "trophy":
        raise HTTPException(status_code=400, detail="Trophies cannot be hidden")
    await db.quests.update_one({"_id": quest_id}, {"$set": {"active": change.active}})
    return await admin_units(db, quest["path"])


@router.post("/admin/quests/{quest_id}/move", response_model=list[AdminUnit])
async def move_quest(quest_id: str, move: MoveRequest, admin: Admin, db: Database):
    quest = await find_quest(db, quest_id)
    if quest["kind"] == "trophy":
        raise HTTPException(status_code=400, detail="Trophies cannot be moved")

    quests = await all_quests(db, quest["path"])
    unit_quests = [q for q in quests if q["unit"]["id"] == quest["unit"]["id"] and q["kind"] != "trophy"]
    ids = [q["_id"] for q in unit_quests]
    position = ids.index(quest_id)
    other_position = position - 1 if move.direction == "up" else position + 1
    if other_position < 0 or other_position >= len(unit_quests):
        raise HTTPException(status_code=400, detail="Quest cannot move further")

    other = unit_quests[other_position]
    await db.quests.update_one({"_id": quest_id}, {"$set": {"order": other["order"]}})
    await db.quests.update_one({"_id": other["_id"]}, {"$set": {"order": quest["order"]}})
    return await admin_units(db, quest["path"])


@router.put("/admin/levels/{path}", response_model=LevelsUpdate)
async def set_levels(path: PathKind, levels: LevelsUpdate, admin: Admin, db: Database):
    if len(levels.levelXp) != len(levels.names) - 1:
        raise HTTPException(status_code=400, detail="Every level except the last needs an XP amount")
    if any(xp <= 0 for xp in levels.levelXp) or any(name == "" for name in levels.names):
        raise HTTPException(status_code=400, detail="Names cannot be empty and XP must be above 0")
    await db.gameConfig.update_one(
        {"_id": "default"},
        {"$set": {f"paths.{path}.levels": levels.names, "levelXp": levels.levelXp}},
    )
    return levels


# Completing quests and quest buddies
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

    await verify_desk_quest(quest, user, details)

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
