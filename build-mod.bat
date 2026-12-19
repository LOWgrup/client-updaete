@echo off
rem Baut die LOW CLIENT-Mod fuer ALLE Minecraft-Versionen (mod\versions\*.properties und mod-legacy)
rem und kopiert sie in den Launcher (launcher\client-mods\<Version>).
rem Laedt beim ersten Mal ein Java 25 (JDK) in den Ordner .tools herunter.
rem Bricht bei einem Fehler NICHT ab: alle Versionen werden gebaut, am Ende steht die Liste der fehlerhaften.
setlocal
cd /d "%~dp0"
set "FAILED="

set "JDK_DIR="
for /d %%d in (".tools\jdk-25*") do set "JDK_DIR=%%~fd"

if not defined JDK_DIR (
  echo Downloading Java 25 ^(Temurin JDK^) ...
  if not exist ".tools" mkdir ".tools"
  curl -L -o ".tools\jdk25.zip" "https://api.adoptium.net/v3/binary/latest/25/ga/windows/x64/jdk/hotspot/normal/eclipse"
  if errorlevel 1 goto failed
  tar -xf ".tools\jdk25.zip" -C ".tools"
  if errorlevel 1 goto failed
  del ".tools\jdk25.zip"
  for /d %%d in (".tools\jdk-25*") do set "JDK_DIR=%%~fd"
)

set "JAVA_HOME=%JDK_DIR%"
echo Using Java: %JAVA_HOME%

cd mod
for %%f in (versions\*.properties) do call :build_one "%~dp0mod" "%%~nf" mod
cd ..

cd mod-legacy
for %%f in (versions\*.properties) do call :build_one "%~dp0mod-legacy" "%%~nf" mod-legacy
cd ..

echo.
if defined FAILED (
  echo ==========================================================
  echo Fehler bei diesen Versionen:%FAILED%
  echo Bitte die Logs dieser Versionen schicken.
  echo ==========================================================
  if not "%~1"=="nopause" pause
  exit /b 1
)

echo Done! The mod is now in launcher\client-mods\
if not "%~1"=="nopause" pause
exit /b 0

rem ---------------------------------------------------------------
rem Baut eine Version. %~1 = Modul-Ordner, %~2 = Minecraft-Version, %~3 = Modul-Name
rem ---------------------------------------------------------------
:build_one
echo "%~2"| findstr /c:"(" >nul
if not errorlevel 1 (
  echo Atlandi, Kopie-Datei: "%~2"
  goto :eof
)
echo.
echo === Minecraft "%~2" ===
set "ATTEMPT=0"
:build_try
set /a ATTEMPT+=1
call "%~1\gradlew.bat" build "-Pmc=%~2"
if not errorlevel 1 goto :eof
if %ATTEMPT% GEQ 3 goto :build_fail
echo [WARNUNG] Versuch %ATTEMPT% fuer "%~2" fehlgeschlagen ^(meist Netzwerk-Timeout^). Neuer Versuch in 15 s ...
timeout /t 15 /nobreak >nul
goto :build_try
:build_fail
echo [FEHLER] Minecraft "%~2" konnte nicht gebaut werden ^(3 Versuche^).
set "FAILED=%FAILED% %~3:%~2"
goto :eof

:failed
echo.
echo Building the mod failed.
if not "%~1"=="nopause" pause
exit /b 1
