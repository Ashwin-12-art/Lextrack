@echo off
title CLAT GUY - Setup Project
echo ===================================================
echo             SETTING UP CLAT GUY SYSTEM
echo ===================================================
echo.
echo Installing required packages...
npm install
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to run npm install. 
    echo Ensure Node.js is installed from https://nodejs.org/ and restart your terminal.
    echo.
) else (
    echo.
    echo [SUCCESS] Dependencies installed successfully!
    echo You can now run 'start_server.bat' to launch the project.
    echo.
)
pause
