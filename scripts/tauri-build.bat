@echo off
REM Build JJXtool desktop app with MSVC environment (Windows).
REM Output is copied to .\release\ only.
REM 用法: scripts\tauri-build.bat [更新说明.md]  （说明会写进 latest.json，发 Release 时也用同一份）
setlocal EnableExtensions
set "NOTES_FILE="
if not "%~1"=="" set "NOTES_FILE=%~f1"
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

REM 自动更新包必须签名：TAURI_SIGNING_PRIVATE_KEY 可以是私钥内容或私钥文件路径
if not defined TAURI_SIGNING_PRIVATE_KEY (
  if exist "%USERPROFILE%\.tauri\jjxtool.key" (
    set "TAURI_SIGNING_PRIVATE_KEY=%USERPROFILE%\.tauri\jjxtool.key"
  ) else (
    echo [ERROR] 未设置 TAURI_SIGNING_PRIVATE_KEY，且找不到 %USERPROFILE%\.tauri\jjxtool.key
    echo         先运行: npx tauri signer generate -w "%USERPROFILE%\.tauri\jjxtool.key"
    exit /b 1
  )
)

call "%VCVARS%"
if errorlevel 1 exit /b 1

if exist "JJXtool.exe" del /f /q "JJXtool.exe"
if exist "jjxtool.exe" del /f /q "jjxtool.exe"

REM --ci：私钥没有密码时跳过交互式密码输入，否则签名步骤会一直卡住
call npm run tauri:build -- --ci
if errorlevel 1 exit /b 1

if not exist "release" mkdir "release"
del /q "release\*" 2>nul
copy /y "src-tauri\target\release\jjxtool.exe" "release\JJXtool.exe"
if errorlevel 1 exit /b 1

REM 仅复制当前 package 版本（避免把历史 1.x / 旧包一并拷进 release）
for /f "usebackq delims=" %%V in (`node -p "require('./package.json').version"`) do set "APP_VER=%%V"
if not defined APP_VER (
  echo [ERROR] 无法读取 package.json version
  exit /b 1
)
copy /y "src-tauri\target\release\bundle\nsis\JJXtool_%APP_VER%_x64-setup.exe" "release\" >nul
if errorlevel 1 (
  echo [WARN] NSIS 包未找到，回退复制 nsis 目录全部 exe
  for %%F in ("src-tauri\target\release\bundle\nsis\*.exe") do copy /y "%%~fF" "release\" >nul
)
copy /y "src-tauri\target\release\bundle\nsis\JJXtool_%APP_VER%_x64-setup.exe.sig" "release\" >nul
if errorlevel 1 (
  echo [ERROR] 缺少 NSIS 签名文件 .sig，检查私钥和 createUpdaterArtifacts 配置
  exit /b 1
)
copy /y "src-tauri\target\release\bundle\msi\JJXtool_%APP_VER%_x64_en-US.msi" "release\" >nul
if errorlevel 1 (
  echo [WARN] MSI 包未找到，回退复制 msi 目录全部 msi
  for %%F in ("src-tauri\target\release\bundle\msi\*.msi") do copy /y "%%~fF" "release\" >nul
)

if defined NOTES_FILE (
  node scripts\make-latest-json.mjs --notes-file "%NOTES_FILE%"
) else (
  node scripts\make-latest-json.mjs
)
if errorlevel 1 exit /b 1

echo.
echo [OK] 产物已输出到 %CD%\release\
dir /b "release"
exit /b 0
