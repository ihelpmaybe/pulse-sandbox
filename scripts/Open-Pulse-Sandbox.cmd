@echo off
REM Double-click this. No black window. Browser opens Sandbox.
REM When done: close the browser tab, or Quit in Desk…
cd /d "%~dp0"
wscript.exe "%~dp0Open-Pulse-Sandbox.vbs"
