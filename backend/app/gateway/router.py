from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from app.common import clean, find_user, user_out
from app.db import get_db
from app.quests.progression import default_values, get_game_config
from app.gateway.models import (
    LoginRequest,
    Reminder,
    ReminderIn,
    User,
    UserSettings,
)

router = APIRouter(tags=["gateway"])


@router.get("/config")
async def get_config(db=Depends(get_db)):
    return await get_game_config(db)


@router.post("/auth/login", response_model=User)
async def login(body: LoginRequest, db=Depends(get_db)):
    user = await db.users.find_one({"companyId": body.companyId.strip()})
    if user is None:
        raise HTTPException(status_code=404, detail="Unknown company ID")
    return await user_out(db, user)


@router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str, db=Depends(get_db)):
    return await user_out(db, await find_user(db, user_id))


@router.get("/users/{user_id}/settings", response_model=UserSettings)
async def get_settings(user_id: str, db=Depends(get_db)):
    user = await find_user(db, user_id)
    return user.get("settings") or default_values((await get_game_config(db))["settings"])


@router.put("/users/{user_id}/settings", response_model=UserSettings)
async def save_settings(user_id: str, body: UserSettings, db=Depends(get_db)):
    user = await find_user(db, user_id)
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"settings": body.model_dump()}})
    return body


@router.get("/users/{user_id}/reminders", response_model=list[Reminder])
async def list_reminders(user_id: str, db=Depends(get_db)):
    user = await find_user(db, user_id)
    return clean(user.get("reminders", []))


@router.post("/users/{user_id}/reminders", response_model=Reminder,
             status_code=status.HTTP_201_CREATED)
async def add_reminder(user_id: str, body: ReminderIn, db=Depends(get_db)):
    user = await find_user(db, user_id)
    reminder = {"_id": ObjectId(), **body.model_dump()}
    await db.users.update_one({"_id": user["_id"]}, {"$push": {"reminders": reminder}})
    return clean(reminder)


@router.put("/users/{user_id}/reminders/{reminder_id}", response_model=Reminder)
async def update_reminder(user_id: str, reminder_id: str, body: ReminderIn,
                          db=Depends(get_db)):
    rid = ObjectId(reminder_id)
    await db.users.update_one(
        {"_id": ObjectId(user_id), "reminders._id": rid},
        {"$set": {f"reminders.$.{k}": v for k, v in body.model_dump().items()}},
    )
    return {"id": reminder_id, **body.model_dump()}


@router.delete("/users/{user_id}/reminders/{reminder_id}",
               status_code=status.HTTP_204_NO_CONTENT)
async def delete_reminder(user_id: str, reminder_id: str, db=Depends(get_db)):
    rid = ObjectId(reminder_id)
    await db.users.update_one(
        {"_id": ObjectId(user_id), "reminders._id": rid},
        {"$pull": {"reminders": {"_id": rid}}},
    )
