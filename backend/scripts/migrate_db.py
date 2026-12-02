"""Move the database to the format the backend code reads.

Run from the backend folder, after a backup (python -m scripts.backup_db):
    python -m scripts.migrate_db           # dry run: only prints what would change
    python -m scripts.migrate_db --apply   # really changes the database

What it does:
  1. quests      Active quests get the code's field names and their slug as _id.
                 Inactive "legacy" quests are deleted.
  2. users       Users without a Clerk account (authId null) are deleted.
                 New users are created by POST /login when someone signs in.
  3. questLogs   Old-format logs (test data) are deleted.
  4. gameConfig  The game settings are written as one document with _id "default".

Running it again is safe: already migrated documents are left alone.
"""

import sys
from pprint import pprint

from pymongo import ASCENDING, MongoClient

from app.config import get_settings

# Values copied from recovered-data/ (the frontend files that held them before).
GAME_CONFIG = {
    "_id": "default",
    # questSettings.js: XP needed to leave each level; later levels cost the last value.
    "levelXp": [50, 50, 70, 70, 90, 90, 120, 120, 300],
    # questSettings.js: seconds the alarm message stays on screen, pitch in hertz.
    "alarm": {"messageSeconds": 10, "sounds": {"exercise": 660, "social": 440}},
    # departments.js
    "departments": ["Finance", "HR", "Engineering", "Logistics"],
    # exercisePage.js and socialPage.js
    "paths": {
        "exercise": {
            "title": "From trees to desk",
            "levels": ["Branch Reacher", "Tree Climber", "First Stander", "Upright Walker",
                       "Forager", "Skilled Gatherer", "Trail Roamer", "Endurance Walker",
                       "Active Adapter", "TableQuest Legend"],
        },
        "social": {
            "title": "From pair to tribe",
            "levels": ["Quiet Observer", "Friendly Neighbor", "Bond Builder", "Trusted Friend",
                       "Generous Sharer", "Trusted Helper", "Campfire Storyteller",
                       "Circle Gatherer", "Tribe Builder", "TableQuest Legend"],
        },
    },
    # Defaults for new users and limits for the Settings page.
    # alertIntervalMin comes from questSettings.js, the rest from the old Settings components.
    "settings": {
        "alertMode": {"default": "both"},
        "steadyLight": {"default": True},
        "alertIntervalMin": {"default": 45, "min": 5, "max": 120, "step": 5},
        "workStart": {"default": "09:00"},
        "shiftHours": {"default": 8, "min": 1, "max": 16, "step": 1},
        "water": {
            "goalMl": {"default": 2500, "min": 100, "max": 10000, "step": 100},
            "perAlertMl": {"default": 350, "min": 50, "max": 1000, "step": 50},
            "glassSizeMl": {"default": 300, "min": 50, "max": 1000, "step": 50},
        },
    },
    # Old milestones.js; id is the icon name the frontend looks up.
    "milestones": [
        {"id": "launchpad", "name": "Launchpad", "distance": 0.1},
        {"id": "leave-earth", "name": "Leave Earth", "distance": 1},
        {"id": "earth-orbit", "name": "Earth orbit", "distance": 10},
        {"id": "moon", "name": "Moon mission", "distance": 100},
        {"id": "mars", "name": "Mars mission", "distance": 500},
        {"id": "jupiter", "name": "Jupiter", "distance": 1000},
        {"id": "saturn", "name": "Saturn", "distance": 5000},
        {"id": "galaxy", "name": "Galaxy", "distance": 10000},
        {"id": "deep-space", "name": "Deep space", "distance": 100000},
    ],
    # PLACEHOLDERS: not in the recovered data. Change them in Atlas when the real values are known.
    "desk": {"maxLevel": 4, "metersPerStep": 0.1},
    "race": {"goalMeters": 30},
}

OLD_QUEST_INDEXES = ["type_minLevel_active", "type_unitOrder_order", "ownerId_1"]

# Old quests still have an ObjectId as _id; migrated ones use the slug.
NOT_MIGRATED = {"_id": {"$type": "objectId"}}


def new_quest(old: dict) -> dict:
    """One quest in the format the code reads (see app/quests/models.py)."""
    minutes = old.get("durationMin")
    return {
        "_id": old["slug"],
        "path": old["type"],
        "kind": old["kind"],
        "label": old["title"],
        "description": old.get("description", ""),
        "alternative": old.get("alternative"),
        "guideSteps": old.get("guideSteps", []),
        "muscleWiki": old.get("muscleWiki"),
        "duration": f"{minutes} min" if minutes else "Milestone",
        "xpReward": old.get("xpReward", 0),
        "order": old["order"],
        "unit": old["unit"],
        "active": True,
    }


def migrate_quests(db, apply: bool) -> None:
    old_active = list(db.quests.find({**NOT_MIGRATED, "active": True}))
    old_inactive = db.quests.count_documents({**NOT_MIGRATED, "active": False})
    print(f"\n1. quests: {len(old_active)} active to convert, {old_inactive} inactive to delete")
    if old_active:
        print("   example, before:")
        pprint(old_active[0], indent=6, width=110)
        print("   example, after:")
        pprint(new_quest(old_active[0]), indent=6, width=110)

    existing_indexes = db.quests.index_information()
    to_drop = [name for name in OLD_QUEST_INDEXES if name in existing_indexes]
    print(f"   indexes to drop: {to_drop}; index to create: path_active_order")

    if apply:
        if old_active:
            db.quests.insert_many([new_quest(quest) for quest in old_active])
        db.quests.delete_many(NOT_MIGRATED)
        for name in to_drop:
            db.quests.drop_index(name)
        db.quests.create_index(
            [("path", ASCENDING), ("active", ASCENDING),
             ("unit.order", ASCENDING), ("order", ASCENDING)],
            name="path_active_order",
        )


def delete_unlinked_users(db, apply: bool) -> None:
    unlinked = {"authId": None}  # matches null and missing
    names = [user["name"] for user in db.users.find(unlinked, {"name": 1})]
    print(f"\n2. users: {len(names)} without a Clerk account to delete: {names}")
    if apply:
        db.users.delete_many(unlinked)


def delete_old_quest_logs(db, apply: bool) -> None:
    old_format = {"questSlug": {"$exists": True}}
    count = db.questLogs.count_documents(old_format)
    print(f"\n3. questLogs: {count} old-format logs to delete")
    if apply:
        db.questLogs.delete_many(old_format)


def write_game_config(db, apply: bool) -> None:
    exists = db.gameConfig.find_one({"_id": "default"}) is not None
    print(f"\n4. gameConfig: {'replace' if exists else 'insert'} document 'default' with keys "
          f"{[key for key in GAME_CONFIG if key != '_id']}")
    if apply:
        db.gameConfig.replace_one({"_id": "default"}, GAME_CONFIG, upsert=True)


def main() -> None:
    apply = "--apply" in sys.argv
    settings = get_settings()
    db = MongoClient(settings.mongo_uri)[settings.mongo_db]
    print(f"Database: {settings.mongo_db} | mode: {'APPLY' if apply else 'DRY RUN (nothing changes)'}")

    migrate_quests(db, apply)
    delete_unlinked_users(db, apply)
    delete_old_quest_logs(db, apply)
    write_game_config(db, apply)

    print("\nDone." if apply else "\nDry run finished. Run with --apply to make these changes.")


if __name__ == "__main__":
    main()
