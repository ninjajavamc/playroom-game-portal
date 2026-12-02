@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Bitte zuerst Node.js installieren: https://nodejs.org/
  pause
  exit /b 1
)
echo Oeffne http://localhost:3000 in deinem Browser.
echo Dieses Fenster offen lassen. Mit Strg+C beenden.
node server.js
pause
