@echo off
cd /d "%~dp0backend"

if not exist .venv\Scripts\python.exe (
    echo backend\.venv is missing. Create it and run: pip install -r requirements-dev.txt
    pause
    exit /b 1
)

.venv\Scripts\python -m pytest -v
pause
