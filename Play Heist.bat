@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
call node build.js
start "" http://localhost:8125
node server.js
pause
