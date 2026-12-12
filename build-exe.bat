@echo off
setlocal EnableExtensions
title LOW CLIENT - EXE Builder
cd /d "%~dp0"

echo ==========================================================
echo              LOW CLIENT - EXE BUILDER
echo ==========================================================
echo.
echo This script will:
echo   1. Build the Minecraft client mods for all listed versions
echo   2. Install launcher dependencies
echo   3. Build the Windows EXE installer
echo.
echo First build can take a long time and needs internet access.
echo Do not close this window while it is working.
echo.

if not exist "launcher\package.json" (
  echo [ERROR] launcher\package.json not found.
  goto :failed
)
if not exist "build-mod.bat" (
  echo [ERROR] build-mod.bat not found.
  goto :failed
)

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed.
  echo Install Node.js 22 LTS from https://nodejs.org and run this file again.
  goto :failed
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm was not found. Reinstall Node.js 22 LTS.
  goto :failed
)

for /f "delims=" %%V in ('node -v') do echo Node.js: %%V
echo.

echo [1/3] Building Minecraft mods for all supported LOW CLIENT versions...
call "%~dp0build-mod.bat" nopause
if errorlevel 1 (
  echo.
  echo [ERROR] Minecraft mod build failed. See the error above.
  goto :failed
)

echo.
echo [2/3] Installing launcher dependencies...
pushd "%~dp0launcher"
if not exist "package-lock.json" (
  echo [ERROR] launcher\package-lock.json is missing.
  popd
  goto :failed
)
call npm ci --no-audit --no-fund
if errorlevel 1 (
  echo [ERROR] npm dependency installation failed.
  popd
  goto :failed
)

echo.
echo [3/3] Building Windows EXE installer...
call npm run dist
if errorlevel 1 (
  echo [ERROR] Electron build failed. See the error above.
  popd
  goto :failed
)
popd

echo.
echo ==========================================================
echo                  BUILD COMPLETED
echo ==========================================================
echo.
echo Installer output:
echo   launcher\release\
echo.
echo Open that folder and run the generated Setup.exe.
echo.
echo NOTE: This builds the existing LOW CLIENT Minecraft mods and
echo the LOW-branded launcher. The separate LOW HUD port is not
echo yet confirmed working in-game; test the current HUD first.
echo.
pause
exit /b 0

:failed
echo.
echo BUILD FAILED.
echo Read the error above, fix the stated requirement, then run
echo build-exe.bat again.
echo.
pause
exit /b 1
