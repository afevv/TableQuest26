"""Saves the Space Journey stops (distance in meters) in gameConfig.milestones.
It replaces the stops that are there.
Run it from the backend folder:  .venv\\Scripts\\python -m scripts.set_milestones"""

MILESTONES = [
    {"id": "leave-earth", "name": "Earth", "distance": 0.1},
    {"id": "earth-orbit", "name": "Earth orbit", "distance": 10},
    {"id": "moon", "name": "Moon", "distance": 100},
    {"id": "mars", "name": "Mars", "distance": 500},
    {"id": "jupiter", "name": "Jupiter", "distance": 1000},
    {"id": "saturn", "name": "Saturn", "distance": 5000},
    {"id": "neptune", "name": "Neptune", "distance": 10000},
    {"id": "galaxy", "name": "Galaxy", "distance": 50000},
    {"id": "deep-space", "name": "Deep space", "distance": 100000},
]

if __name__ == "__main__":
    from pymongo import MongoClient

    from app.config import get_settings

    settings = get_settings()
    db = MongoClient(settings.mongo_uri)[settings.mongo_db]
    db.gameConfig.update_one({"_id": "default"}, {"$set": {"milestones": MILESTONES}})
    print(f"Saved {len(MILESTONES)} Space Journey stops.")
