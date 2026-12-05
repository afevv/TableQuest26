@echo off
cd /d "%~dp0"

if not exist backend\.env (
    echo backend\.env is missing. Copy backend\.env.example to backend\.env and fill it in.
    pause
    exit /b 1
)

if not exist frontend\.env (
    echo frontend\.env is missing. Copy frontend\.env.example to frontend\.env and fill it in.
    pause
    exit /b 1
)

start "TableQuest Desk Simulator" /d api-simulator cmd /k python simulator\main.py --port 8001
start "TableQuest Backend" /d backend cmd /k .venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
start "TableQuest Frontend" /d frontend cmd /k npm.cmd run dev

timeout /t 5 /nobreak > nul
start http://localhost:5173
