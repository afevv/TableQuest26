from app.quests.progression import level_from_xp


def test_xp_inside_first_level():
    assert level_from_xp(30) == {"totalXp": 30, "level": 1, "xp": 30, "needed": 50}


def test_level_up_keeps_leftover_xp():
    # level 1 needs 50 and level 2 needs 50: 110 xp -> level 3 with 10 xp
    assert level_from_xp(110) == {"totalXp": 110, "level": 3, "xp": 10, "needed": 70}
