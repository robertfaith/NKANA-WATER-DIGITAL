@echo off
title Nkana Water - update
echo.
echo  This updates Nkana Water. Your complaints, staff and applications are kept.
echo  It needs internet. Close any black windows that are running Nkana Water first.
echo.
pause

echo.
echo  [1 of 3] The server and the database...
cd /d "%~dp0complaint-portal\Nkana-API"
call npm install
if errorlevel 1 goto failed
call npm run deploy
if errorlevel 1 goto failed

echo.
echo  [2 of 3] The staff portal...
cd /d "%~dp0complaint-portal"
call npm install
if errorlevel 1 goto failed

echo.
echo  [3 of 3] The water applications site...
cd /d "%~dp0apps\admin"
call npm install
if errorlevel 1 goto failed

echo.
echo  Done. Now double-click START-NKANA.
pause
exit /b 0

:failed
echo.
echo  Something went wrong. Take a screenshot of this window and send it to Claude.
pause
exit /b 1
