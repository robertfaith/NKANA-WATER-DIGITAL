@echo off
title Nkana Water
cd /d "%~dp0"
echo.
echo  Opening four windows. Keep them open while you use Nkana Water:
echo    1. Server: customers' login codes appear here
echo    2. Staff portal
echo    3. Customer app: scan the QR code with Expo Go
echo    4. Water applications site for staff
echo.
start "Nkana 1 - Server" /d "%~dp0complaint-portal\Nkana-API" cmd /k npm run phone
timeout /t 6 /nobreak >nul
start "Nkana 2 - Staff portal" /d "%~dp0complaint-portal" cmd /k npm run phone
start "Nkana 4 - Applications" /d "%~dp0apps\admin" cmd /k npm run phone
set EXPO_PUBLIC_USE_MOCK=false
set EXPO_PUBLIC_API_URL=auto
start "Nkana 3 - Customer app" /d "%~dp0apps\mobile" cmd /k npx expo start -c
timeout /t 5 /nobreak >nul
start "" http://localhost:5173
