# TableQuest Backend

The backend is the bridge between the frontend and the database: the frontend never talks to the database directly. Every request goes through the backend, which checks that the user is logged in, applies the game rules (XP, levels, quest order, the department race) and then reads or saves the data.

Built with FastAPI (Python), MongoDB Atlas and Clerk for login.

> Admin mode, the quest editor and their endpoints are explained in `READMEAdmin.md`.

---

## Before you start

You need:

- Python 3.12 or newer
- Access to the team's MongoDB Atlas database (ask David for the connection string)
- The Clerk issuer of our Clerk app (below)

### The `.env` file

The backend reads its settings from `backend/.env`. This file is **not** in git, because it
contains the database password. Copy `.env.example` to `.env` and fill it in:

| Variable | Required | What to put |
|---|---|---|
| `MONGO_URI` | Yes | The Atlas connection string. Never commit it. |
| `MONGO_DB` | No (default `tablequest`) | The database name |
| `CLERK_ISSUER` | Yes | `https://set-ant-9466.clerk.accounts.dev` |

If `CLERK_ISSUER` is missing, the backend does not start and shows `clerk_issuer: Field required`.

### About Clerk

- **What Clerk does:** Clerk handles signing up and logging in. Users sign in on the web page
  through Clerk, so our backend never sees or stores passwords.
- **How the backend knows who you are:** after you sign in, the frontend sends a Clerk token with
  every request. The backend checks that token with Clerk's public keys, which it finds using
  `CLERK_ISSUER`. If the token is missing, fake or expired, the backend answers `401`.
- **The frontend needs its own key:** add `VITE_CLERK_PUBLISHABLE_KEY` to `frontend/.env`.
  Without it, the login page does not work.
- **Clerk users and database users are linked, but separate:**
    - A user is saved in our database (`users` collection) the first time they sign in on the
      page. Their `authId` is their Clerk user id.
    - Deleting a user in Atlas does **not** delete them in Clerk. The next time they sign in,
      they are created again from zero (level 1, default settings).
    - Deleting a user in Clerk does **not** delete their data in Atlas.
- **Admins are set in our database, not in Clerk:** the `role` field in Atlas decides who is an
  admin.
- **Who manages Clerk:** _write here who_ set up the Clerk account. Ask them for access to the
  Clerk dashboard.

---

## How to run it

From the `backend` folder:

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

The backend runs at http://localhost:8000. Check it works at http://localhost:8000/health.
All endpoints can be tried at http://localhost:8000/docs.

The frontend must be running at http://localhost:5173 to talk to the backend.

## How to run the tests

```powershell
pytest
```

The tests use a fake database in memory: they never touch Atlas and do not need a login.

---

## Folders and files

