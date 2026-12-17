import asyncio
from datetime import datetime, timedelta
from typing import Literal

from bson import ObjectId
from fastapi import APIRouter, HTTPException
from pymongo import ReturnDocument

from app.common import hash_password, now, to_json, user_response
from app.config import get_settings
from app.db import Database
from app.desk.service import DeskServiceError, get_desk_service, record_simulator_movement
from app.quests.models import Colleague, PathProgress
from app.quests.progression import active_quests, add_xp, completed_ids, get_game_config
from app.Users.auth import Admin, ClerkId, CurrentUser, new_user
from app.Users.models import (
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
    XpRequest,
)

router = APIRouter(tags=["users"])
_last_simulator_snapshot: dict[str, datetime] = {}
_last_simulator_position: dict[str, float] = {}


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


async def sample_simulator_desks(db) -> list[dict]:
    snapshots = []
    snapshot_documents = []
    users_by_desk = {}
    users = await db.users.find(
        {},
        {"_id": 1, "name": 1, "department": 1, "deskId": 1, "simulatorDeskId": 1, "simulatorPositionMm": 1},
    ).to_list()
    for user in users:
        desk_id = user.get("deskId") or get_settings().desk_id
        if desk_id is not None and desk_id not in users_by_desk:
            users_by_desk[desk_id] = user

    try:
        desk_ids = await get_desk_service().list_desks()
    except DeskServiceError:
        return snapshots

    async def sample_desk(desk_id):
        user = users_by_desk.get(desk_id)
        try:
            desk = await get_desk_service().get_desk(desk_id)
        except DeskServiceError:
            return None

        if user is not None:
            await record_simulator_movement(db, user, desk_id, desk["state"]["position_mm"])
        recorded_at = now()
        last_snapshot = _last_simulator_snapshot.get(desk_id)
        if last_snapshot is None or recorded_at - last_snapshot >= timedelta(seconds=5):
            position = desk["state"]["position_mm"]
            previous_position = _last_simulator_position.get(desk_id, position)
            movement_meters = round(abs(position - previous_position) / 1000, 3)
            snapshot_documents.append({
                "deskId": desk_id,
                "userId": user["_id"] if user else None,
                "department": user.get("department") if user else "Unassigned",
                "positionMm": position,
                "speedMmS": desk["state"].get("speed_mms", 0),
                "movementCount": 1 if movement_meters > 0 else 0,
                "movementMeters": movement_meters,
                "recordedAt": recorded_at,
                "day": recorded_at.date().isoformat(),
            })
            _last_simulator_snapshot[desk_id] = recorded_at
            _last_simulator_position[desk_id] = position
        return {
            "deskId": desk_id,
            "user": user["name"] if user else None,
            "department": user.get("department") if user else None,
            "config": desk["config"],
            "state": desk["state"],
            "usage": desk.get("usage", {}),
            "lastErrors": desk.get("lastErrors", []),
        }

    results = await asyncio.gather(*(sample_desk(desk_id) for desk_id in desk_ids))
    if snapshot_documents:
        await db.deskSnapshots.insert_many(snapshot_documents)
    snapshots.extend(snapshot for snapshot in results if snapshot is not None)
    return snapshots


@router.get("/admin/simulator")
async def get_admin_simulator(admin: Admin, db: Database):
    return {"desks": await sample_simulator_desks(db)}


