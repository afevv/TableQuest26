from bson import ObjectId
from fastapi import APIRouter, HTTPException
from pymongo import ReturnDocument

from app.common import hash_password, to_json, user_response
from app.db import Database
from app.quests.models import Colleague, PathProgress
from app.quests.progression import active_quests, add_xp, completed_ids, get_game_config
from app.Users.auth import Admin, ClerkId, CurrentUser, new_user
from app.Users.models import (
    AdminLogin,
    AdminModeUpdate,
    DepartmentUpdate,
    LoginRequest,
    Milestone,
    Reminder,
    ReminderIn,
    User,
    UserSettings,
    XpRequest,
)

router = APIRouter(tags=["users"])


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
