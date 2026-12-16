@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

:: Subcommands:
::   LobsterAI-Dev.bat           launch (Vite + Electron)
::   LobsterAI-Dev.bat stop      stop (Electron first, then Vite)
::   LobsterAI-Dev.bat restart   stop then launch
::
:: This file must stay ASCII-only with CRLF line endings. cmd.exe misparses LF-only
:: files and garbles non-ASCII text, which makes the script fail with errors like
:: "'et' is not recognized as an internal or external command".
::
:: The dev server stays on its own port because an installed LobsterAI may already occupy
:: 5175. The port doubles as the identity of this dev server's process: the launcher points
:: NODE at the installed LobsterAI.exe, so the process is named LobsterAI.exe and its command
:: line holds a relative script path, leaving the port as the only reliable marker.
::
:: Stop order matters: end the Electron main process first so it can shut down cleanly
:: and take its DSH child processes with it, then kill the dev Vite server.

set "DEV_PORT=5176"

if /I "%~1"=="stop"      goto STOP
if /I "%~1"=="stop_vite" goto STOP_VITE
if /I "%~1"=="restart"   goto RESTART
goto START

:: ---- stop ----------------------------------------------------------
:STOP
echo.
echo  ================================================
echo   LobsterAI Dev Stopper
echo  ================================================
echo.

echo  [1/3] Stopping Electron...
set "ELEC_FOUND="
for /f "tokens=2 delims=," %%p in ('tasklist /FI "IMAGENAME eq electron.exe" /FO CSV /NH 2^>nul') do (
  set "ELEC_FOUND=1"
  taskkill /F /PID %%~p >nul 2>&1
)
if defined ELEC_FOUND (
  echo         killed
) else (
  echo         none running
)

:: Wait until electron.exe is really gone (max 15s) before touching Vite.
set /a ELEC_WAIT=0
:WAIT_ELEC
tasklist /FI "IMAGENAME eq electron.exe" /NH 2>nul | findstr /I "electron.exe" >nul
if errorlevel 1 goto ELEC_GONE
timeout /t 1 /nobreak >nul
set /a ELEC_WAIT+=1
if !ELEC_WAIT! geq 15 (
  echo         [WARN] electron.exe still alive after 15s, continuing
  goto ELEC_GONE
)
goto WAIT_ELEC

:ELEC_GONE
echo         Electron gone

echo  [2/3] Stopping this folder's Vite server...
set "VITE_FOUND="
for /f "usebackq tokens=1" %%p in (`powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*vite*--port !DEV_PORT!*' } | ForEach-Object { $_.ProcessId }" 2^>nul`) do (
  set "VITE_FOUND=1"
  taskkill /F /PID %%p >nul 2>&1
)
if defined VITE_FOUND (
  echo         killed
) else (
  echo         none running
)

echo  [3/3] Verifying Vite is gone...
set /a PORT_WAIT=0
:WAIT_PORT
powershell -NoProfile -Command "if (Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*vite*--port !DEV_PORT!*' }) { exit 1 } else { exit 0 }" >nul 2>&1
if not errorlevel 1 goto PORT_FREE
timeout /t 1 /nobreak >nul
set /a PORT_WAIT+=1
if !PORT_WAIT! geq 10 (
  echo         [WARN] Vite still alive
  goto PORT_FREE
)
goto WAIT_PORT

:PORT_FREE
echo         Vite gone
echo.
echo  ================================================
echo   Stopped.
echo  ================================================
echo.
exit /b 0

:: ---- restart -------------------------------------------------------
:RESTART
call "%~f0" stop
timeout /t 2 /nobreak >nul
goto START

:: ---- start ---------------------------------------------------------
:START
title LobsterAI Dev Launcher

echo.
echo  ================================================
echo    LobsterAI Dev Launcher
echo  ================================================
echo.

echo  [1/4] Cleaning old processes...
call "%~f0" stop >nul 2>&1
echo         done

