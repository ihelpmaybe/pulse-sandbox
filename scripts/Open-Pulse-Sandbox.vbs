' Pulse Sandbox — silent launcher (no black console).
' Double-click Open-Pulse-Sandbox.cmd which runs this, or run this .vbs directly.
Option Explicit
Dim sh, fso, dir, cmd, unblock
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
' Downloads keep a Mark-of-the-Web flag. Clear it or PowerShell refuses the server script.
unblock = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ""Get-ChildItem -LiteralPath \""" & dir & "\"" -File | Unblock-File"""
sh.Run unblock, 0, True
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & dir & "\serve-desk.ps1"""
' 0 = hidden window, False = do not wait
sh.Run cmd, 0, False
