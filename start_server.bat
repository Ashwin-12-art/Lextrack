@echo off
title CLAT GUY - Start Server
echo ===================================================
echo             STARTING CLAT GUY SERVER
echo ===================================================
echo.
echo Opening server...
node server.js
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Node.js is not installed or not working.
    echo Please install Node.js from https://nodejs.org/ first.
    echo.
)
pause
