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
website --MQTT/WebSocket :9001--> Mosquitto (Docker) --MQTT :1883--> Pico W
Pico W  --tablequest/<desk>/notification--> website
```

The website owns the quest clock and the reminder times; the Pico rings, lights and shows
them on the OLED. The water alert runs on the Pico with the website's `waterMinutes`.
One button press dismisses every alert.

### 1. Start the broker

Open Docker Desktop, then from the repository root:

```powershell
docker compose up -d
```

The broker allows anonymous connections: only use it on a trusted private network.
Stop it with `docker compose down`.

### 2. Set up and flash the Pico

Copy `Pico/secrets.example.h` to `Pico/secrets.h` (gitignored) and set the 2.4 GHz Wi-Fi
name/password, the broker PC's private IPv4 (`ipconfig`, never `localhost`) and the desk ID.
Compile and flash with the Raspberry Pi Pico VS Code extension. USB serial shows Wi-Fi/MQTT logs.
If Windows Firewall blocks the Pico, mark the Wi-Fi as Private and allow inbound TCP 1883.

The desk ID must match `VITE_DESK_ID` on the website (default `desk-01`, see `frontend/.env.example`).

### 3. Test without the website

Open a shell inside the broker container and send test messages from there:

```powershell
docker exec -it tablequest-mosquitto sh
```

```sh
# Settings (retained, so the Pico gets them again after a restart)
mosquitto_pub -t tablequest/desk-01/settings -q 1 -r -m '{"mode":"both","steadyLight":false,"waterMinutes":2,"waterMl":350}'
# Quests: 10 s sound + light, then "QUEST" on the OLED until the button is pressed
mosquitto_pub -t tablequest/desk-01/alert -q 1 -m '{"type":"quest","kind":"exercise"}'
mosquitto_pub -t tablequest/desk-01/alert -q 1 -m '{"type":"quest","kind":"social"}'
# Reminder text on the OLED for 60 s
mosquitto_pub -t tablequest/desk-01/alert -q 1 -m '{"type":"reminder","text":"Take your pill"}'
# Watch what the Pico sends (a water notification every waterMinutes)
mosquitto_sub -t 'tablequest/#' -v
```