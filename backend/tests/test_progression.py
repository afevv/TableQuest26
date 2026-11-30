from app.quests.progression import level_from_xp
from tests.conftest import GAME_CONFIG

LEVEL_XP = GAME_CONFIG["levelXp"]


def test_xp_inside_first_level():
    total = LEVEL_XP[0] - 1
    assert level_from_xp(total, LEVEL_XP) == {
        "totalXp": total, "level": 1, "xp": total, "needed": LEVEL_XP[0]
    }


def test_level_up_keeps_leftover_xp():
    total = LEVEL_XP[0] + LEVEL_XP[1] + 1
    assert level_from_xp(total, LEVEL_XP) == {
        "totalXp": total, "level": 3, "xp": 1, "needed": LEVEL_XP[2]
    }
