@echo off
rem Двойной клик: запускает приложение. При первом запуске ставит зависимости и докачивает Electron.
cd /d "%~dp0app"
if not exist node_modules (
  echo Первый запуск: устанавливаю зависимости, подождите...
  call npm install
)
if not exist node_modules\electron\dist\electron.exe (
  echo Докачиваю Electron...
  call node node_modules\electron\install.js
)
start "" "%~dp0app\node_modules\electron\dist\electron.exe" "%~dp0app"
