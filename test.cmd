@echo off
cd /d "%~dp0"

if not exist backend\.venv\Scripts\python.exe (
    echo backend\.venv is missing. Create it and run: pip install -r requirements-dev.txt
    pause
    exit /b 1
)

echo === Backend tests
pushd backend
.venv\Scripts\python -m pytest -v
popd

echo.
echo === Website and controller tests
pushd frontend
call npm.cmd test
popd

pause
