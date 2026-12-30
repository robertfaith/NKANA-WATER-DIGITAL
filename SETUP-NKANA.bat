@echo off
title Nkana Water - first setup
cd /d "%~dp0"
echo.
echo  This prepares Nkana Water on this computer. It needs internet and takes a few minutes.
echo  Close any black windows that are running the old version first.
echo.
pause

echo.
echo  [1 of 4] The server and the database...
cd /d "%~dp0complaint-portal\Nkana-API"
call npm run setup
if errorlevel 1 goto failed

echo.
echo  [2 of 4] The staff portal...
cd /d "%~dp0complaint-portal"
call npm install
if errorlevel 1 goto failed

echo.
echo  [3 of 4] The customer app...
cd /d "%~dp0apps\mobile"
call npm install
if errorlevel 1 goto failed

echo.
echo  [4 of 4] The water applications site...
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
