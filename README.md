# TableQuest

TableQuest is a website for people with a standing desk. When it's time for a break, the Pico on the desk lights up and beeps. The user then does a short exercise or social quest on the website and gets XP for it.

| Part | Built with | What it does |
|---|---|---|
| Website | React, Vite, Tailwind CSS, DaisyUI | The pages the user sees |
| Controller | JavaScript | The website's logic: backend requests, quest alarms, water plan, Pico link |
| Backend | FastAPI (Python) | Login check, game rules, reading and saving data |
| Database | MongoDB Atlas | Users, quests, XP, desk moves, game settings |
| Login | Clerk | Sign up and log in. We never see or store passwords |
| Desk simulator | Python | A copy of the LINAK desk API, so we can work without a real desk |
| Pico | Raspberry Pi Pico W (C++) | The device on the desk: screen, light, buzzer and button |

For a short step-by-step setup, see [RUN_GUIDE.md](RUN_GUIDE.md).

## Contents

1. [Setup](#setup)
2. [How to run it](#how-to-run-it)
3. [Folders](#folders)
4. [Endpoints](#endpoints)
5. [Database](#database)
6. [Admin mode](#admin-mode)
7. [Pico](#pico)
8. [Tests](#tests)
9. [Git rules](#git-rules)
10. [Common problems](#common-problems)

## Setup

You need Python 3.12 or newer, Node.js, and the connection string for the team's Atlas database (ask David).

### .env files

The backend and the website each read their settings from a `.env` file. These files hold passwords, so they are not in git. Copy `.env.example` to `.env` in the same folder and fill it in.

`backend/.env`

| Variable | Required | Value |
|---|---|---|
| `MONGO_URI` | Yes | The Atlas connection string. Never commit it |
| `MONGO_DB` | No, default `tablequest` | The database name |
| `CLERK_ISSUER` | Yes | `https://set-ant-9466.clerk.accounts.dev` |
| `DESK_API_URL` | No | Where the desk API runs. For the simulator: `http://127.0.0.1:8001` |
| `DESK_API_KEY` | Yes | The desk API key. The one in `.env.example` works with the simulator |
| `DESK_ID` | No | The desk used when a user hasn't picked one |
| `DESK_TIMEOUT_SECONDS` | No, default 1 | How long to wait for the desk API |
| `DESK_MIN_POSITION_MM`, `DESK_MAX_POSITION_MM` | No, default 680 and 1320 | The lowest and highest desk height allowed |

`frontend/.env`

| Variable | Value |
|---|---|
| `VITE_API_URL` | Where the backend runs: `http://localhost:8000` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Our Clerk publishable key. The login page doesn't work without it |

### Clerk

After you sign in, the website sends a Clerk token with every request. The backend checks the token against Clerk's public keys, which it finds through `CLERK_ISSUER`. A missing, fake or expired token gets `401`.

A user is saved in our `users` collection the first time they sign in, with their Clerk user id as `authId`. The two stay separate after that. Deleting someone in Atlas doesn't delete them in Clerk, so the next time they sign in they start again from level 1. Deleting someone in Clerk doesn't delete their data in Atlas.

Admins are set in our database, not in Clerk. See [Admin mode](#admin-mode).

### Admin password

The whole team shares one admin password, saved in the database, so only one person has to set it. From the `backend` folder:

```powershell
.venv\Scripts\python -m scripts.set_admin_password
```

It asks for the password twice and saves a hash of it, never the password itself. Run it again to change the password. Until it has been set, nobody can become an admin.

## How to run it

### run.cmd

From the project folder, run:

```powershell
.\run.cmd
```

You can also double-click it in Windows File Explorer (not in VS Code). It opens three windows and then the website:

| Window | Address |
|---|---|
| TableQuest Desk Simulator | http://localhost:8001 |
| TableQuest Backend | http://localhost:8000 |
| TableQuest Frontend | http://localhost:5173 |

Close the three windows to stop it.

### Docker

With Docker you don't need Python or Node installed, only Docker Desktop and the two `.env` files.

```powershell
docker compose up --build
```

This starts the simulator, the backend and the website. Open http://localhost:5173 when it's ready. To stop it, press Ctrl+C and run `docker compose down`. After changing the code, run the first command again.

### By hand

Backend, from the `backend` folder (the first three lines only the first time):

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

The backend runs at http://localhost:8000. http://localhost:8000/health shows if it's working, and http://localhost:8000/docs lets you try every endpoint.

Website, from the `frontend` folder:

```powershell
npm.cmd install
npm.cmd run dev
```

Desk simulator, from the `api-simulator` folder:

```powershell
python simulator\main.py --port 8001
```

## Folders

- `run.cmd` starts the simulator, the backend and the website. `test.cmd` runs the backend and controller tests.
- `docker-compose.yml` starts the same three parts in Docker.
- `docker/` has the Dockerfiles for the backend and the website, each with its own `.dockerignore`.
- `api-simulator/` is the desk simulator from the course. It runs on port 8001.
- `backend/`
    - `app/` is the backend program.
        - `desk/`: choosing, reading and moving your desk, and the department race. `service.py` talks to the simulator or the real desk and keeps the height in the allowed range.
        - `quests/`: the quest paths, completing quests, quest buddies and the quest editor. `progression.py` has the game rules (XP, levels, quest order).
        - `users/`: login, settings, departments, reminders and the admin tools. `auth.py` checks the Clerk token and finds the logged-in user.
        - `common.py` has small shared helpers, `config.py` reads `.env`, `db.py` connects to Atlas, and `main.py` starts the server.
    - `scripts/` has one-time setup scripts. Run them from `backend` with `.venv\Scripts\python -m scripts.<name>`.
        - `set_admin_password.py` saves the admin password hash.
        - `set_milestones.py` saves the Space Journey stops.
        - `set_social_quests.py` rewrites the social quests and keeps everyone's progress.
        - `set_desk_quest.py` makes the Low-table squats quest check that the desk was lowered.
    - `tests/` has the backend tests.
    - `requirements.txt` has the Python packages the backend needs. `requirements-dev.txt` adds the testing tools.
- `controller/` is the website's logic, kept apart from the pages.
    - `backend/`: `api.js` sends requests to the backend. `useBackend.js` loads the user, the game settings and the quest paths.
    - `pico/picoBridge.js`: the USB link to the Pico.
    - `quests/`: quest alarms and quest progress.
    - `spaceJourney/`: distances and stops for the Space Journey.
    - `storage/`: small things saved in the browser.
    - `water/waterPlan.js`: how many water alerts you get and when.
    - `tests/`: tests for the files above.
- `frontend/` is the website.
    - `src/pages/`: one file per page (Home, Space Journey, Department Race, Settings, Help, Report and Introduction).
    - `src/components/`: one folder per page, plus `common/` for parts used on several pages, like the sidebar.
    - `src/assets/`: images and icons.
- `Pico/` is the Pico program.
    - `Pico.cpp` is the main program. `config.h` has the pins and timings, and `json.h` reads the messages from the website.
    - `alerts/`: what the Pico does for each alert (welcome, water, reminders, quests). They all build on `alert.h`, which holds what every alert has in common.
    - `drivers/`: the screen, light, buzzer, button and USB link.
    - `tests/`: tests that run on a normal computer, with fake Pico libraries in `tests/fake/`.

## Endpoints

The backend has public health and configuration routes, signed-in routes for profiles, settings, reminders, quests and desk controls, and admin routes for reports and editing game data. The quest editor returns the updated list after each change.

For the full route list and a way to try requests, open [the FastAPI docs](http://localhost:8000/docs) while the backend is running. The route handlers are in `backend/app/users/router.py`, `backend/app/quests/router.py` and `backend/app/desk/router.py`.

## Database

MongoDB stores data in collections (like tables), and each collection holds documents (like rows).

| Collection | What it stores |
|---|---|
| `users` | One per person: name, role, admin mode, settings, XP, desk, reminders |
| `quests` | The quests of both paths. Hidden quests have `"active": false` |
| `questLogs` | One per completed quest |
| `deskMoves` | One per desk move, used for the race and the report |
| `gameConfig` | One document with the game settings: levels, departments, milestones and the admin password hash |

## Admin mode

### Becoming an admin

Turn on the Administrator switch at the bottom of the sidebar, type the admin password in the popup and press Activate admin mode. You only type the password once. After that, the switch just turns admin mode on and off.

You can also make someone an admin in Atlas by changing `"role": "user"` to `"role": "admin"` in their `users` document. `role` says whether you are allowed to be an admin, and the backend checks it on every admin action. `adminMode` only says whether you want to see the admin tools right now.

### What admin mode adds

| Page | Extra tools |
|---|---|
| Sidebar | A link to the Report page |
| Report | Statistics, a PDF download, the live simulator desks and the quest editor |
| Home | Ring now (test) in the quest banner |
| Space Journey | Edit stops |

Turn the switch off to see the app as a normal user, for example in a demo.

### Editing quests

Open Edit quests on the Report page and pick the exercise or social path.

On the Quests tab, ↑ and ↓ move a quest inside its stage, Hide and Show take it off the path or bring it back, and Edit changes its name, duration, XP, description, alternative, guide steps (one per line), MuscleWiki link and desk lowering. Add quest puts a new quest at the end of the stage, before the trophy. Trophies can be edited but not moved or hidden.

On the Levels tab you set the level names, which belong to that path, and the XP for each level, which both paths share.

Keep in mind:

- Quests are hidden, never deleted. Deleting a quest would leave the history of everyone who completed it pointing at nothing.
- The app always gives you the first quest you haven't done. A new quest in Stage 1 goes to everyone next, even people already in Stage 3.
- Levels are worked out from total XP, so changing the level XP changes everyone's level straight away. Nobody loses XP.

## Pico

The Pico sits on the desk and is plugged into the computer by USB. The website tells it what to do, so the website has to stay open in Chrome or Edge (other browsers can't use USB devices).

- When a quest is ready, it beeps and lights up for ten seconds, then shows "QUEST" until the button is pressed.
- It shows the user's own reminders, like "Take your pill", at the time they set.
- It reminds the user to drink water.
- It shows a welcome message and plays a sound when the user logs in.

It follows the user's settings, so if they turn off the sound or the light on the website, the Pico does too. One press of the button clears the screen.

To put the program on the Pico, build it with the Raspberry Pi Pico extension in VS Code, hold BOOTSEL while plugging the Pico in, and drag `Pico/build/Pico.uf2` onto it. You only need to do this again when the Pico code changes.

To connect it, open Settings on the website and press Connect desk (USB). The Desk device card then says "Connected via USB".

## Tests

The tests run on every pull request, and the website is built to check that it still compiles (see `.github/workflows/tests.yml`).

Run backend tests from `backend` with `.venv\Scripts\python -m pytest`, or use `test.cmd` from the project folder. Controller tests run with `npm.cmd test` from `frontend`. Pico tests need g++ and can be built from `Pico` with:

```powershell
g++ -std=c++17 -I tests/fake -I . -I alerts -I drivers -o pico_tests tests/test_pico.cpp
.\pico_tests
```

The backend tests use a fake in-memory database, so they don't touch Atlas. Test files are in `backend/tests/`, `controller/tests/` and `Pico/tests/`.

`tests/__init__.py` is empty on purpose: it lets pytest find the `app` folder.

### Coverage

```powershell
.venv\Scripts\python -m pytest --cov=app
```

This prints the share of each backend file's lines that the tests run. We aim for 90% or more. It also makes a `.coverage` file, which you can delete and should never commit.

### Input rules and error codes

| Field | Rule |
|---|---|
| Reminder `time` and settings `workStart` | A real time, `HH:MM`, from `00:00` to `23:59` |
| Water `goalMl`, `perAlertMl`, `glassSizeMl` | More than 0 |
| Department | One of the departments in `gameConfig` |

| Code | Meaning |
|---|---|
| `400` | Not allowed, like an unknown department or hiding a trophy |
| `401` | Not logged in |
| `403` | Logged in, but this needs an admin |
| `404` | It doesn't exist |
| `409` | Not possible right now, like a quest that is still locked |
| `422` | Wrong format, like the time `"banana"` |

## Git rules

- Work on your own branch and merge into `main` through a pull request.
- Never commit `.env` files or `.coverage`.
- `.vscode/settings.json` should only contain `"css.lint.unknownAtRules": "ignore",` when you commit. Lines for your own computer, like the Pico `cmake` path, break the project for everyone else.

## Common problems

| Problem | Fix |
|---|---|
| `clerk_issuer: Field required` on start | Add `CLERK_ISSUER` to `backend/.env` |
| The page stays on "Loading…" | The backend isn't running. Start it and check http://localhost:8000/health |
| `Invalid or missing session token` | Sign in again |
| `Admins only` | You aren't an admin. See [Admin mode](#admin-mode) |
| "Wrong password" in the admin popup | Ask the team, or set a new one with `python -m scripts.set_admin_password` |
| Nobody can become an admin | The password was never set. Run `python -m scripts.set_admin_password` |
| Double-clicking `run.cmd` does nothing | Do it in Windows File Explorer, not VS Code, or run `.\run.cmd` |
| "address already in use" | It's already running. Close the old windows first |
| A code change doesn't show, even after F5 | Close the windows and start `run.cmd` again |
| A user is sent back to an earlier quest | A quest was added or shown in an earlier stage. That's expected |
| `422` when saving settings or a reminder | A value breaks the [input rules](#input-rules-and-error-codes) |
| `pytest` says `No module named 'app'` | Run it from `backend`, and keep `tests/__init__.py` |
| `--cov` isn't recognized | Run `pip install -r requirements-dev.txt` again |
