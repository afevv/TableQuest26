"""Routes for login, settings, departments, reminders and the admin tools."""

import asyncio
from datetime import timedelta
from typing import Literal

from bson import ObjectId
from fastapi import APIRouter, HTTPException
from pymongo import ReturnDocument

from app.common import hash_password, now, to_json, user_response
from app.config import get_settings
from app.db import Database
from app.desk.service import DeskServiceError, department_race, get_desk_service
from app.quests.models import Colleague
from app.quests.progression import active_quests, completed_ids, get_game_config
from app.users.auth import Admin, ClerkId, CurrentUser, new_user
from app.users.models import (
    AdminLogin,
    AdminModeUpdate,
    DepartmentUpdate,
    DepartmentCreate,
    LoginRequest,
    Milestone,
    Reminder,
    ReminderIn,
    User,
    UserSettings,
)

router = APIRouter(tags=["users"])


# Config, login and profile
@router.get("/config")
async def get_config(db: Database):
    config = await get_game_config(db)
    config.pop("adminPasswordHash", None)
    return config


@router.post("/login", response_model=User)
async def login(profile: LoginRequest, clerk_id: ClerkId, db: Database):
    config = await get_game_config(db)
    user_if_new = new_user(clerk_id, profile.name, profile.avatarUrl, config)
    user = await db.users.find_one_and_update(
        {"authId": clerk_id},
        {"$setOnInsert": user_if_new},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return await user_response(db, user)


@router.get("/me", response_model=User)
async def get_me(user: CurrentUser, db: Database):
    return await user_response(db, user)


@router.get("/users", response_model=list[Colleague])
async def list_colleagues(user: CurrentUser, db: Database):
    other_users = await db.users.find({"_id": {"$ne": user["_id"]}}).to_list()
    paths = {path: await active_quests(db, path) for path in ("exercise", "social")}
    colleagues = []
    for other in other_users:
        colleague = {"id": other["authId"], "name": other["name"]}
        for path, quests in paths.items():
            done = await completed_ids(db, other["_id"], path)
            colleague[f"{path}QuestId"] = next((q["_id"] for q in quests if q["_id"] not in done), None)
        colleagues.append(colleague)
    return colleagues


# Settings and departments
@router.put("/me/settings", response_model=UserSettings)
async def save_settings(settings: UserSettings, user: CurrentUser, db: Database):
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"settings": settings.model_dump()}},
    )
    return settings


@router.put("/me/department", response_model=User)
async def set_department(change: DepartmentUpdate, user: CurrentUser, db: Database):
    config = await get_game_config(db)
    if change.department is not None and change.department not in config["departments"]:
        raise HTTPException(status_code=400, detail="Unknown department")
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"department": change.department}},
    )
    user["department"] = change.department
    return await user_response(db, user)


@router.post("/admin/departments", status_code=201)
async def create_department(department: DepartmentCreate, admin: Admin, db: Database):
    name = department.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Department name cannot be empty")

    config = await get_game_config(db)
    if name in config.get("departments", []):
        raise HTTPException(status_code=409, detail="Department already exists")

    await db.gameConfig.update_one(
        {"_id": "default"},
        {"$addToSet": {"departments": name}},
    )
    config = await get_game_config(db)
    return {"departments": config.get("departments", [])}


# Admin live simulator desks
@router.get("/admin/simulator")
async def get_admin_simulator(admin: Admin, db: Database):
    users_by_desk = {}
    for user in await db.users.find({}).to_list():
        desk_id = user.get("deskId") or get_settings().desk_id
        users_by_desk.setdefault(desk_id, user)

    try:
        desk_ids = await get_desk_service().list_desks()
    except DeskServiceError as error:
        raise HTTPException(error.status_code, error.detail) from error

    async def live_desk(desk_id):
        try:
            desk = await get_desk_service().get_desk(desk_id)
        except DeskServiceError:
            return None
        user = users_by_desk.get(desk_id)
        return {
            "deskId": desk_id,
            "user": user["name"] if user else None,
            "department": user.get("department") if user else None,
            "config": desk["config"],
            "state": desk["state"],
            "usage": desk.get("usage", {}),
        }

    desks = await asyncio.gather(*(live_desk(desk_id) for desk_id in desk_ids))
    return {"desks": [desk for desk in desks if desk is not None]}


