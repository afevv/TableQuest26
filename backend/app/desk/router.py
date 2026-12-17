from fastapi import APIRouter, HTTPException

from app.common import now
from app.config import get_settings
from app.db import Database
from app.desk.models import Desk, DeskAntiCollisionRequest, DeskAssignment, DeskControlModeRequest, DeskPositionRequest, MoveRequest, Race
from app.desk.service import DeskServiceError, get_desk_service, record_simulator_movement
from app.quests.progression import get_game_config
from app.Users.auth import CurrentUser

router = APIRouter(tags=["desk"])


def desk_error(error: DeskServiceError):
    raise HTTPException(error.status_code, error.detail) from error


def assigned_desk_id(user: dict) -> str | None:
    return user.get("deskId") or get_settings().desk_id


@router.get("/desks")
async def list_desks(user: CurrentUser):
    try:
        return await get_desk_service().list_desks()
    except DeskServiceError as error:
        desk_error(error)


@router.get("/desks/{desk_id}")
async def get_desk(desk_id: str, user: CurrentUser):
    try:
        return await get_desk_service().get_desk(desk_id)
    except DeskServiceError as error:
        desk_error(error)


@router.get("/me/desk")
async def get_my_desk(user: CurrentUser, db: Database):
    desk_id = assigned_desk_id(user)
    if desk_id is None:
        raise HTTPException(400, "No desk is assigned to this user")
    try:
        settings = get_settings()
        desk = await get_desk_service().get_desk(desk_id)
        await record_simulator_movement(db, user, desk_id, desk["state"]["position_mm"])
        return {
            "deskId": desk_id,
            "desk": desk,
            "limits": {
                "minPositionMm": settings.desk_min_position_mm,
                "maxPositionMm": settings.desk_max_position_mm,
            },
        }
    except DeskServiceError as error:
        desk_error(error)


@router.put("/me/desk-assignment")
async def assign_my_desk(assignment: DeskAssignment, user: CurrentUser, db: Database):
    try:
        if assignment.deskId not in await get_desk_service().list_desks():
            raise HTTPException(404, "Desk not found")
    except DeskServiceError as error:
        desk_error(error)
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"deskId": assignment.deskId}})
    return {"deskId": assignment.deskId}


@router.put("/me/desk/position")
async def set_my_desk_position(request: DeskPositionRequest, user: CurrentUser):
    desk_id = assigned_desk_id(user)
    if desk_id is None:
        raise HTTPException(400, "No desk is assigned to this user")
    try:
        return await get_desk_service().set_position(desk_id, request.positionMm)
    except DeskServiceError as error:
        desk_error(error)


@router.put("/me/desk/anti-collision")
async def set_my_desk_anti_collision(request: DeskAntiCollisionRequest, user: CurrentUser):
    desk_id = assigned_desk_id(user)
    if desk_id is None:
        raise HTTPException(400, "No desk is assigned to this user")
    try:
        return await get_desk_service().set_anti_collision(desk_id, request.enabled)
    except DeskServiceError as error:
        desk_error(error)


@router.put("/me/desk/control-mode")
async def set_my_desk_control_mode(request: DeskControlModeRequest, user: CurrentUser):
    desk_id = assigned_desk_id(user)
    if desk_id is None:
        raise HTTPException(400, "No desk is assigned to this user")
    try:
        return await get_desk_service().set_control_mode(desk_id, request.mode)
    except DeskServiceError as error:
        desk_error(error)


@router.post("/me/desk/move", response_model=Desk)
async def move_desk(move: MoveRequest, user: CurrentUser, db: Database):
    config = await get_game_config(db)
    meters = config["desk"]["metersPerStep"]

    desk = user["desk"]
    if move.direction == "up":
        desk["level"] += 1
    else:
        desk["level"] -= 1
    desk["lastMovement"] = move.direction
    desk["traveled"] = round(desk["traveled"] + meters, 3)

    await db.users.update_one(
        {"_id": user["_id"]},
        {"$set": {"desk": desk}},
    )
    await db.deskMoves.insert_one({
        "userId": user["_id"],
        "department": user["department"],
        "meters": meters,
        "day": now().date().isoformat(),
        "recordedAt": now(),
    })
    return desk


@router.get("/race", response_model=Race)
async def get_race(user: CurrentUser, db: Database):
    config = await get_game_config(db)
    team = user["department"]
    month_start = now().date().replace(day=1).isoformat()
    moves = await db.deskMoves.find({"day": {"$gte": month_start}}).to_list()

    department_meters = {}
    for name in config["departments"]:
        department_meters[name] = 0.0

    member_meters = {}
    for move in moves:
        department = move["department"]
        if department in department_meters:
            department_meters[department] += move["meters"]
        if team is not None and department == team:
            member_meters[move["userId"]] = member_meters.get(move["userId"], 0) + move["meters"]

    departments = []
    for name, meters in department_meters.items():
        departments.append({"name": name, "meters": round(meters, 3)})
    departments.sort(key=lambda department: department["meters"], reverse=True)

    members = []
    if team is not None:
        for member in await db.users.find({"department": team}).to_list():
            meters = member_meters.get(member["_id"], 0)
            members.append({"id": member["authId"], "name": member["name"],
                            "meters": round(meters, 3)})
    members.sort(key=lambda member: member["meters"], reverse=True)

    return {
        "goalMeters": config["race"]["goalMeters"],
        "departments": departments,
        "members": members,
    }
