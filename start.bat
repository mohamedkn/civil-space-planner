@echo off
title AI Interior Design System - Local Server
cls
echo =====================================================================
echo           AI Interior Design System - Startup Launcher
echo =====================================================================
echo.

:: 1. Discover local IP address
for /f "delims=" %%i in ('node get-ip.js') do set LAN_IP=%%i

echo [✓] Local Network IP Discovered: %LAN_IP%
echo.
echo =====================================================================
echo  [*] Connection Instructions:
echo  1. On your PC: Open http://localhost:5173 in Chrome
echo  2. On your Mobile (same Wi-Fi network): Connect to:
echo     http://%LAN_IP%:5173
echo =====================================================================
echo.

:: 2. Boot Backend Server
echo [*] Starting Backend Server (Port 5000)...
start "Backend Server" cmd /k "cd backend && npm start"

:: 3. Boot Frontend Web Server (Exposed on Local Network)
echo [*] Starting Frontend Server (Port 5173)...
cd frontend
npx vite --host 0.0.0.0
