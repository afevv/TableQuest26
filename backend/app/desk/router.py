from fastapi import APIRouter

from app.common import now
from app.db import Database
from app.desk.models import Desk, MoveRequest, Race
from app.quests.progression import get_game_config
from app.Users.auth import CurrentUser

router = APIRouter(tags=["desk"])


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
