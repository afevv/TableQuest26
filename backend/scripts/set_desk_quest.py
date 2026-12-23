"""Makes "Low-table squats" check the desk height: the quest only completes after the
desk has been lowered by at least 200 mm. It keeps the quest id, so everyone's progress
stays where it is.
Run it from the backend folder:  .venv\\Scripts\\python -m scripts.set_desk_quest"""

QUEST_ID = "rising-table-squats"
CHANGES = {
    "deskPositionDropMm": 200,
    "description": "Lower the table by at least 20 cm, then squat down until your fingertips "
                   "touch it, 10 times. Your desk height is checked when you complete the quest.",
    "guideSteps": [
        "Start with the table at standing height. If it is already low, raise it first and "
        "wait a few seconds.",
        "Check that nothing is under the table, then lower it to its lowest position. "
        "Wait until it stops completely.",
        "Stand facing the table with your feet hip-width apart.",
        "Squat down with your chest up until your fingertips touch the table top, then stand "
        "tall. Repeat 10 times.",
        "Complete the quest while the table is still low.",
    ],
}

if __name__ == "__main__":
    from pymongo import MongoClient

    from app.config import get_settings

    settings = get_settings()
    db = MongoClient(settings.mongo_uri)[settings.mongo_db]
    result = db.quests.update_one({"_id": QUEST_ID}, {"$set": CHANGES})
    if result.matched_count == 0:
        raise SystemExit(f"Quest {QUEST_ID} was not found. Nothing was changed.")
    print(f"{QUEST_ID} now needs the desk to be lowered by {CHANGES['deskPositionDropMm']} mm.")
