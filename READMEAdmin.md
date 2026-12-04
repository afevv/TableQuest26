# TableQuest Admin Features

This file explains what was added on the `admin-page` branch:

- **Admin mode:** a switch in the sidebar. With the right password you become an admin, and the
  admin tools appear in the pages where they are used.
- **Edit quests:** admins can add, edit, hide and reorder quests, and change the levels, from the
  web page. Everything is saved in the database.
- **Settings button:** it turns grey and says "Settings saved" after saving.
- **`run.cmd`:** starts the whole project with one double-click.

---

## Before you start

### Set the admin password (only once for the whole team)

The admin password is saved in the database, so the whole team shares it. Only one person needs
to set it. From the `backend` folder:

```powershell
.venv\Scripts\python set_admin_password.py
```

It asks for the password twice (you don't see what you type) and saves it.

- **The password is never saved as text.** The database keeps a **hash**: a scrambled version
  that cannot be turned back into the password. When someone types a password, the backend
  scrambles it the same way and compares.
- **To change the password**, run the same command again.
- Until a password is set, nobody can become an admin from the page.

---

## How to run it

Double-click `run.cmd` in the project folder, or run `.\run.cmd` in a terminal.

- It opens two windows (backend and frontend) and then the web page.
- Double-click it in **Windows File Explorer**. Double-clicking it inside VS Code only opens the file.
- To stop everything, close both windows.

---

## How to use it

### Becoming an admin

1. At the bottom of the sidebar there is **Administrator** with a switch.
2. Turn the switch on. A popup asks for the admin password.
3. Type it and press **Activate admin mode**. You are now an admin.

You only type the password **once**. After that the switch just turns admin mode on and off.

### What admin mode shows

| Page | Extra tools |
|---|---|
| Home | **✎ Edit quests** button, **+ Add XP** in the level box, **Ring now (test)** in the quest banner |
| Space Journey | **Edit stops** (add and delete milestones) |

Turn the switch off to see the app like a normal user (useful for testing or a demo).

### Edit quests

Press **✎ Edit quests** on Home. It edits the path you are looking at (exercise or social).

- **Quests tab:** every stage with its quests.
    - **↑ ↓** move a quest inside its stage.
    - **Hide / Show** removes a quest from the path, or brings it back.
    - **Edit** changes the name, duration, XP, description, alternative, guide steps (one per line)
      and MuscleWiki link.
    - **+ Add quest** adds a quest at the end of that stage, before the trophy.
    - Trophies can only be edited. They can't be moved or hidden.
- **Levels tab:** the level names and the XP needed for each level.
    - The **names** belong to this path only.
    - The **XP numbers** are shared by both paths.

### Things to know

- **Quests are hidden, never deleted.** If a quest is deleted, the history of people who completed
  it points to nothing. Hiding is safe and can be undone.
- **A new quest in an early stage sends users back to it.** The app always gives you the first
  quest you haven't done. If you add a quest to Stage 1, someone in Stage 3 will get it next.
- **Changing the level XP changes everyone's level right away.** Levels are calculated from each
  user's total XP. Nobody loses XP.

---

## Folders and files

Only the files that were changed or created.

- `run.cmd`: **new.** Starts the backend and the frontend, then opens the web page.
- **backend/**
    - `set_admin_password.py`: **new.** Asks for the admin password and saves its hash.
    - **app/**
        - `common.py`: new `hash_password()`, used by the backend and the password script.
        - **Users/**
            - `auth.py`: new users start with `"adminMode": false`.
            - `models.py`: new `AdminLogin` (the password) and `AdminModeUpdate` (on/off), and
              `adminMode` in the user.
            - `router.py`: new endpoints to become an admin and to turn admin mode on/off.
              `/config` no longer sends the password hash to the browser.
        - **quests/**
            - `models.py`: the shapes of the quest editor requests (new quest, edit, hide,
              move, levels).
            - `router.py`: the quest editor endpoints. The code that groups quests into stages
              is now a small function, `group_by_unit()`, used by `/paths` and the editor.
    - **tests/**
        - `conftest.py`: the fake database has a trophy and an admin password.
        - `test_app.py`: 4 new tests (9 in total): right password makes you admin, wrong
          password is refused, a new quest goes before the trophy, and only admins can add quests.
- **controller/**
    - `backend/useBackend.js`: `adminMode` and `setAdminMode` (saves to the database), and
      `reloadPath` / `reloadUser` (fetch the path and the user again after an admin change).
    - `quests/useQuestProgress.js`: + Add XP and Ring now only show in admin mode.
- **frontend/src/**
    - `assets/icons/wrench-icon.svg`: **new.** The Administrator icon.
    - **components/**
        - `AdminPasswordPopup.jsx`: **new.** The password popup.
        - `Sidebar.jsx`: the Administrator row with the switch.
        - **QuestEditor/**: **new folder.**
            - `QuestEditor.jsx`: the Edit quests popup, its tabs and the quest list.
            - `QuestForm.jsx`: the form to add or edit a quest.
            - `LevelsEditor.jsx`: the Levels tab.
    - **pages/**
        - `Home.jsx`: the **✎ Edit quests** button.
        - `Settings.jsx`: the "Settings saved" button.
        - `SpaceJourney.jsx`: Edit stops only shows in admin mode.
        - `AboutUs.jsx`, `DepartmentRace.jsx`: pass `backend` to the sidebar (it needs it for the
          switch).
    - `App.jsx`: gives `backend` to About Us.
- `README.md`: new section "How to run the whole project".

---

## New endpoints

| Method | URL | Login needed | File | What it does |
|---|---|---|---|---|
| POST | `/admin/login` | Yes | `Users/router.py` | Checks the admin password. If it is right, you become an admin and admin mode turns on |
| PUT | `/me/admin-mode` | Admin | `Users/router.py` | Turns admin mode on or off |
| GET | `/admin/quests/{path}` | Admin | `quests/router.py` | Gives all quests of a path, hidden ones included |
| POST | `/admin/quests` | Admin | `quests/router.py` | Adds a quest to a stage, before its trophy |
| PUT | `/admin/quests/{quest_id}` | Admin | `quests/router.py` | Changes a quest's text and XP |
| PUT | `/admin/quests/{quest_id}/active` | Admin | `quests/router.py` | Hides or shows a quest |
| POST | `/admin/quests/{quest_id}/move` | Admin | `quests/router.py` | Moves a quest up or down inside its stage |
| PUT | `/admin/levels/{path}` | Admin | `quests/router.py` | Saves the level names of a path and the XP of each level |

All the quest editor endpoints answer with the whole updated list, so the popup just shows what
the backend sends back.

---

## Database changes

| Collection | New field | What it is |
|---|---|---|
| `users` | `adminMode` | `true` or `false`: is the admin switch on? New users start with `false`. Older users don't have it yet, and the backend treats that as `false` |
| `gameConfig` | `adminPasswordHash` | The hash of the admin password. Set it with `set_admin_password.py` |
| `quests` | (none) | New quests get an automatic id. Hidden quests have `"active": false` |

- **`role` vs `adminMode`:** `role` says if you are *allowed* to be an admin (the backend checks
  it on every admin action). `adminMode` only says if you *want* to see the admin tools right now.
- You can still make someone an admin by hand in Atlas (`"role": "admin"`), as before.

---

## Common problems

| Problem | Fix |
|---|---|
| "Wrong password" in the popup | Check with the team, or set a new one with `set_admin_password.py` |
| Nobody can become an admin | The password was never set. Run `set_admin_password.py` |
| A change in the code doesn't show up, even after F5 | Close both windows and start `run.cmd` again |
| Double-clicking `run.cmd` does nothing | You did it in VS Code. Do it in Windows File Explorer, or run `.\run.cmd` |
| "address already in use" when starting | The backend is already running. Close the old windows first |
| A user is suddenly sent back to an earlier quest | A quest was added or shown in an earlier stage. This is expected |
| A test quest is in the list | Hide it, or delete it by hand in Atlas (only if nobody completed it) |
