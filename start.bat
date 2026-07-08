@echo off
title ComplianceGuard

echo.
echo  ==========================================
echo   ComplianceGuard - Production Start
echo  ==========================================
echo.

if not exist "node_modules" (
    echo  Installing dependencies...
    call npm install
    echo.
)

echo  Building frontend...
call npm run build
if errorlevel 1 (
    echo  Build failed. Check errors above.
    pause
    exit /b 1
)

echo.
echo  Starting server on http://172.16.36.40:3003
echo.
echo  Login credentials:
echo    admin    / admin123
echo    manager  / manager123
echo    bookends / bookends123
echo.
echo  Open any browser on the network and go to:
echo  http://172.16.36.40:3003
echo.

start "" "http://172.16.36.40:3003"
node server/index.js

pause
