# TableQuest26 Frontend

## How to run the whole project

### Before you start

- The backend and frontend dependencies are installed (`backend\.venv` and `frontend\node_modules`).
- `backend\.env` and `frontend\.env` exist. If not, copy the `.env.example` next to them and fill it in.

### Run it

Double-click `run.cmd` in the project folder, or run it from a terminal:

```powershell
.\run.cmd
```

It opens two windows and then the web page:

| Window | What runs | Address |
|---|---|---|
| TableQuest Backend | The backend | http://localhost:8000 |
| TableQuest Frontend | The web page | http://localhost:5173 |

### Stop it

Close both windows.

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Built with React, Vite, Tailwind CSS, and DaisyUI.

https://daisyui.com/


Version Control Rules:
When you commit, make sure that in settings,json there is only this line: "css.lint.unknownAtRules": "ignore",
Commiting personal computer lines will conflict the project on other members' computers


## Pico desk alerts

```text
website (Chrome/Edge) --USB serial, one JSON line per message--> Pico
```

The website owns the quest clock and the reminder times; the Pico rings, lights and shows
them on the OLED. The water alert runs on the Pico with the website's `waterMinutes`.
One button press dismisses every alert. Messages only go from the website to the Pico.

### 1. Flash the Pico

Compile with the Raspberry Pi Pico VS Code extension. Hold BOOTSEL while plugging in the Pico
and copy `Pico/build/Pico.uf2` onto it. Only needed again when the Pico code changes.

### 2. Connect it to the website

Plug the Pico into the computer by USB and open the website in Chrome or Edge
(Web Serial does not exist in Firefox or Safari). Go to Settings and press **Connect desk (USB)**:
the Desk device card then shows "Connected via USB". Keep the tab open, because quests and
reminders are sent from the browser.

### 3. Messages

Each message is one JSON line ending in `\n`. To test without the website, send these lines from
any serial monitor (115200 baud, line ending LF):

```text
{"type":"settings","mode":"both","steadyLight":false,"waterMinutes":2,"waterMl":350}
{"type":"quest","kind":"exercise"}           10 s sound + light, then "QUEST" until the button is pressed
{"type":"quest","kind":"social"}
{"type":"reminder","text":"Take your pill"}  text on the OLED for 60 s
{"type":"welcome"}                           "WELCOME" for 3 s + 1 s beep, sent once after login
```