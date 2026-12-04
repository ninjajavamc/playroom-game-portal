@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Bitte zuerst Node.js installieren: https://nodejs.org/
  pause
  exit /b 1
)
set PORT=3002
powershell.exe -NoProfile -Command "try { $r=Invoke-WebRequest 'http://127.0.0.1:3002/' -UseBasicParsing -TimeoutSec 1; if($r.Content -match 'City Theft'){exit 0}; exit 1 } catch {exit 1}" >nul 2>nul
if errorlevel 1 (
  start "City Theft Developer-Server" /min cmd /k node server.js
  timeout /t 2 /nobreak >nul
)
start "" "http://127.0.0.1:3002/?dev=1&v=variety-7"
echo Entwickler-Version gestartet. Im Spiel F2 fuer das Handy druecken.
echo Der lokale Server bleibt im minimierten Fenster offen.
endlocal
