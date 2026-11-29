"""Level rules. Same as the frontend (src/data/questSettings.js and
src/utils/getLevelFromXp.js): the user collects total XP, and the level is
worked out from it. LEVEL_XP[i] is the XP needed to leave level i + 1;
levels after the list cost the same as the last one."""
LEVEL_XP = [50, 50, 70, 70, 90, 90, 120, 120, 300]


def needed_xp(level: int) -> int:
    return LEVEL_XP[level - 1] if level <= len(LEVEL_XP) else LEVEL_XP[-1]


def level_from_xp(total_xp: int) -> dict:
    """Turn total XP into {level, xp inside that level, xp needed for the next}."""
    level, xp = 1, total_xp
    while xp >= needed_xp(level):
        xp -= needed_xp(level)
        level += 1
    return {"totalXp": total_xp, "level": level, "xp": xp, "needed": needed_xp(level)}
