"""Routes for choosing, reading and moving your desk, and the department race."""

from fastapi import APIRouter, HTTPException

from app.common import now
from app.config import get_settings
from app.db import Database
from app.desk.models import DeskAntiCollisionRequest, DeskAssignment, DeskControlModeRequest, DeskPositionRequest, Race
from app.desk.service import DeskServiceError, department_race, get_desk_service, record_simulator_movement
from app.quests.progression import get_game_config
from app.users.auth import CurrentUser

router = APIRouter(tags=["desk"])


# Helpers
def my_desk_id(user: dict) -> str:
    desk_id = user.get("deskId") or get_settings().desk_id
    if desk_id is None:
        raise HTTPException(400, "No desk is assigned to this user")
    return desk_id


async def call_desk(action):
    """Runs one desk API call, for example call_desk(lambda desks: desks.list_desks()),
    and turns its errors into HTTP errors."""
    try:
        return await action(get_desk_service())
    except DeskServiceError as error:
        raise HTTPException(error.status_code, error.detail) from error


# Desks
@router.get("/desks")
async def list_desks(user: CurrentUser):
    return await call_desk(lambda desks: desks.list_desks())


@router.get("/desks/{desk_id}")
async def get_desk(desk_id: str, user: CurrentUser):
    return await call_desk(lambda desks: desks.get_desk(desk_id))


# Your desk
@router.get("/me/desk")
async def get_my_desk(user: CurrentUser, db: Database):
    desk_id = my_desk_id(user)
    settings = get_settings()
    desk = await call_desk(lambda desks: desks.get_desk(desk_id))
    meters = await record_simulator_movement(db, user, desk_id, desk["state"]["position_mm"])
    return {
        "deskId": desk_id,
        "desk": desk,
        "traveled": round(user["desk"]["traveled"] + meters, 3),
        "limits": {
            "minPositionMm": settings.desk_min_position_mm,
            "maxPositionMm": settings.desk_max_position_mm,
        },
    }


@router.put("/me/desk-assignment")
async def assign_my_desk(assignment: DeskAssignment, user: CurrentUser, db: Database):
    if assignment.deskId not in await call_desk(lambda desks: desks.list_desks()):
        raise HTTPException(404, "Desk not found")
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"deskId": assignment.deskId}})
    return {"deskId": assignment.deskId}


@router.put("/me/desk/position")
async def set_my_desk_position(request: DeskPositionRequest, user: CurrentUser):
    desk_id = my_desk_id(user)
    return await call_desk(lambda desks: desks.set_position(desk_id, request.positionMm))


@router.put("/me/desk/anti-collision")
async def set_my_desk_anti_collision(request: DeskAntiCollisionRequest, user: CurrentUser):
    desk_id = my_desk_id(user)
    return await call_desk(lambda desks: desks.set_anti_collision(desk_id, request.enabled))


@router.put("/me/desk/control-mode")
async def set_my_desk_control_mode(request: DeskControlModeRequest, user: CurrentUser):
    desk_id = my_desk_id(user)
    return await call_desk(lambda desks: desks.set_control_mode(desk_id, request.mode))


# Department race
@router.get("/race", response_model=Race)
async def get_race(user: CurrentUser, db: Database):
    config = await get_game_config(db)
    team = user["department"]

    members = []
    if team is not None:
        month_start = now().date().replace(day=1).isoformat()
        moves = await db.deskMoves.find({"department": team, "day": {"$gte": month_start}}).to_list()
        for member in await db.users.find({"department": team}).to_list():
            meters = sum(move["meters"] for move in moves if move["userId"] == member["_id"])
            members.append({"id": member["authId"], "name": member["name"], "meters": round(meters, 3)})
        members.sort(key=lambda member: member["meters"], reverse=True)

    return {
        "goalMeters": config.get("race", {}).get("goalMeters"),
        "departments": await department_race(db, config["departments"]),
        "members": members,
    }
