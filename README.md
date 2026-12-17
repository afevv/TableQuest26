# TableQuest

TableQuest turns an ordinary workday into a game that builds healthier habits. The desk reminds
you to take a break, sends you to a short physical or social quest, and you earn XP and level up.

| Part | Built with | What it does |
|---|---|---|
| Website | React, Vite, Tailwind CSS, DaisyUI | Everything the user sees and clicks |
| Controller | JavaScript | The website's logic: talking to the backend, quest alarms, water plan, Pico link |
| Backend | FastAPI (Python) | Checks the login, applies the game rules, reads and saves the data |
| Database | MongoDB Atlas | Users, quests, XP, desk moves, game settings |
| Login | Clerk | Signing up and logging in. We never see or store passwords |
| Desk simulator | Python | A copy of the LINAK desk API, so we can work without a real desk |
| Pico | Raspberry Pi Pico (C++) | The device on the desk: screen, light, buzzer and button |

---

## Contents

1. [Before you start](#before-you-start)
2. [How to run it](#how-to-run-it)
3. [Folders and files](#folders-and-files)
4. [Endpoints](#endpoints)
5. [Database](#database)
6. [Admin mode](#admin-mode)
7. [Pico desk alerts](#pico-desk-alerts)
8. [Testing](#testing)
9. [Version control rules](#version-control-rules)
10. [Common problems](#common-problems)

---

## Before you start

You need:

- Python 3.12 or newer, and Node.js
- Access to the team's MongoDB Atlas database (ask David for the connection string)
- The backend and website dependencies installed (see [Start each part by hand](#start-each-part-by-hand))

### The `.env` files

Each part reads its settings from a `.env` file. These files are **not** in git, because they hold
passwords. Copy the `.env.example` next to them to `.env` and fill it in.

**`backend/.env`**

| Variable | Required | What to put |
|---|---|---|
| `MONGO_URI` | Yes | The Atlas connection string. Never commit it |
| `MONGO_DB` | No (default `tablequest`) | The database name |
| `CLERK_ISSUER` | Yes | `https://set-ant-9466.clerk.accounts.dev` |
| `DESK_PROVIDER` | No (default `simulator`) | `simulator` or `linak` (the real desk box) |
| `DESK_API_URL` | No | Where the desk API runs. The simulator is `http://127.0.0.1:8001` |
| `DESK_API_KEY` | Yes | The desk API key (the one in `.env.example` works with the simulator) |
| `DESK_ID` | No | The desk used when a user has not chosen one |
| `DESK_MIN_POSITION_MM`, `DESK_MAX_POSITION_MM` | No (680 and 1320) | The lowest and highest desk height allowed |

**`frontend/.env`**

| Variable | What to put |
|---|---|
| `VITE_API_URL` | Where the backend runs: `http://localhost:8000` |
| `VITE_CLERK_PUBLISHABLE_KEY` | Our Clerk publishable key. Without it, the login page does not work |

### About Clerk

- **How the backend knows who you are:** after you sign in, the website sends a Clerk token with
  every request. The backend checks that token with Clerk's public keys, which it finds using
  `CLERK_ISSUER`. If the token is missing, fake or expired, the backend answers `401`.
- **Clerk users and database users are linked, but separate:**
    - A user is saved in our database (`users` collection) the first time they sign in. Their
      `authId` is their Clerk user id.
    - Deleting a user in Atlas does **not** delete them in Clerk. The next time they sign in, they
      are created again from zero (level 1, default settings).
    - Deleting a user in Clerk does **not** delete their data in Atlas.
- **Admins are set in our database, not in Clerk** (see [Admin mode](#admin-mode)).
- **Who manages Clerk:** _write here who_ set up the Clerk account. Ask them for access to the
  Clerk dashboard.

### Set the admin password (only once for the whole team)

The admin password is saved in the database, so the whole team shares it. Only one person needs to
set it. From the `backend` folder:

```powershell
.venv\Scripts\python set_admin_password.py
```

It asks for the password twice (you don't see what you type) and saves it.

- **The password is never saved as text.** The database keeps a **hash**: a scrambled version that
  cannot be turned back into the password. When someone types a password, the backend scrambles it
  the same way and compares.
- **To change the password**, run the same command again.
- Until a password is set, nobody can become an admin from the page.

---

## How to run it

### With `run.cmd` (easiest)

Double-click `run.cmd` in the project folder (in **Windows File Explorer**, not in VS Code), or run
it from a terminal:

```powershell
.\run.cmd
```

It opens three windows and then the web page:

| Window | What runs | Address |
|---|---|---|
| TableQuest Desk Simulator | The desk simulator | http://localhost:8001 |
| TableQuest Backend | The backend | http://localhost:8000 |
| TableQuest Frontend | The web page | http://localhost:5173 |

To stop it, close the three windows.

### With Docker

Docker is another way to start the project. Instead of installing Python and Node on your computer, Docker starts everything inside small containers, so the only thing you need is Docker Desktop. You still need the two `.env` files described above, because they hold the passwords for the database and the login.

To start it, open Docker Desktop, go to the project folder in a terminal and run `docker compose up --build`. This starts three things at the same time: the desk simulator, the backend and the web page. When it is ready, open http://localhost:5173 in the browser and use the website as normal.

To stop it, press Ctrl+C in the terminal and then run `docker compose down`. If you change the code, start it again with the same command so Docker picks up the changes.

### Start each part by hand

The first time, install the dependencies.

**Backend**, from the `backend` folder:

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

The backend runs at http://localhost:8000. Check it works at http://localhost:8000/health. All
endpoints can be tried at http://localhost:8000/docs.

**Website**, from the `frontend` folder:

```powershell
npm.cmd install
npm.cmd run dev
```

**Desk simulator**, from the `api-simulator` folder:

```powershell
python simulator\main.py --port 8001
```

---

## Folders and files

- `run.cmd`: starts the desk simulator, the backend and the website, then opens the web page.
- `docker-compose.yml`: starts the same three parts inside Docker.
- **api-simulator/**: the desk simulator, a copy of the LINAK desk API that runs on port 8001.
- **backend/**
    - **app/**: the whole backend program. Everything that runs when you start the server is here.
        - **desk/**: the standing desk.
            - `models.py`: the structure of the desk data and the race results.
            - `router.py`: endpoints to choose, read and move your desk, and to see the department
              race.
            - `service.py`: talks to the desk API (simulator or real desk) and keeps the height
              inside the allowed range.
        - **quests/**: quests and the XP system.
            - `models.py`: the structure of the quest data and of the quest editor requests.
            - `progression.py`: the game rules: XP, levels, quest order.
            - `router.py`: endpoints to see the quest paths, complete quests, see your quest
              buddies, and the admin quest editor.
        - **Users/**: the users and their login.
            - `auth.py`: checks the Clerk login token, finds the logged-in user, checks for admins
              and builds a new user.
            - `models.py`: the structure of the user data, and the rules for times, water amounts
              and reminders.
            - `router.py`: endpoints for login, settings, department, reminders, colleague list
              and admin tools.
        - `common.py`: small helpers shared by all routes, like `hash_password()`.
        - `config.py`: reads the `.env` file.
        - `db.py`: opens the connection to Atlas and hands it to each route.
        - `main.py`: the starting point. It creates the server, adds all the routes, lets the web
          page send requests to the backend, and has `/health`.
    - **docker/**: files to run the backend inside Docker.
        - `Dockerfile`: the recipe to build the backend into a container.
        - `Dockerfile.dockerignore`: what must stay out of the container.
        - `requirements.txt`: the Python packages the backend needs to run.
    - **tests/**: automatic checks that the backend works (see [Testing](#testing)).
    - `set_admin_password.py`: asks for the admin password and saves its hash.
    - `set_milestones.py`: saves the Space Journey stops in the database.
    - `set_social_quests.py`: rewrites the social path quests, keeping everyone's progress.
    - `requirements-dev.txt`: `requirements.txt` plus the testing tools (pytest, pytest-cov).
    - `.env.example`: a sample `.env` with fake values.
- **controller/**: the website's logic, kept apart from the pages.
    - `backend/`: `api.js` sends requests to the backend. `useBackend.js` loads the user, the game
      settings and the quest paths, and handles admin mode.
    - `pico/picoBridge.js`: the USB link between the website and the Pico.
    - `quests/`: the quest alarms and the quest progress.
    - `spaceJourney/`: the Space Journey maths (distances, stops, progress).
    - `storage/`: small things saved in the browser.
    - `water/waterPlan.js`: how many water alerts you get and when.
- **frontend/**: the website.
    - **src/pages/**: one file per page: Home, Space Journey, Department Race, Settings, Help,
      Report (admin only) and the Introduction page.
    - **src/components/**: the pieces the pages are built from, like the Sidebar, the quest path,
      the admin password popup and the quest editor.
    - **src/assets/**: images and icons.
- **Pico/**: the Pico program (C++). See [Pico desk alerts](#pico-desk-alerts).

---

## Endpoints

An endpoint (or route) is an address the web page calls to get or save something.

- **Method:** `GET` = get data, `POST` = create or do something, `PUT` = change something,
  `DELETE` = remove something.
- **Login needed:** `No` = anyone, `Yes` = only logged-in users, `Admin` = only admins.

### Users and settings

| Method | URL | Login needed | File | What it does |
|---|---|---|---|---|
| GET | `/health` | No | `main.py` | Checks that the backend is running and connected to the database |
| GET | `/config` | No | `Users/router.py` | Gives the game settings: XP per level, departments, milestones |
| POST | `/login` | Yes | `Users/router.py` | Creates the user the first time they sign in, then returns their profile |
| GET | `/me` | Yes | `Users/router.py` | Returns your profile |
| GET | `/users` | Yes | `Users/router.py` | Lists the other users and their next quests, to pick a quest buddy |
| PUT | `/me/settings` | Yes | `Users/router.py` | Saves your settings (alerts, work hours, water) |
| PUT | `/me/department` | Yes | `Users/router.py` | Saves your department. Unknown departments give `400` |
| POST | `/me/reminders` | Yes | `Users/router.py` | Adds a reminder |
| PUT | `/me/reminders/{reminder_id}` | Yes | `Users/router.py` | Changes a reminder. A reminder that doesn't exist gives `404` |
| DELETE | `/me/reminders/{reminder_id}` | Yes | `Users/router.py` | Deletes a reminder |

### Quests

| Method | URL | Login needed | File | What it does |
|---|---|---|---|---|
| GET | `/paths/{path}` | No | `quests/router.py` | Gives all the visible quests of one path (exercise or social) |
| POST | `/me/quests/{quest_id}/complete` | Yes | `quests/router.py` | Completes a quest and gives XP. Quests must be done in order. For desk quests, it checks the desk was really lowered |
| GET | `/me/people` | Yes | `quests/router.py` | Shows the colleagues you did quests with this week |

### Desk

| Method | URL | Login needed | File | What it does |
|---|---|---|---|---|
| GET | `/desks` | Yes | `desk/router.py` | Lists the desks the desk API knows |
| GET | `/desks/{desk_id}` | Yes | `desk/router.py` | Gives one desk's data |
| GET | `/me/desk` | Yes | `desk/router.py` | Gives your desk, its height and the allowed height range. No desk gives `400` |
| PUT | `/me/desk-assignment` | Yes | `desk/router.py` | Chooses your desk. A desk that doesn't exist gives `404` |
| PUT | `/me/desk/position` | Yes | `desk/router.py` | Moves your desk to a height in mm, inside the allowed range |
| POST | `/me/desk/move` | Yes | `desk/router.py` | Counts a desk move up or down. Each move adds meters to your department |
| GET | `/race` | Yes | `desk/router.py` | Shows this month's race between departments |

### Admin

| Method | URL | Login needed | File | What it does |
|---|---|---|---|---|
| POST | `/admin/login` | Yes | `Users/router.py` | Checks the admin password. If it is right, you become an admin and admin mode turns on |
| PUT | `/me/admin-mode` | Admin | `Users/router.py` | Turns admin mode on or off |
| POST | `/admin/xp` | Admin | `Users/router.py` | Gives the admin extra XP, to test levels |
| POST | `/admin/milestones` | Admin | `Users/router.py` | Adds a stop to the Space Journey |
| DELETE | `/admin/milestones/{milestone_id}` | Admin | `Users/router.py` | Deletes a stop from the Space Journey |
| GET | `/admin/quests/{path}` | Admin | `quests/router.py` | Gives all quests of a path, hidden ones included |
| POST | `/admin/quests` | Admin | `quests/router.py` | Adds a quest to a stage, before its trophy |
| PUT | `/admin/quests/{quest_id}` | Admin | `quests/router.py` | Changes a quest's text and XP |
| PUT | `/admin/quests/{quest_id}/active` | Admin | `quests/router.py` | Hides or shows a quest |
| POST | `/admin/quests/{quest_id}/move` | Admin | `quests/router.py` | Moves a quest up or down inside its stage |
| PUT | `/admin/levels/{path}` | Admin | `quests/router.py` | Saves the level names of a path and the XP of each level |

All the quest editor endpoints answer with the whole updated list, so the editor just shows what
the backend sends back.

---

## Database

The database (MongoDB Atlas) is split into **collections** (like tables). Each collection holds
**documents** (like rows).

| Collection | What it stores |
|---|---|
| `users` | One per person: name, role, admin mode, settings (water too), XP, desk, reminders |
| `quests` | All the quests of both paths. Hidden quests have `"active": false` |
| `questLogs` | One for every quest someone completes |
| `deskMoves` | One for every desk move. Used for the race |
| `gameConfig` | One document with all the game settings: levels, departments, race, milestones, and the admin password hash |

---

## Admin mode

### Becoming an admin

1. At the bottom of the sidebar there is **Administrator** with a switch.
2. Turn the switch on. A popup asks for the admin password.
3. Type it and press **Activate admin mode**. You are now an admin.

You only type the password **once**. After that the switch just turns admin mode on and off.

You can also make someone an admin by hand in Atlas: open `users`, find the person and change
`"role": "user"` to `"role": "admin"`.

- **`role` vs `adminMode`:** `role` says if you are *allowed* to be an admin (the backend checks it
  on every admin action). `adminMode` only says if you *want* to see the admin tools right now.

### What admin mode shows

| Page | Extra tools |
|---|---|
| Sidebar | The **Report** page |
| Home | **✎ Edit quests** button, **+ Add XP** in the level box, **Ring now (test)** in the quest banner |
| Space Journey | **Edit stops** (add and delete milestones) |

Turn the switch off to see the app like a normal user (useful for testing or a demo).

### Edit quests

Press **✎ Edit quests** on Home. It edits the path you are looking at (exercise or social).

- **Quests tab:** every stage with its quests.
    - **↑ ↓** move a quest inside its stage.
    - **Hide / Show** removes a quest from the path, or brings it back.
    - **Edit** changes the name, duration, XP, description, alternative, guide steps (one per
      line), MuscleWiki link and desk lowering.
    - **+ Add quest** adds a quest at the end of that stage, before the trophy.
    - Trophies can only be edited. They can't be moved or hidden.
- **Levels tab:** the level names and the XP needed for each level.
    - The **names** belong to this path only.
    - The **XP numbers** are shared by both paths.

### Things to know

- **Quests are hidden, never deleted.** If a quest is deleted, the history of people who completed
  it points to nothing. Hiding is safe and can be undone.
- **A new quest in an early stage sends users back to it.** The app always gives you the first quest
  you haven't done. If you add a quest to Stage 1, someone in Stage 3 will get it next.
- **Changing the level XP changes everyone's level right away.** Levels are calculated from each
  user's total XP. Nobody loses XP.

---

## Pico desk alerts

The Pico is the small device on the desk that reminds the user to move, drink water and do their quests. It has a screen, a light, a buzzer and a button. It is connected to the computer with a USB cable, and the website tells it what to do.

When a quest is ready, the Pico beeps and lights up for ten seconds and then shows "QUEST" on the screen until the user presses the button. It also shows the reminders the user created, like "Take your pill", at the time they chose, and it reminds them to drink water every few minutes. When the user logs in, the Pico shows a welcome message and plays a short sound. All of this follows the user's settings on the website, so if they turn off the sound or the light, the Pico does the same. Pressing the button once hides whatever is on the screen.

The first time, the program has to be copied onto the Pico. Build it with the Raspberry Pi Pico extension in VS Code, then hold the BOOTSEL button while plugging the Pico in, and drag the file `Pico.uf2` from the `Pico/build` folder onto it. This only has to be done again when the Pico code changes.

To connect it, plug the Pico into the computer and open the website in Chrome or Edge, because other browsers cannot talk to USB devices. Go to Settings and press "Connect desk (USB)". The Desk device card will then say "Connected via USB". Keep the website open while using the desk, because the alerts are sent from there.

---

## Testing

The backend tests check that the backend works. They use a **fake database in memory**: they never
touch Atlas and do not need a login.

### How to run the tests

From the `backend` folder:

```powershell
.venv\Scripts\python -m pytest
```

### How to see the coverage

Coverage shows how much of the backend code the tests actually run. From the `backend` folder:

```powershell
.venv\Scripts\python -m pytest --cov=app
```

It prints a table with one line per file. `Cover` is the percentage of that file's lines that at
least one test ran. The goal is 90% or more.

It also creates a `.coverage` file. It is a temporary file: **don't commit it**, just delete it.

### Bugs fixed

| What you send | Before | Now |
|---|---|---|
| Edit a reminder with a bad id (`/me/reminders/not-an-id`) | The server crashed (`500`) | `404` |
| Delete a reminder with a bad id | The server crashed (`500`) | `404` |
| Edit a reminder that doesn't exist | `200`, as if it worked | `404` |
| A reminder time like `"banana"` | Accepted | `422` |
| A work start time like `"banana"` | Accepted | `422` |
| Water amounts of 0 or less | Accepted | `422` |
| A department that doesn't exist, like `"Banana"` | Accepted | `400` |

### Input rules

| Field | Rule |
|---|---|
| Reminder `time` and settings `workStart` | A real time, `HH:MM`, from `00:00` to `23:59` |
| Water `goalMl`, `perAlertMl`, `glassSizeMl` | Above 0 |
| Department | One of the departments in `gameConfig` |

### What the error codes mean

| Code | Meaning |
|---|---|
| `400` | The request is not allowed, like an unknown department or hiding a trophy |
| `401` | You are not logged in |
| `403` | You are logged in, but this needs an admin |
| `404` | The thing you asked for doesn't exist |
| `409` | Not possible right now, like a quest that is still locked |
| `422` | What you sent has the wrong form, like the time `"banana"` |

### Test files

All in `backend/tests/`.

- `__init__.py`: empty on purpose. It lets pytest find the `app` folder.
- `conftest.py`: prepares the fake world before each test: one user, three quests, and the game
  settings (levels, paths, departments, race and an admin password), copied from the real
  `gameConfig`.
- `test_app.py`
    - `test_new_user_gets_factory_values`: a new user gets the default settings and level 1.
    - `test_complete_quest_gives_xp`: completing a quest gives its XP.
    - `test_quests_are_done_in_order`: a locked quest can't be completed.
    - `test_level_up_keeps_leftover_xp`: extra XP carries over to the next level.
    - `test_right_admin_password_makes_you_admin`: the right password makes you an admin.
    - `test_wrong_admin_password_is_refused`: a wrong password is refused.
    - `test_move_desk_adds_distance`: every desk move adds meters.
    - `test_new_quest_goes_before_the_trophy`: a new quest is added before the stage's trophy.
    - `test_only_admins_can_edit_quests`: a normal user can't add quests.
    - `test_milestone_keeps_its_fact`: a Space Journey stop keeps its science fact.
    - `test_unknown_reminder_returns_404`: a bad or missing reminder id gives `404`.
    - `test_invalid_values_are_refused`: a bad time or water 0 gives `422`, and correct values
      are saved.
- `test_user_routes.py`
    - `test_reminder_add_edit_delete`: a reminder is added, edited and deleted.
    - `test_department_race`: an unknown department is refused, and after moving the desk your
      department is first in the race.
    - `test_exercise_path`: `/paths/exercise` returns the exercise quests in order.
- `test_desk_service.py`
    - `test_service_reads_ids_and_position`: the desk service reads the desks and a height.
    - `test_service_rejects_bad_key_and_connection_failure`: a wrong key or no connection gives an
      error.
    - `test_service_rejects_unknown_desk_and_invalid_position`: an unknown desk or a height outside
      the range is refused.
    - `test_provider_must_be_supported`: only `simulator` and `linak` are accepted.
    - `test_desk_quest_requires_enough_lowering`: a desk quest only counts if the desk was lowered
      enough.

---

## Version control rules

- When you commit, `.vscode/settings.json` must only have this line:
  `"css.lint.unknownAtRules": "ignore",`. Committing your own computer's lines (like the Pico
  `cmake` path) breaks the project on other members' computers.
- Never commit `.env` files or the `.coverage` file.
- Work on your own branch and merge into `main` with a pull request.

---

## Common problems

| Problem | Fix |
|---|---|
| `clerk_issuer: Field required` when starting | Add `CLERK_ISSUER` to `backend/.env` |
| The page stays on "Loading…" | The backend is not running. Start it and check http://localhost:8000/health |
| `Invalid or missing session token` | You are not logged in. Sign in again on the page |
| `Admins only` error | Your user is not an admin. See [Admin mode](#admin-mode) |
| "Wrong password" in the admin popup | Check with the team, or set a new one with `set_admin_password.py` |
| Nobody can become an admin | The password was never set. Run `set_admin_password.py` |
| Double-clicking `run.cmd` does nothing | You did it in VS Code. Do it in Windows File Explorer, or run `.\run.cmd` |
| "address already in use" when starting | It is already running. Close the old windows first |
| A change in the code doesn't show up, even after F5 | Close the windows and start `run.cmd` again |
| A user is suddenly sent back to an earlier quest | A quest was added or shown in an earlier stage. This is expected |
| A test quest is in the list | Hide it, or delete it by hand in Atlas (only if nobody completed it) |
| `422` when saving settings or a reminder | A value breaks the [input rules](#input-rules) |
| `pytest` says `No module named 'app'` | Run it from the `backend` folder, and don't delete `tests/__init__.py` |
| `--cov` is not recognized | Run `pip install -r requirements-dev.txt` again to get pytest-cov |
