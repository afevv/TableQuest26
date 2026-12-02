from fastapi import APIRouter, Depends

from app.common import now
from app.db import get_db
from app.desk.models import Desk, MoveRequest, Race
from app.gateway.auth import get_current_user
from app.quests.progression import get_game_config

router = APIRouter(tags=["desk"])


@router.post("/me/desk/move", response_model=Desk)
async def move_desk(body: MoveRequest, user=Depends(get_current_user), db=Depends(get_db)):
    config = (await get_game_config(db))["desk"]
    desk = Desk(**user.get("desk", {}))
    level = desk.level + (1 if body.direction == "up" else -1)
    meters = config["metersPerStep"]
    desk = Desk(level=level, lastMovement=body.direction,
                traveled=round(desk.traveled + meters, 3))
    await db.users.update_one({"_id": user["_id"]}, {"$set": {"desk": desk.model_dump()}})
    await db.deskMoves.insert_one({
        "userId": user["_id"], "department": user.get("department"),
        "meters": meters, "day": now().date().isoformat(),
    })
    return desk


@router.get("/race", response_model=Race)
async def get_race(user=Depends(get_current_user), db=Depends(get_db)):
    config = await get_game_config(db)
    month_start = now().date().replace(day=1).isoformat()
    moves = await db.deskMoves.find({"day": {"$gte": month_start}}).to_list()

    team = user.get("department")
    by_department = {name: 0.0 for name in config["departments"]}
    by_member: dict = {}
    for move in moves:
        if move.get("department") in by_department:
            by_department[move["department"]] += move["meters"]
        if team and move.get("department") == team:
            by_member[move["userId"]] = by_member.get(move["userId"], 0) + move["meters"]

    members = []
    if team:
        for member in await db.users.find({"department": team}).to_list():
            members.append({"id": member.get("authId") or str(member["_id"]),
                            "name": member["name"],
                            "meters": round(by_member.get(member["_id"], 0), 3)})

    departments = [{"name": name, "meters": round(meters, 3)}
                   for name, meters in by_department.items()]
    return {
        "goalMeters": config["race"]["goalMeters"],
        "departments": sorted(departments, key=lambda d: -d["meters"]),
        "members": sorted(members, key=lambda m: -m["meters"]),
    }
