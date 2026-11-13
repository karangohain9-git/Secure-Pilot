@echo off
title Secure Pilot Launcher

echo Starting Secure Pilot...

start "Secure Pilot Backend" cmd /k "cd /d ""%~dp0backend"" && call venv\Scripts\activate.bat && python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

timeout /t 3 /nobreak >nul

start "Secure Pilot Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"

pause