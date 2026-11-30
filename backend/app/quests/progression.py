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