- **app/**: It is the whole backend program, everything   that runs when you start the server is here.
    - **desk/**: The standing desk.
        - `models.py`: Contains a structure of the desk data and race results.
        - `router.py`: Endpoints/routes to move the desk and to see the department race.
    - **quests/**: Quests and XP system.
        - `models.py`: Contains a structure of quest data.
        - `progression.py`: The game rules: XP, levels, etc.
        - `router.py`: Endpoints to see the quest paths, complete quests, etc.
    - **Users/**: The users and their login
        - `auth.py`: Checks the Clerk login token, finds the logged in user, checks for admins and builds a new user.
        - `models.py`: Contain the structure of the user data.
        - `router.py`: Endpoints for login, settings, department, reminders, colleague list and admin tools.
    - `common.py`: small helpers shared by all routes.
    - `config.py`: reads the .env file
    - `db.py`: Opens the connection to Atlas and hands it to each route.
    - `main.py`: The starting point of the backend. It creates the server, adds all the routes, allows the web page to send requests to the backend, and has the /health route to check that the backend is running and connected to the database.
- **docker/**: files to run backend inside Docker, not used yet.
    - `Dockerfile`: The recipe to build the backend into a container.
    - `Dockerfile.dockerignore`: what must stay out of the container
    - `requirements.txt`: the list of Python packages the backend needs. Everyone uses it.
- **tests/**: automatic checks that the backend works, with a fake database.
    - `__init__.py`:  empty on purpose. It lets pytest find the app folder.
    - `conftest.py`: prepares the fake world.
    - `test_app.py`: the 9 tests; a new user gets default values, a quest gives XP, quess must be done in order, the level math and desk movement, plus 4 admin tests (see `READMEAdmin.md`).
- `.env.example`: a sample .env with fake values. Copy to .env
- `.gitignore`: what git never uploads.
- `requirements-dev.txt`: requirements.txt plus the testing tools.

---

## Endpoints

An endpoint (or route) is an address the web page calls to get or save something.

- **Method:** `GET` = get data, `POST` = create or do something, `PUT` = change something,
  `DELETE` = remove something.
- **Login needed:** `Yes` = only logged-in users, `Admin` = only admins.

| Method | URL | Login needed | File | What it does |
|---|---|---|---|---|
| GET | `/health` | No | `main.py` | Checks that the backend is running and connected to the database |
| GET | `/config` | No | `Users/router.py` | Gives the game settings: XP per level, departments, milestones |
| POST | `/login` | Yes | `Users/router.py` | Creates the user the first time they sign in, then returns their profile |
| GET | `/me` | Yes | `Users/router.py` | Returns your profile (the page does not use it yet) |
| GET | `/users` | Yes | `Users/router.py` | Lists the other users, to pick a colleague for social quests |
| PUT | `/me/settings` | Yes | `Users/router.py` | Saves your settings (alerts, work hours, water) |
| PUT | `/me/department` | Yes | `Users/router.py` | Saves your department |
| POST | `/me/reminders` | Yes | `Users/router.py` | Adds a reminder |
| PUT | `/me/reminders/{reminder_id}` | Yes | `Users/router.py` | Changes a reminder |
| DELETE | `/me/reminders/{reminder_id}` | Yes | `Users/router.py` | Deletes a reminder (the page has no button for it yet) |
| POST | `/admin/xp` | Admin | `Users/router.py` | Gives the admin extra XP, to test levels |
| POST | `/admin/milestones` | Admin | `Users/router.py` | Adds a milestone to the space journey |
| DELETE | `/admin/milestones/{milestone_id}` | Admin | `Users/router.py` | Deletes a milestone from the space journey |
| GET | `/paths/{path}` | No | `quests/router.py` | Gives all the quests of one path (exercise or social) |
| POST | `/me/quests/{quest_id}/complete` | Yes | `quests/router.py` | Completes a quest and gives XP. Quests must be done in order |
| GET | `/me/people` | Yes | `quests/router.py` | Shows the colleagues you did social quests with this week |
| POST | `/me/desk/move` | Yes | `desk/router.py` | Moves your desk up or down. Each move adds meters to your department |
| GET | `/race` | Yes | `desk/router.py` | Shows this month's race between departments |

---

## Database (MongoDB Atlas)

The database is split into **collections** (like tables). Each collection holds **documents**
(like rows).

| Collection | What it stores |
|---|---|
| `users` | One per person: name, settings (water too), XP, desk, reminders |
| `quests` | All the quests of both paths |
| `questLogs` | One for every quest someone completes |
| `deskMoves` | One for every desk move. Used for the race |
| `gameConfig` | One document with all the game settings (levels, departments, milestones…) |

### Making someone an admin

There is no button for this in the app. Do it by hand in Atlas:

1. Open the `users` collection.
2. Find the person by their `name`.
3. Change `"role": "user"` to `"role": "admin"` and save.

---

## Common problems

| Problem | Fix |
|---|---|
| `clerk_issuer: Field required` when starting | Add `CLERK_ISSUER` to `backend/.env` (see above) |
| `pytest` says `No module named 'app'` | Run it from the `backend` folder, and don't delete `tests/__init__.py` |
| The page stays on "Loading…" | The backend is not running. Start it and check http://localhost:8000/health |
| `Admins only` error | Your user is not an admin. See "Making someone an admin" |
| `Invalid or missing session token` | You are not logged in. Sign in again on the page |