# Admin report statistics
async def build_report(db) -> dict:
    """Simple statistics for the report page (last 7 days)."""
    week_start = (now() - timedelta(days=7)).date().isoformat()
    all_users = await db.users.find({}).to_list()
    week_moves = await db.deskMoves.find({"day": {"$gte": week_start}}).to_list()
    week_quests = await db.questLogs.find({"workDay": {"$gte": week_start}}).to_list()

    # Participation: users who moved their desk or did a quest this week
    moved_desk = {move["userId"] for move in week_moves}
    did_quest = {log["userId"] for log in week_quests}
    active_this_week = moved_desk | did_quest
    participation = round(len(active_this_week) / len(all_users) * 100) if all_users else 0

    # Users who did not move their desk this week
    not_moving = [user["name"] for user in all_users if user["_id"] not in moved_desk]

    # Where people get stuck: the next quest of every user, counted per quest
    stuck = {}
    for path in ["exercise", "social"]:
        quests = await active_quests(db, path)
        for user in all_users:
            done = await completed_ids(db, user["_id"], path)
            next_quest = next((q for q in quests if q["_id"] not in done), None)
            if next_quest:
                label = f"{next_quest['label']} ({path})"
                stuck[label] = stuck.get(label, 0) + 1
    stuck_quests = sorted(stuck.items(), key=lambda item: item[1], reverse=True)[:5]

    return {
        "participationPercent": participation,
        "activeThisWeek": len(active_this_week),
        "notMovingDesk": not_moving,
        "stuckQuests": [{"quest": label, "users": count} for label, count in stuck_quests],
    }


@router.get("/admin/analytics")
async def get_admin_analytics(
    admin: Admin,
    db: Database,
    resolution: Literal["day", "hour"] = "day",
):
    config = await get_game_config(db)
    month_start = now().date().replace(day=1).isoformat()
    week_start = now() - timedelta(days=7)
    time_format = "%Y-%m-%d" if resolution == "day" else "%Y-%m-%d %H:00"
    timezone = get_settings().timezone

    # Table movements and completed quests per day this month
    movement_cursor = await db.deskMoves.aggregate([
        {"$match": {"day": {"$gte": month_start}}},
        {"$group": {"_id": "$day", "movements": {"$sum": 1}, "meters": {"$sum": "$meters"}}},
        {"$sort": {"_id": 1}},
    ])
    movement_rows = await movement_cursor.to_list()
    quest_cursor = await db.questLogs.aggregate([
        {"$match": {"workDay": {"$gte": month_start}, "status": "completed"}},
        {"$group": {"_id": "$workDay", "completions": {"$sum": 1}, "xp": {"$sum": "$xpAwarded"}}},
        {"$sort": {"_id": 1}},
    ])
    quest_rows = await quest_cursor.to_list()

    # Insights for the last 7 days, per day or per hour
    insight_movement_cursor = await db.deskMoves.aggregate([
        {"$match": {"recordedAt": {"$gte": week_start}}},
        {"$group": {
            "_id": {"$dateToString": {"format": time_format, "date": "$recordedAt", "timezone": timezone}},
            "movements": {"$sum": 1},
            "meters": {"$sum": "$meters"},
        }},
        {"$sort": {"_id": 1}},
    ])
    insight_quest_cursor = await db.questLogs.aggregate([
        {"$match": {"completedAt": {"$gte": week_start}, "status": "completed"}},
        {"$group": {
            "_id": {"$dateToString": {"format": time_format, "date": "$completedAt", "timezone": timezone}},
            "completions": {"$sum": 1},
            "xp": {"$sum": "$xpAwarded"},
        }},
        {"$sort": {"_id": 1}},
    ])

    return {
        "report": await build_report(db),
        "overview": {"users": await db.users.count_documents({})},
        "departmentRace": {"departments": await department_race(db, config["departments"])},
        "tableMovements": {
            "total": sum(row["movements"] for row in movement_rows),
            "meters": round(sum(row["meters"] for row in movement_rows), 3),
            "daily": [
                {"day": row["_id"], "movements": row["movements"], "meters": round(row["meters"], 3)}
                for row in movement_rows
            ],
        },
        "questActivity": [
            {"day": row["_id"], "completions": row["completions"], "xp": row["xp"]}
            for row in quest_rows
        ],
        "insights": {
            "movements": [
                {"time": row["_id"], "movements": row["movements"], "meters": round(row["meters"], 3)}
                for row in await insight_movement_cursor.to_list()
            ],
            "quests": [
                {"time": row["_id"], "completions": row["completions"], "xp": row["xp"]}
                for row in await insight_quest_cursor.to_list()
            ],
        },
    }


