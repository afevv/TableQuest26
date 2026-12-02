from pymongo import ReturnDocument

PATHS = ("exercise", "social")


async def get_game_config(db) -> dict:
    return await db.gameConfig.find_one({"_id": "default"}, {"_id": 0})


def default_values(node: dict):
    if "default" in node:
        return node["default"]
    return {key: default_values(value) for key, value in node.items()}


def needed_xp(level: int, level_xp: list[int]) -> int:
    return level_xp[level - 1] if level <= len(level_xp) else level_xp[-1]


def level_from_xp(total_xp: int, level_xp: list[int]) -> dict:
    level, xp = 1, total_xp
    while xp >= needed_xp(level, level_xp):
        xp -= needed_xp(level, level_xp)
        level += 1
    return {"totalXp": total_xp, "level": level, "xp": xp, "needed": needed_xp(level, level_xp)}


def total_xp(user: dict, path: str) -> int:
    return user["progress"][path]["totalXp"]


async def active_quests(db, path: str) -> list[dict]:
    cursor = db.quests.find({"path": path, "active": True})
    return await cursor.sort([("unit.order", 1), ("order", 1)]).to_list()


async def completed_ids(db, user_oid, path: str) -> list[str]:
    logs = await db.questLogs.find(
        {"userId": user_oid, "path": path, "status": "completed"}, {"questId": 1}
    ).to_list()
    return [log["questId"] for log in logs]


async def path_progress(db, user: dict, path: str, level_xp: list[int]) -> dict:
    return {
        "completedIds": await completed_ids(db, user["_id"], path),
        **level_from_xp(total_xp(user, path), level_xp),
    }


async def add_xp(db, user_id, path: str, amount: int) -> dict:
    user = await db.users.find_one_and_update(
        {"_id": user_id},
        {"$inc": {f"progress.{path}.totalXp": amount}},
        return_document=ReturnDocument.AFTER,
    )
    config = await get_game_config(db)
    return await path_progress(db, user, path, config["levelXp"])
