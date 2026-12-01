# Clone scout wake — writes todos only. Default 8m (rate-limit friendly).
# Pause: create lab/STOP_CLONE_WAKES
param([int]$Seconds = 480)
$stop = Join-Path $PSScriptRoot "..\lab\STOP_CLONE_WAKES"
if (Test-Path -LiteralPath $stop) {
  Write-Output "wake-clone-scout: STOP_CLONE_WAKES present — not arming"
  exit 0
}
Start-Sleep -Seconds $Seconds
if (Test-Path -LiteralPath $stop) {
  Write-Output "wake-clone-scout: STOP_CLONE_WAKES present — not arming"
  exit 0
}
Write-Output 'AGENT_LOOP_WAKE_clone_scout {"prompt":"CLONE SCOUT: Read pulse-sandbox/lab/clone/SCOUT.md. Smoke http://127.0.0.1:5179/tape.html vs https://pulsechain.com/. Append new P0-P2 gaps to lab/clone/queue.json only (dedupe). Do NOT edit product source. Short chat: n new · n open · top gap. Re-arm: powershell -File scripts/wake-clone-scout.ps1 480. Stop if pump said stop clone/scout or STOP_CLONE_WAKES exists."}'