# Reminders
@router.post("/me/reminders", response_model=Reminder, status_code=201)
async def add_reminder(new_reminder: ReminderIn, user: CurrentUser, db: Database):
    reminder = new_reminder.model_dump()
    reminder["_id"] = ObjectId()
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$push": {"reminders": reminder}},
    )
    return to_json(reminder)


def reminder_object_id(reminder_id: str) -> ObjectId:
    if not ObjectId.is_valid(reminder_id):
        raise HTTPException(status_code=404, detail="Reminder not found")
    return ObjectId(reminder_id)


@router.put("/me/reminders/{reminder_id}", response_model=Reminder)
async def update_reminder(reminder_id: str, changes: ReminderIn, user: CurrentUser,
                          db: Database):
    reminder = changes.model_dump()
    reminder["_id"] = reminder_object_id(reminder_id)
    result = await db.users.update_one(
        {"_id": user["_id"], "reminders._id": reminder["_id"]},
        {"$set": {"reminders.$": reminder}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return to_json(reminder)


@router.delete("/me/reminders/{reminder_id}", status_code=204)
async def delete_reminder(reminder_id: str, user: CurrentUser, db: Database):
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$pull": {"reminders": {"_id": reminder_object_id(reminder_id)}}},
    )


# Admin mode and Space Journey stops
@router.post("/admin/login", response_model=User)
async def admin_login(request: AdminLogin, user: CurrentUser, db: Database):
    config = await get_game_config(db)
    if hash_password(request.password) != config.get("adminPasswordHash"):
        raise HTTPException(status_code=403, detail="Wrong admin password")
    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"role": "admin", "adminMode": True}},
    )
    user["role"] = "admin"
    user["adminMode"] = True
    return await user_response(db, user)


@router.put("/me/admin-mode", response_model=AdminModeUpdate)
async def set_admin_mode(change: AdminModeUpdate, admin: Admin, db: Database):
    await db.users.update_one(
        {"_id": admin["_id"]},
        {"$set": {"adminMode": change.adminMode}},
    )
    return change


@router.post("/admin/milestones", response_model=list[Milestone])
async def add_milestone(milestone: Milestone, admin: Admin, db: Database):
    config = await db.gameConfig.find_one_and_update(
        {"_id": "default"},
        {"$push": {"milestones": {"$each": [milestone.model_dump()], "$sort": {"distance": 1}}}},
        return_document=ReturnDocument.AFTER,
    )
    return config["milestones"]


@router.delete("/admin/milestones/{milestone_id}", response_model=list[Milestone])
async def delete_milestone(milestone_id: str, admin: Admin, db: Database):
    config = await db.gameConfig.find_one_and_update(
        {"_id": "default"},
        {"$pull": {"milestones": {"id": milestone_id}}},
        return_document=ReturnDocument.AFTER,
    )
    return config["milestones"]
