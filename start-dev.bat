@echo off
title LibraryMS - Dev Stack
echo ============================================
echo    Library Management System - Dev Stack
echo ============================================

rem ---- 1) MySQL on port 3307 ----
netstat -ano | findstr /c:":3307 " | findstr /c:"LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [1/4] Starting MySQL 3307...
    start "" /min "%ProgramFiles%\MySQL\MySQL Server 8.0\bin\mysqld.exe" --no-defaults --basedir="%ProgramFiles%\MySQL\MySQL Server 8.0" --datadir="%LOCALAPPDATA%\Temp\opencode\mysql3307\data" --port=3307 --mysqlx=0
    timeout /t 6 /nobreak >nul
) else (
    echo [1/4] MySQL 3307 already running.
)

rem ---- 2) Backend API on 8082 ----
netstat -ano | findstr /c:":8082 " | findstr /c:"LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [2/4] Starting backend on 8082...
    start "LibraryMS-Backend" /min cmd /c "%~dp0tools\start-backend.bat"
) else (
    echo [2/4] Backend already running.
)

rem ---- 3) Frontend static server on 5500 ----
netstat -ano | findstr /c:":5500 " | findstr /c:"LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [3/4] Starting frontend on 5500...
    start "LibraryMS-Frontend" /min cmd /c "%~dp0tools\start-frontend.bat"
) else (
    echo [3/4] Frontend already running.
)

rem ---- 4) Open the app ----
echo [4/4] Opening browser...
timeout /t 5 /nobreak >nul
start "" http://127.0.0.1:5500

echo.
echo All services started:
echo   MySQL    -^> 127.0.0.1:3307
echo   Backend  -^> http://localhost:8082/api/v1
echo   Frontend -^> http://127.0.0.1:5500
echo.
pause
