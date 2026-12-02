from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo import ReturnDocument

from app.common import clean, find_user, now, user_out
from app.db import get_db
from app.gateway.auth import get_clerk_id, get_current_user, require_admin
from app.quests.models import Quest, QuestIn
from app.quests.progression import default_values, get_game_config
from app.gateway.models import (
    DepartmentUpdate,
    LoginRequest,
    Reminder,
    ReminderIn,
    RoleUpdate,
    User,
    UserSettings,
)

router = APIRouter(tags=["gateway"])


@router.get("/config")
async def get_config(db=Depends(get_db)):
    return await get_game_config(db)


@router.post("/auth/login", response_model=User)
async def login(body: LoginRequest | None = None, clerk_id: str = Depends(get_clerk_id),
                db=Depends(get_db)):
    body = body or LoginRequest()
    user = await db.users.find_one_and_update(
        {"authId": clerk_id},
        {"$setOnInsert": {
            "authId": clerk_id,
            "name": body.name or "TableQuest user",
            "role": "user",
            "createdAt": now(),
        }},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return await user_out(db, user)



@router.get("/users/me", response_model=User)
async def get_me(user=Depends(get_current_user), db=Depends(get_db)):
    return await user_out(db, user)


@router.get("/users/me/settings", response_model=UserSettings)
async def get_settings(user=Depends(get_current_user), db=Depends(get_db)):
    return user.get("settings") or default_values((await get_game_config(db))["settings"])


@router.put("/users/me/settings", response_model=UserSettings)
async def save_settings(body: UserSettings, user=Depends(get_current_user), db=Depends(get_db)):
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"settings": body.model_dump()}})
    return body


@router.put("/users/me/department", response_model=User)
async def set_department(body: DepartmentUpdate, user=Depends(get_current_user),
                         db=Depends(get_db)):
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"department": body.department}})
    return await user_out(db, {**user, "department": body.department})


@router.get("/users/me/reminders", response_model=list[Reminder])
async def list_reminders(user=Depends(get_current_user)):
    return clean(user.get("reminders", []))


@router.post("/users/me/reminders", response_model=Reminder,
             status_code=status.HTTP_201_CREATED)
async def add_reminder(body: ReminderIn, user=Depends(get_current_user), db=Depends(get_db)):
    reminder = {"_id": ObjectId(), **body.model_dump()}
    await db.users.update_one({"_id": user["_id"]}, {"$push": {"reminders": reminder}})
    return clean(reminder)


@router.put("/users/me/reminders/{reminder_id}", response_model=Reminder)
async def update_reminder(reminder_id: str, body: ReminderIn, user=Depends(get_current_user),
                          db=Depends(get_db)):
    rid = ObjectId(reminder_id)
    await db.users.update_one(
        {"_id": user["_id"], "reminders._id": rid},
        {"$set": {f"reminders.$.{k}": v for k, v in body.model_dump().items()}},
    )
    return {"id": reminder_id, **body.model_dump()}


@router.delete("/users/me/reminders/{reminder_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reminder(reminder_id: str, user=Depends(get_current_user), db=Depends(get_db)):
    rid = ObjectId(reminder_id)
    await db.users.update_one(
        {"_id": user["_id"], "reminders._id": rid},
        {"$pull": {"reminders": {"_id": rid}}},
    )


admin = APIRouter(prefix="/admin", dependencies=[Depends(require_admin)])


async def _user_or_404(db, user_id: str) -> dict:
    user = await find_user(db, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@admin.get("/users", response_model=list[User])
async def list_users(db=Depends(get_db)):
    return [await user_out(db, user) for user in await db.users.find().to_list()]


@admin.put("/users/{user_id}/role", response_model=User)
async def set_role(user_id: str, body: RoleUpdate, db=Depends(get_db)):
    user = await _user_or_404(db, user_id)
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"role": body.role}})
    return await user_out(db, {**user, "role": body.role})


@admin.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(user_id: str, db=Depends(get_db)):
    user = await _user_or_404(db, user_id)
    await db.users.delete_one({"_id": user["_id"]})


@admin.get("/quests", response_model=list[Quest])
async def list_all_quests(db=Depends(get_db)):
    return clean(await db.quests.find().to_list())


@admin.post("/quests", response_model=Quest, status_code=status.HTTP_201_CREATED)
async def create_quest(body: Quest, db=Depends(get_db)):
    if await db.quests.find_one({"_id": body.id}):
        raise HTTPException(status_code=409, detail="Quest id already exists")
    quest = body.model_dump()
    quest["_id"] = quest.pop("id")
    await db.quests.insert_one(quest)
    return clean(quest)


@admin.put("/quests/{quest_id}", response_model=Quest)
async def update_quest(quest_id: str, body: QuestIn, db=Depends(get_db)):
    result = await db.quests.update_one({"_id": quest_id}, {"$set": body.model_dump()})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Quest not found")
    return {"id": quest_id, **body.model_dump()}


@admin.delete("/quests/{quest_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_quest(quest_id: str, db=Depends(get_db)):
    result = await db.quests.update_one({"_id": quest_id}, {"$set": {"active": False}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Quest not found")


@admin.put("/config")
async def replace_config(body: dict, db=Depends(get_db)):
    await db.gameConfig.replace_one({"_id": "default"}, body, upsert=True)


router.include_router(admin)
