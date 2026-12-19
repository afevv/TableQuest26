"""Saves the Space Journey stops (distance in meters + the science fact that is
their reward) in gameConfig.milestones. It replaces the stops that are there.
Run it from the backend folder:  .venv\\Scripts\\python set_milestones.py"""

MILESTONES = [
    {"id": "leave-earth", "name": "Earth", "distance": 0.1,
     "fact": "Earth is the densest planet in the Solar System and the only one known to have liquid water on its surface."},
    {"id": "earth-orbit", "name": "Earth orbit", "distance": 10,
     "fact": "Satellites in low Earth orbit travel at about 7.8 km per second and circle the planet in roughly 90 minutes."},
    {"id": "moon", "name": "Moon", "distance": 100,
     "fact": "The Moon is drifting away from Earth by about 3.8 cm every year."},
    {"id": "mars", "name": "Mars", "distance": 500,
     "fact": "Olympus Mons on Mars is the tallest volcano in the Solar System, about 22 km high: almost three times Mount Everest."},
    {"id": "jupiter", "name": "Jupiter", "distance": 1000,
     "fact": "Jupiter is so big that more than 1,300 Earths could fit inside it."},
    {"id": "saturn", "name": "Saturn", "distance": 5000,
     "fact": "Saturn is less dense than water, so it would float in a bathtub big enough to hold it."},
    {"id": "neptune", "name": "Neptune", "distance": 10000,
     "fact": "Neptune has the fastest winds in the Solar System, blowing at more than 2,000 km/h."},
    {"id": "galaxy", "name": "Galaxy", "distance": 50000,
     "fact": "The Milky Way is about 100,000 light-years across and holds between 100 and 400 billion stars."},
    {"id": "deep-space", "name": "Deep space", "distance": 100000,
     "fact": "Voyager 1, launched in 1977, is the most distant human-made object: more than 24 billion km from Earth."},
]

if __name__ == "__main__":
    from pymongo import MongoClient

    from app.config import get_settings

    settings = get_settings()
    db = MongoClient(settings.mongo_uri)[settings.mongo_db]
    db.gameConfig.update_one({"_id": "default"}, {"$set": {"milestones": MILESTONES}})
    print(f"Saved {len(MILESTONES)} Space Journey stops.")
