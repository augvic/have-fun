@echo off
rem Inicia o Have Fun / Starts Have Fun:
rem escolhe o idioma, confere o Node.js, instala as dependencias (1a vez),
rem pede a senha do admin e sobe o servidor.
rem
rem Uso / Usage:  init.bat
rem   set PORT=4000          (antes de rodar / before running; outra porta / other port; padrao 3000)
rem   set HAVEFUN_LANG=en    (antes de rodar / before running; pula a pergunta de idioma)
setlocal
chcp 65001 >nul
cd /d "%~dp0"

echo.
echo  Have Fun
echo.

rem Idioma / Language
if /i "%HAVEFUN_LANG%"=="pt" goto idioma_ok
if /i "%HAVEFUN_LANG%"=="en" goto idioma_ok
echo  Idioma / Language:
echo    1) Portugues
echo    2) English
choice /c 12 /n /m "   > "
if errorlevel 2 (set "HAVEFUN_LANG=en") else (set "HAVEFUN_LANG=pt")
echo.
:idioma_ok

if /i "%HAVEFUN_LANG%"=="en" (
  set "MSG_NO_NODE=[ERROR] Node.js not found. Install it from https://nodejs.org and run this file again."
  set "MSG_INSTALL=Installing dependencies (first run only)..."
  set "MSG_INSTALL_FAIL=[ERROR] Failed to install the dependencies."
  set "MSG_PASS=Admin password"
  set "MSG_EMPTY=   The password can't be empty."
) else (
  set "MSG_NO_NODE=[ERRO] Node.js nao encontrado. Instale em https://nodejs.org e rode este arquivo de novo."
  set "MSG_INSTALL=Instalando dependencias (so na primeira vez)..."
  set "MSG_INSTALL_FAIL=[ERRO] Falha ao instalar as dependencias."
  set "MSG_PASS=Senha do admin"
  set "MSG_EMPTY=   A senha nao pode ficar vazia."
)

where node >nul 2>nul
if errorlevel 1 (
  echo %MSG_NO_NODE%
  pause
  exit /b 1
)

if not exist node_modules (
  echo %MSG_INSTALL%
  call npm install --no-fund --no-audit
  if errorlevel 1 (
    echo %MSG_INSTALL_FAIL%
    pause
    exit /b 1
  )
  echo.
)

rem Senha do admin: lida pelo PowerShell para nao aparecer na tela / read hidden via PowerShell.
:pedir_senha
set "ADMIN_PASSWORD="
for /f "usebackq delims=" %%p in (`powershell -NoProfile -Command "$s = Read-Host '%MSG_PASS%' -AsSecureString; [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))"`) do set "ADMIN_PASSWORD=%%p"
if not defined ADMIN_PASSWORD (
  echo %MSG_EMPTY%
  goto pedir_senha
)

node have_fun\server\index.js
pause
