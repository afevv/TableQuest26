"""API gateway: login and everything stored on the user (settings and
reminders). FR-06, FR-07, FR-09, FR-13."""
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status

from app.common import clean, get_user_or_404, to_object_id
from app.db import get_db
from app.gateway.models import (
    LoginRequest,
    Reminder,
    ReminderIn,
    User,
    UserSettings,
)

router = APIRouter(tags=["gateway"])


# ---------- Login and user ----------

@router.post("/auth/login", response_model=User)
async def login(body: LoginRequest, db=Depends(get_db)):
    """Log in with the company ID (e.g. "Linak-067"). Clerk comes later (SCRUM-36)."""
    user = await db.users.find_one({"companyId": body.companyId.strip()})
    if user is None:
        raise HTTPException(status_code=404, detail="Unknown company ID")
    return clean(user)


@router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str, db=Depends(get_db)):
    return clean(await get_user_or_404(db, user_id))


# ---------- Settings ----------

@router.get("/users/{user_id}/settings", response_model=UserSettings)
async def get_settings(user_id: str, db=Depends(get_db)):
    user = await get_user_or_404(db, user_id)
    return user.get("settings", {})


@router.put("/users/{user_id}/settings", response_model=UserSettings)
async def save_settings(user_id: str, body: UserSettings, db=Depends(get_db)):
    """Replace all settings. Values are checked by UserSettings before saving."""
    await get_user_or_404(db, user_id)
    await db.users.update_one(
        {"_id": to_object_id(user_id)}, {"$set": {"settings": body.model_dump()}}
    )
    return body


# ---------- Custom reminders ----------

@router.get("/users/{user_id}/reminders", response_model=list[Reminder])
async def list_reminders(user_id: str, db=Depends(get_db)):
    user = await get_user_or_404(db, user_id)
    return clean(user.get("reminders", []))


@router.post("/users/{user_id}/reminders", response_model=Reminder,
             status_code=status.HTTP_201_CREATED)
async def add_reminder(user_id: str, body: ReminderIn, db=Depends(get_db)):
    await get_user_or_404(db, user_id)
    reminder = {"_id": ObjectId(), **body.model_dump()}
    await db.users.update_one(
        {"_id": to_object_id(user_id)}, {"$push": {"reminders": reminder}}
    )
    return clean(reminder)


@router.put("/users/{user_id}/reminders/{reminder_id}", response_model=Reminder)
async def update_reminder(user_id: str, reminder_id: str, body: ReminderIn,
                          db=Depends(get_db)):
    """Change a reminder, e.g. switch it on/off."""
    rid = to_object_id(reminder_id, "reminder id")
    result = await db.users.update_one(
        {"_id": to_object_id(user_id), "reminders._id": rid},
        {"$set": {f"reminders.$.{k}": v for k, v in body.model_dump().items()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
    return {"id": reminder_id, **body.model_dump()}


@router.delete("/users/{user_id}/reminders/{reminder_id}",
               status_code=status.HTTP_204_NO_CONTENT)
async def delete_reminder(user_id: str, reminder_id: str, db=Depends(get_db)):
    rid = to_object_id(reminder_id, "reminder id")
    result = await db.users.update_one(
        {"_id": to_object_id(user_id), "reminders._id": rid},
        {"$pull": {"reminders": {"_id": rid}}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found")
