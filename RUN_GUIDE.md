# TableQuest26 - Quick Run Guide

## First-time setup

Open PowerShell in the project folder:

```powershell
cd "C:\Users\Santiago SDU\OneDrive - Syddansk Universitet\Escritorio\3rd Semester Project\TableQuest26"
```

Create the environment files:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Fill in `backend\.env`:

```env
MONGO_URI=your MongoDB connection string
MONGO_DB=tablequest
CLERK_ISSUER=your Clerk issuer URL
```

Fill in `frontend\.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
VITE_CLERK_PUBLISHABLE_KEY=your Clerk publishable key
```

Install dependencies once:

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
cd ..
cd frontend
npm.cmd install
cd ..
```

## Run the project

From the project root:

```powershell
.\run.cmd
```

This starts:

- Desk simulator: `http://127.0.0.1:8001`
- Backend: `http://127.0.0.1:8000`
- Frontend: `http://localhost:5173`

Open `http://localhost:5173` if the browser does not open automatically.

Check the backend at:

```text
http://127.0.0.1:8000/health
```

If `run.cmd` fails, start the services manually in separate terminals:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

```powershell
cd api-simulator
python simulator\main.py --port 8001
```

```powershell
cd frontend
npm.cmd run dev
```

## Administrator mode

Configure the shared admin password once:

```powershell
cd backend
.\.venv\Scripts\python.exe set_admin_password.py
```

Then sign in, enable Administrator mode, and open `/admin-page`.

## Pico setup

The Pico is optional. Use Chrome or Edge because the website connects through Web Serial.

1. Open the `Pico` folder in VS Code.
2. Use the Raspberry Pi Pico extension to configure the project for **Pico W**.
3. Compile the project.
4. Confirm that `Pico\build\Pico.uf2` exists.
5. Disconnect the Pico.
6. Hold **BOOTSEL** while reconnecting it by USB.
7. Copy `Pico\build\Pico.uf2` to the `RPI-RP2` drive.
8. Wait for the Pico to restart.
9. Open the website, go to **Settings**, and click **Connect desk (USB)**.
10. Select the Pico serial port.

Keep the browser tab open while using the Pico. It receives quest and reminder alerts from the website.

## Tests

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests
npm.cmd --prefix frontend run build
```

## Stop

Close the three terminals or press `Ctrl+C` in each one.

Common fixes:

- Missing `.env`: copy the matching `.env.example` file.
- Backend unavailable: check `http://127.0.0.1:8000/health`.
- `npm` blocked in PowerShell: use `npm.cmd`.
- Address already in use: close old backend, frontend, or simulator processes.
- Pico missing: use a data-capable USB cable and reconnect while holding **BOOTSEL**.
