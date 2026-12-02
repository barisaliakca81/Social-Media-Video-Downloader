@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 22 veya daha yeni bir surum gerekiyor. & pause & exit /b 1)
start "" "http://127.0.0.1:4173"
node server.mjs
pause

