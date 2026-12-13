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

### Run it with Docker

Docker is another way to start the project. Instead of installing Python and Node on your computer, Docker starts everything inside small containers, so the only thing you need is Docker Desktop. You still need the two `.env` files described above, because they hold the passwords for the database and the login.

To start it, open Docker Desktop, go to the project folder in a terminal and run `docker compose up --build`. This starts three things at the same time: the desk simulator, the backend and the web page. When it is ready, open http://localhost:5173 in the browser and use the website as normal.

To stop it, press Ctrl+C in the terminal and then run `docker compose down`. If you change the code, start it again with the same command so Docker picks up the changes.

Built with React, Vite, Tailwind CSS, and DaisyUI.

https://daisyui.com/


Version Control Rules:
When you commit, make sure that in settings,json there is only this line: "css.lint.unknownAtRules": "ignore",
Commiting personal computer lines will conflict the project on other members' computers


## Pico desk alerts

The Pico is the small device on the desk that reminds the user to move, drink water and do their quests. It has a screen, a light, a buzzer and a button. It is connected to the computer with a USB cable, and the website tells it what to do.

When a quest is ready, the Pico beeps and lights up for ten seconds and then shows "QUEST" on the screen until the user presses the button. It also shows the reminders the user created, like "Take your pill", at the time they chose, and it reminds them to drink water every few minutes. When the user logs in, the Pico shows a welcome message and plays a short sound. All of this follows the user's settings on the website, so if they turn off the sound or the light, the Pico does the same. Pressing the button once hides whatever is on the screen.

The first time, the program has to be copied onto the Pico. Build it with the Raspberry Pi Pico extension in VS Code, then hold the BOOTSEL button while plugging the Pico in, and drag the file `Pico.uf2` from the `Pico/build` folder onto it. This only has to be done again when the Pico code changes.

To connect it, plug the Pico into the computer and open the website in Chrome or Edge, because other browsers cannot talk to USB devices. Go to Settings and press "Connect desk (USB)". The Desk device card will then say "Connected via USB". Keep the website open while using the desk, because the alerts are sent from there.