echo  [2/4] Starting Vite dev server...
:: An installed LobsterAI puts its own node.exe wrapper on PATH, and Electron's argv
:: then leaks into child processes. Keep a real Node ahead of it when one is detectable.
if exist "E:\Nodejs_exe_packager\node.exe" set PATH=E:\Nodejs_exe_packager;%PATH%
if not defined LOBSTERAI_ELECTRON_PATH if exist "D:\Lobster_AI_life\LobsterAI\LobsterAI.exe" set LOBSTERAI_ELECTRON_PATH=D:\Lobster_AI_life\LobsterAI\LobsterAI.exe

powershell -NoProfile -Command "$c=New-Object Net.Sockets.TcpClient; try{$c.Connect('127.0.0.1',!DEV_PORT!); $c.Close(); exit 0}catch{exit 1}" >nul 2>&1
if not errorlevel 1 (
  echo         [WARN] port !DEV_PORT! already in use, Vite may fail
)

:: Vite runs with no console of its own: start /b keeps it attached to this (hidden)
:: process instead of opening another window, and output still lands in _vite-run.log.
start /b "" cmd /c "node node_modules\vite\bin\vite.js --port !DEV_PORT! --strictPort > _vite-run.log 2>&1"

echo         waiting for Vite...
set /a WAIT=0
:WAIT_VITE
timeout /t 2 /nobreak >nul
set /a WAIT+=2
powershell -NoProfile -Command "$c=New-Object Net.Sockets.TcpClient; try{$c.Connect('127.0.0.1',!DEV_PORT!); exit 0}catch{exit 1}" >nul 2>&1
if not errorlevel 1 goto VITE_OK
if !WAIT! geq 120 goto VITE_FAIL
goto WAIT_VITE

:VITE_FAIL
:: Nothing is visible when the launcher is hidden, so a failure must announce itself.
call :SHOW_ERROR "Vite failed to start on port !DEV_PORT!. See log: %CD%\_vite-run.log"
exit /b 1

:VITE_OK
echo         Vite ready on port !DEV_PORT! after !WAIT!s

echo  [3/4] Starting Electron app...
set ELECTRON_RUN_AS_NODE=
set ELECTRON_START_URL=http://localhost:!DEV_PORT!
set NODE_ENV=development
set LOBSTERAI_DEV_USER_DATA_DIR=%~dp0.LobsterAI-Dev-Data

:: Pass the dev server and profile as command-line switches as well. The switches are
:: read straight off app.commandLine and cannot be lost the way inherited environment
:: variables can (a hidden start or an explorer relaunch drops them, and the app then
:: silently falls back to port 5175 and shows a black window forever).
start "Fairy" "%CD%\node_modules\electron\dist\electron.exe" . --lobsterai-dev-start-url=http://localhost:!DEV_PORT! --lobsterai-dev-user-data-dir=%~dp0.LobsterAI-Dev-Data

echo         started
echo  [4/4] Watching the app; Vite stops when it exits...

:: Poll for the app process instead of using start /wait: Electron keeps helper processes
:: alive briefly after the window closes, and /wait does not reliably return for a tray app.
:WAIT_APP
timeout /t 2 /nobreak >nul
tasklist /FI "IMAGENAME eq electron.exe" /NH 2>nul | findstr /I "electron.exe" >nul
if not errorlevel 1 goto WAIT_APP

echo.
echo  App closed. Stopping Vite dev server...
call "%~f0" stop_vite
echo  Everything stopped.
exit /b 0

:: ---- stop_vite ------------------------------------------------------
:: Stops only this project's dev server, matched on its reserved port, so an installed
:: LobsterAI that happens to run Vite is never touched.
:STOP_VITE
set "VITE_FOUND="
for /f "usebackq tokens=1" %%p in (`powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*vite*--port !DEV_PORT!*' } | ForEach-Object { $_.ProcessId }" 2^>nul`) do (
  set "VITE_FOUND=1"
  taskkill /F /PID %%p >nul 2>&1
)
if defined VITE_FOUND (
  echo         Vite stopped
) else (
  echo         Vite not running
)
exit /b 0

:: ---- show_error -----------------------------------------------------
:: The launcher normally runs hidden, so errors go to a message box instead of the console.
:SHOW_ERROR
cscript //nologo //B "%~dp0show-error.vbs" "Fairy startup failed" "%~1" >nul 2>&1
exit /b 0
