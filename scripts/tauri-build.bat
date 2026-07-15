@echo off
REM Build JJXtool desktop app with MSVC environment (Windows).
REM Output is copied to .\release\ only.
setlocal EnableExtensions
set "ROOT=%~dp0.."
cd /d "%ROOT%"

set "VCVARS=%ProgramFiles(x86)%\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
if not exist "%VCVARS%" (
  set "VCVARS=%ProgramFiles%\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat"
)
if not exist "%VCVARS%" (
  echo [ERROR] 找不到 vcvars64.bat，请先安装 Visual Studio C++ Build Tools。
  exit /b 1
)

call "%VCVARS%"
if errorlevel 1 exit /b 1

if exist "JJXtool.exe" del /f /q "JJXtool.exe"
if exist "jjxtool.exe" del /f /q "jjxtool.exe"

call npm run tauri:build
if errorlevel 1 exit /b 1

if not exist "release" mkdir "release"
del /q "release\*" 2>nul
copy /y "src-tauri\target\release\jjxtool.exe" "release\JJXtool.exe"
if errorlevel 1 exit /b 1

for %%F in ("src-tauri\target\release\bundle\nsis\JJXtool_1.*.exe") do copy /y "%%~fF" "release\" >nul
for %%F in ("src-tauri\target\release\bundle\msi\JJXtool_1.*.msi") do copy /y "%%~fF" "release\" >nul
REM fallback: copy newest nsis/msi if version glob missed
if not exist "release\JJXtool_*setup.exe" (
  for %%F in ("src-tauri\target\release\bundle\nsis\*.exe") do copy /y "%%~fF" "release\" >nul
)
if not exist "release\JJXtool_*.msi" (
  for %%F in ("src-tauri\target\release\bundle\msi\*.msi") do copy /y "%%~fF" "release\" >nul
)

echo.
echo [OK] 产物已输出到 %CD%\release\
dir /b "release"
exit /b 0
