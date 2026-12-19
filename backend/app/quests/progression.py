"""The game rules: XP, levels and which quests a user has done."""

from pymongo import ReturnDocument

PATHS = ("exercise", "social")


async def get_game_config(db) -> dict:
    return await db.gameConfig.find_one({"_id": "default"}, {"_id": 0})


def default_values(settings: dict):
    if "default" in settings:
        return settings["default"]
    values = {}
    for name, setting in settings.items():
        values[name] = default_values(setting)
    return values


def needed_xp(level: int, level_xp: list[int]) -> int:
    if level <= len(level_xp):
        return level_xp[level - 1]
    return level_xp[-1]


def level_from_xp(total_xp: int, level_xp: list[int]) -> dict:
    level = 1
    xp = total_xp
    while xp >= needed_xp(level, level_xp):
        xp -= needed_xp(level, level_xp)
        level += 1
    return {"totalXp": total_xp, "level": level, "xp": xp, "needed": needed_xp(level, level_xp)}


async def active_quests(db, path: str) -> list[dict]:
    quests = db.quests.find({"path": path, "active": True})
    return await quests.sort([("unit.order", 1), ("order", 1)]).to_list()


async def completed_ids(db, user_id, path: str) -> list[str]:
    logs = await db.questLogs.find(
        {"userId": user_id, "path": path, "status": "completed"},
    ).to_list()
    ids = []
    for log in logs:
        ids.append(log["questId"])
    return ids


async def path_progress(db, user: dict, path: str) -> dict:
    config = await get_game_config(db)
    total_xp = user["progress"][path]["totalXp"]
    progress = level_from_xp(total_xp, config["levelXp"])
    progress["completedIds"] = await completed_ids(db, user["_id"], path)
    return progress


async def add_xp(db, user_id, path: str, amount: int) -> dict:
    user = await db.users.find_one_and_update(
        {"_id": user_id},
        {"$inc": {f"progress.{path}.totalXp": amount}},
        return_document=ReturnDocument.AFTER,
    )
    return await path_progress(db, user, path)
