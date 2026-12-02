"""Save every collection of the database to JSON files.

Run from the backend folder:
    python -m scripts.backup_db

The files go to backend/backups/<today>/<collection>.json (ignored by git).
"""

from datetime import date
from pathlib import Path

from bson import json_util
from pymongo import MongoClient

from app.config import get_settings


def main() -> None:
    settings = get_settings()
    db = MongoClient(settings.mongo_uri)[settings.mongo_db]

    folder = Path("backups") / date.today().isoformat()
    folder.mkdir(parents=True, exist_ok=True)

    for name in sorted(db.list_collection_names()):
        documents = list(db[name].find())
        file = folder / f"{name}.json"
        file.write_text(json_util.dumps(documents, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"{name}: {len(documents)} documents -> {file}")


if __name__ == "__main__":
    main()