@router.get("/admin/analytics")
async def get_admin_analytics(
    admin: Admin,
    db: Database,
    resolution: Literal["day", "hour"] = "day",
):
    config = await get_game_config(db)
    departments = config.get("departments", [])
    month_start = now().date().replace(day=1).isoformat()
    month_match = {"day": {"$gte": month_start}}

    progress_cursor = await db.users.aggregate([
        {"$group": {
            "_id": None,
            "users": {"$sum": 1},
            "assignedUsers": {"$sum": {"$cond": [{"$ne": [{"$ifNull": ["$deskId", None]}, None]}, 1, 0]}},
            "exerciseXp": {"$sum": {"$ifNull": ["$progress.exercise.totalXp", 0]}},
            "socialXp": {"$sum": {"$ifNull": ["$progress.social.totalXp", 0]}},
        }},
    ])
    progress_rows = await progress_cursor.to_list()
    progress = progress_rows[0] if progress_rows else {"users": 0, "assignedUsers": 0, "exerciseXp": 0, "socialXp": 0}

    department_members_cursor = await db.users.aggregate([
        {"$match": {"department": {"$ne": None}}},
        {"$group": {"_id": "$department", "members": {"$sum": 1}}},
    ])
    department_members = {
        row["_id"]: row["members"] for row in await department_members_cursor.to_list()
    }

    race_cursor = await db.deskMoves.aggregate([
        {"$match": month_match},
        {"$group": {
            "_id": "$department",
            "meters": {"$sum": "$meters"},
            "movements": {"$sum": 1},
            "simulatorMovements": {"$sum": {"$cond": [{"$eq": ["$source", "simulator"]}, 1, 0]}},
        }},
    ])
    race_rows = await race_cursor.to_list()
    race_totals = {
        row["_id"]: {
            "meters": round(row.get("meters", 0), 3),
            "movements": row.get("movements", 0),
            "simulatorMovements": row.get("simulatorMovements", 0),
        }
        for row in race_rows if row.get("_id")
    }

    movement_cursor = await db.deskMoves.aggregate([
        {"$match": month_match},
        {"$group": {
            "_id": "$day",
            "movements": {"$sum": 1},
            "meters": {"$sum": "$meters"},
            "simulatorMovements": {"$sum": {"$cond": [{"$eq": ["$source", "simulator"]}, 1, 0]}},
        }},
        {"$sort": {"_id": 1}},
    ])
    movement_rows = await movement_cursor.to_list()

    quest_cursor = await db.questLogs.aggregate([
        {"$match": {"workDay": {"$gte": month_start}, "status": "completed"}},
        {"$group": {
            "_id": "$workDay",
            "completions": {"$sum": 1},
            "xp": {"$sum": {"$ifNull": ["$xpAwarded", 0]}},
        }},
        {"$sort": {"_id": 1}},
    ])
    quest_rows = await quest_cursor.to_list()

    insight_start = now() - timedelta(days=7)
    insight_format = "%Y-%m-%d" if resolution == "day" else "%Y-%m-%d %H:%M"
    insight_pipeline = [
        {"$match": {"recordedAt": {"$gte": insight_start}}},
        {"$group": {
            "_id": {
                "time": {"$dateToString": {
                    "format": insight_format,
                    "date": "$recordedAt",
                    "timezone": get_settings().timezone,
                }},
                "department": "$department",
            },
            "averageHeight": {"$avg": "$positionMm"},
            "averageSpeed": {"$avg": "$speedMmS"},
            "desks": {"$addToSet": "$deskId"},
        }},
        {"$sort": {"_id.time": 1}},
    ]
    insight_height_cursor = await db.deskSnapshots.aggregate(insight_pipeline)
    insight_height_rows = await insight_height_cursor.to_list()

    insight_movement_pipeline = [
        {"$match": {"recordedAt": {"$gte": insight_start}}},
        {"$group": {
            "_id": {"$dateToString": {
                "format": insight_format,
                "date": "$recordedAt",
                "timezone": get_settings().timezone,
            }},
            "movements": {"$sum": {"$max": [
                {"$ifNull": ["$movementCount", 0]},
                {"$cond": [{"$ne": [{"$ifNull": ["$speedMmS", 0]}, 0]}, 1, 0]},
            ]}},
            "meters": {"$sum": {"$cond": [
                {"$gt": [{"$ifNull": ["$movementMeters", 0]}, 0]},
                "$movementMeters",
                {"$divide": [{"$abs": {"$ifNull": ["$speedMmS", 0]}}, 200]},
            ]}},
        }},
        {"$sort": {"_id": 1}},
    ]
    insight_movement_cursor = await db.deskSnapshots.aggregate(insight_movement_pipeline)
    insight_movement_rows = await insight_movement_cursor.to_list()

    insight_quest_pipeline = [
        {"$match": {"completedAt": {"$gte": insight_start}, "status": "completed"}},
        {"$group": {
            "_id": {"$dateToString": {
                "format": insight_format,
                "date": "$completedAt",
                "timezone": get_settings().timezone,
            }},
            "completions": {"$sum": 1},
            "xp": {"$sum": {"$ifNull": ["$xpAwarded", 0]}},
        }},
        {"$sort": {"_id": 1}},
    ]
    insight_quest_cursor = await db.questLogs.aggregate(insight_quest_pipeline)
    insight_quest_rows = await insight_quest_cursor.to_list()

    active_move_cursor = await db.deskMoves.aggregate([
        {"$match": month_match},
        {"$group": {"_id": "$userId"}},
    ])
    active_quest_cursor = await db.questLogs.aggregate([
        {"$match": {"workDay": {"$gte": month_start}, "status": "completed"}},
        {"$group": {"_id": "$userId"}},
    ])
    active_users = {row["_id"] for row in await active_move_cursor.to_list()}
    active_users.update(row["_id"] for row in await active_quest_cursor.to_list())

    return {
        "overview": {
            "users": progress.get("users", 0),
            "assignedUsers": progress.get("assignedUsers", 0),
            "activeUsers": len(active_users),
            "totalXp": progress.get("exerciseXp", 0) + progress.get("socialXp", 0),
        },
        "waterConsumption": {
            "available": False,
            "reason": "currently not available bc the database only stores water goals and reminder settings but does not store water consumption data",
        },
        "collectiveProgress": [
            {"path": "Exercise", "totalXp": progress.get("exerciseXp", 0)},
            {"path": "Social", "totalXp": progress.get("socialXp", 0)},
        ],
        "departmentRace": {
            "monthStart": month_start,
            "goalMeters": config.get("race", {}).get("goalMeters", 0),
            "departments": [
                {
                    "name": name,
                    "members": department_members.get(name, 0),
                    **race_totals.get(name, {"meters": 0, "movements": 0, "simulatorMovements": 0}),
                }
                for name in departments
            ],
        },
        "tableMovements": {
            "monthStart": month_start,
            "total": sum(row.get("movements", 0) for row in movement_rows),
            "meters": round(sum(row.get("meters", 0) for row in movement_rows), 3),
            "simulatorTotal": sum(row.get("simulatorMovements", 0) for row in movement_rows),
            "daily": [
                {
                    "day": row["_id"],
                    "movements": row.get("movements", 0),
                    "meters": round(row.get("meters", 0), 3),
                    "simulatorMovements": row.get("simulatorMovements", 0),
                }
                for row in movement_rows
            ],
        },
        "questActivity": [
            {"day": row["_id"], "completions": row.get("completions", 0), "xp": row.get("xp", 0)}
            for row in quest_rows
        ],
        "insights": {
            "resolution": resolution,
            "height": [
                {
                    "time": row["_id"]["time"],
                    "department": row["_id"]["department"] or "Unassigned",
                    "averageHeight": round(row.get("averageHeight", 0), 1),
                    "averageSpeed": round(row.get("averageSpeed", 0), 1),
                    "desks": len(row.get("desks", [])),
                }
                for row in insight_height_rows
            ],
            "movements": [
                {"time": row["_id"], "movements": row.get("movements", 0), "meters": round(row.get("meters", 0), 3)}
                for row in insight_movement_rows
            ],
            "quests": [
                {"time": row["_id"], "completions": row.get("completions", 0), "xp": row.get("xp", 0)}
                for row in insight_quest_rows
            ],
        },
    }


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


@router.post("/admin/xp", response_model=PathProgress)
async def give_xp(request: XpRequest, admin: Admin, db: Database):
    return await add_xp(db, admin["_id"], request.path, request.amount)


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
