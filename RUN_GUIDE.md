# Run guide

The short version of the setup. The [README](README.md) explains each step in more detail.

## First time

Open PowerShell in the `TableQuest26` folder and copy the example settings:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

In `backend\.env`, fill in `MONGO_URI` (ask David) and `CLERK_ISSUER`. The frontend file already has the right values.

Install the dependencies:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
cd ..\frontend
npm.cmd install
cd ..
```

If nobody has set the admin password yet, set it once for the whole team:

```powershell
cd backend
.\.venv\Scripts\python.exe -m scripts.set_admin_password
cd ..
```

## Run

```powershell
.\run.cmd
```

This starts the desk simulator (port 8001), the backend (port 8000) and the website, and opens http://localhost:5173. Close the three windows to stop it.

If `run.cmd` doesn't work, start each part in its own terminal:

```powershell
cd api-simulator
python simulator\main.py --port 8001
```

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

```powershell
cd frontend
npm.cmd run dev
```

## Run with Docker

Instead of installing Python and Node, you can run everything in Docker. You only need Docker Desktop and the two `.env` files from the first-time setup.

1. Open Docker Desktop and wait until it says "Engine running".
2. Close the `run.cmd` windows if they are open, because Docker needs the same ports.
3. In the `TableQuest26` folder, run:

```powershell
docker compose up --build
```

The first time takes a few minutes. When it's ready, open http://localhost:5173. The three containers also show up under Containers in Docker Desktop.

To stop it, press Ctrl+C and run:

```powershell
docker compose down
```

After changing the code, run `docker compose up --build` again so Docker picks up the changes.

## Admin mode

Sign in, turn on the Administrator switch in the sidebar and type the admin password. The Report page then shows up in the sidebar.

## Pico

The Pico is optional. It only works in Chrome or Edge.

1. Open the `Pico` folder in VS Code and build it with the Raspberry Pi Pico extension, set to Pico W.
2. Unplug the Pico, hold BOOTSEL and plug it back in.
3. Copy `Pico\build\Pico.uf2` to the `RPI-RP2` drive. The Pico restarts by itself.
4. On the website, go to Settings, press Connect desk (USB) and pick the Pico's port.

Keep the website open while you use the Pico, because the alerts come from there.

## Tests

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests
npm.cmd --prefix frontend test
```

The Pico tests need g++. They run automatically on every pull request.

## If something goes wrong

- Missing `.env`: copy the `.env.example` next to it.
- The page stays on "Loading…": check http://localhost:8000/health.
- `npm` is blocked in PowerShell: use `npm.cmd`.
- "address already in use": close the old simulator, backend or website windows, or run `docker compose down` if Docker is running.
- `failed to connect to the docker API`: Docker Desktop isn't open yet. Start it and wait for "Engine running".
- The Pico doesn't show up: use a USB cable that carries data, and plug it in again while holding BOOTSEL.
