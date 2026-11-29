@echo off
REM Same as Open-Pulse-Sandbox.cmd but shows the PowerShell console (debug).
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve-desk.ps1"
pause
