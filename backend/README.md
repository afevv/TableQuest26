# TableQuest backend

Python **FastAPI** app between the website, the MongoDB Atlas database and (later) the Pico.
It is one app split into one folder per service from the proposal, so each can become its own container later:

| Folder | Service | Does |
|---|---|---|
| `app/gateway/` | API gateway | Login, user, settings, reminders |
| `app/quests/` | Quest service | Quest paths (stages), progress, completing quests, XP and levels |
| *(next sprint)* | Scheduler, Desk, Statistics | Pico alerts over MQTT, desk height, weekly review |

The data model is in the project doc `tablequest-data-model.md` (v4).

## Run it on your PC (Windows PowerShell)

```powershell
cd backend
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
copy .env.example .env      # then put the real database user and password in .env
uvicorn app.main:app --reload
```

Open **http://localhost:8000/docs** to see and try every endpoint.
Check **http://localhost:8000/health**: it should say `"database": "connected"`.

If `/health` times out: in Atlas → **Network Access**, add your current IP address.

## Run the tests

```powershell
pytest
```

The tests use an in-memory database, so they never change the real data.

## Run it in Docker

```powershell
docker build -t tablequest-backend .
docker run --env-file .env -p 8000:8000 tablequest-backend
```

## Endpoints (for the frontend)

All IDs are text. Errors come back as `{"detail": "..."}`.

### Login and user
| Method | URL | Send | Get back |
|---|---|---|---|
| POST | `/auth/login` | `{"companyId": "Linak-067"}` | The user (404 if unknown) |
| GET | `/users/{userId}` | – | The user |

User example (shortened):
```json
{
  "id": "6a0000000000000000000001",
  "companyId": "Linak-067",
  "name": "Andrei U.",
  "department": "Engineering",
  "settings": { "alertMode": "both", "steadyLight": true, "alertIntervalMin": 45,
                "workStart": "08:00", "shiftHours": 8,
                "water": { "goalMl": 2500, "perAlertMl": 350, "glassSizeMl": 300 } },
  "progress": { "exercise": { "totalXp": 120, "level": 3, "xp": 20, "needed": 70 },
                "social":   { "totalXp": 60,  "level": 2, "xp": 10, "needed": 50 } },
  "reminders": [ { "id": "...", "time": "12:30", "text": "Call mom", "enabled": true } ]
}
```
Only `totalXp` is stored; `level`, `xp` and `needed` are worked out from it.

### Settings
| Method | URL | Send | Get back |
|---|---|---|---|
| GET | `/users/{userId}/settings` | – | settings |
| PUT | `/users/{userId}/settings` | the full settings object | saved settings (422 if a value is wrong) |

### Reminders
| Method | URL | Send |
|---|---|---|
| GET / POST | `/users/{userId}/reminders` | POST: `{"time": "12:30", "text": "Call mom", "enabled": true}` |
| PUT / DELETE | `/users/{userId}/reminders/{reminderId}` | PUT: same as POST |

### Quests
| Method | URL | Get back |
|---|---|---|
| GET | `/quests?type=exercise` (or `social`) | The path: `{ type, units: [ { id, title, order, emoji, quests: [...] } ] }` – 5 stages, each 4 quests + a trophy |
| GET | `/quests/{slug}` | One quest (title, description, alternative, guideSteps, muscleWiki, durationMin, xpReward, …) |
| GET | `/users/{userId}/quests/progress?type=exercise` | `{ completed: [slugs], current, level: { totalXp, level, xp, needed } }` |
| POST | `/users/{userId}/quests/{slug}/complete` | `{ slug, xpAwarded, leveledUp, level }` – 409 if it is not the next node or already done |

Complete body (optional): `{"moodRating": 1-5}`.

Rules (same as the frontend, `src/data/questSettings.js`):
- Quests are done in order; a trophy ends each stage and gives 0 XP.
- XP per quest by stage: 25, 35, 45, 60, 75.
- XP needed to leave each level: 50, 50, 70, 70, 90, 90, 120, 120, then 300 for every level after.
