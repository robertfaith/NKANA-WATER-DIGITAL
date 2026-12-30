@echo off
title Nkana Water - add the Google Maps key
cd /d "%~dp0complaint-portal"
echo.
echo  This switches on the Google roads and satellite views on the Leak Map.
echo  Paste the key from Google Cloud below (right-click to paste), then press Enter.
echo.
set "KEY="
set /p "KEY=Google Maps key: "
if not defined KEY goto wrong
set KEY=%KEY:"=%
set KEY=%KEY: =%
echo(%KEY%| findstr /r /x "[A-Za-z0-9_.-][A-Za-z0-9_.-]*" >nul
if errorlevel 1 goto wrong

if not exist ".env" copy ".env.example" ".env" >nul
findstr /v /b "VITE_GOOGLE_MAPS_KEY=" ".env" > ".env.new"
>> ".env.new" echo.
>> ".env.new" echo VITE_GOOGLE_MAPS_KEY=%KEY%
move /y ".env.new" ".env" >nul
if errorlevel 1 goto failed
echo.
echo  Saved. Close the black Nkana Water windows and double-click START-NKANA.
pause
exit /b 0

:wrong
echo.
echo  That does not look like a key. Copy it again from Google Cloud and try once more.
pause
exit /b 1

:failed
echo.
echo  The key could not be saved. Take a screenshot of this window, but hide the key first.
pause
exit /b 1
