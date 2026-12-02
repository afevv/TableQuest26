from bson import ObjectId
from fastapi import APIRouter, Depends, status
from pymongo import ReturnDocument

from app.common import clean, now, user_out
from app.db import get_db
from app.gateway.auth import get_clerk_id, get_current_user, require_admin
from app.quests.models import Colleague, PathProgress
from app.quests.progression import completed_ids, get_game_config, level_from_xp, total_xp
from app.gateway.models import (
    DepartmentUpdate,
    LoginRequest,
    Reminder,
    ReminderIn,
    User,
    UserSettings,
    XpRequest,
)

router = APIRouter(tags=["gateway"])


@router.get("/config")
async def get_config(db=Depends(get_db)):
    return await get_game_config(db)


@router.post("/login", response_model=User)
async def login(body: LoginRequest | None = None, clerk_id: str = Depends(get_clerk_id),
                db=Depends(get_db)):
    body = body or LoginRequest()
    user = await db.users.find_one_and_update(
        {"authId": clerk_id},
        {"$setOnInsert": {
            "authId": clerk_id,
            "name": body.name or "TableQuest user",
            "avatarUrl": body.avatarUrl,
            "role": "user",
            "createdAt": now(),
        }},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return await user_out(db, user)


@router.get("/me", response_model=User)
async def get_me(user=Depends(get_current_user), db=Depends(get_db)):
    return await user_out(db, user)


@router.get("/users", response_model=list[Colleague])
async def list_colleagues(user=Depends(get_current_user), db=Depends(get_db)):
    users = await db.users.find({"_id": {"$ne": user["_id"]}}).to_list()
    return [{"id": u.get("authId") or str(u["_id"]), "name": u["name"]} for u in users]


@router.put("/me/settings", response_model=UserSettings)
async def save_settings(body: UserSettings, user=Depends(get_current_user), db=Depends(get_db)):
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"settings": body.model_dump()}})
    return body


@router.put("/me/department", response_model=User)
async def set_department(body: DepartmentUpdate, user=Depends(get_current_user),
                         db=Depends(get_db)):
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"department": body.department}})
    return await user_out(db, {**user, "department": body.department})


@router.post("/me/reminders", response_model=Reminder, status_code=status.HTTP_201_CREATED)
async def add_reminder(body: ReminderIn, user=Depends(get_current_user), db=Depends(get_db)):
    reminder = {"_id": ObjectId(), **body.model_dump()}
    await db.users.update_one({"_id": user["_id"]}, {"$push": {"reminders": reminder}})
    return clean(reminder)


@router.put("/me/reminders/{reminder_id}", response_model=Reminder)
async def update_reminder(reminder_id: str, body: ReminderIn, user=Depends(get_current_user),
                          db=Depends(get_db)):
    rid = ObjectId(reminder_id)
    await db.users.update_one(
        {"_id": user["_id"], "reminders._id": rid},
        {"$set": {f"reminders.$.{k}": v for k, v in body.model_dump().items()}},
    )
    return {"id": reminder_id, **body.model_dump()}


@router.delete("/me/reminders/{reminder_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reminder(reminder_id: str, user=Depends(get_current_user), db=Depends(get_db)):
    rid = ObjectId(reminder_id)
    await db.users.update_one(
        {"_id": user["_id"], "reminders._id": rid},
        {"$pull": {"reminders": {"_id": rid}}},
    )


@router.post("/admin/xp", response_model=PathProgress)
async def add_xp(body: XpRequest, user=Depends(require_admin), db=Depends(get_db)):
    new_total = total_xp(user, body.path) + body.amount
    await db.users.update_one({"_id": user["_id"]},
                              {"$set": {f"progress.{body.path}.totalXp": new_total}})
    level_xp = (await get_game_config(db))["levelXp"]
    return {"completedIds": await completed_ids(db, user["_id"], body.path),
            **level_from_xp(new_total, level_xp)}
