"""Asks for the admin password and saves its hash. Run from backend: .venv\Scripts\python -m scripts.set_admin_password"""

from getpass import getpass

from pymongo import MongoClient

from app.common import hash_password
from app.config import get_settings

password = getpass("New admin password: ")
if password == "" or password != getpass("Repeat it: "):
    print("The passwords are empty or do not match. Nothing was saved.")
    raise SystemExit(1)

settings = get_settings()
db = MongoClient(settings.mongo_uri)[settings.mongo_db]
db.gameConfig.update_one(
    {"_id": "default"},
    {"$set": {"adminPasswordHash": hash_password(password)}},
)
print("Admin password saved.")
