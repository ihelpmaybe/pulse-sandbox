# Clone fixer wake — drains scout queue. Default 6m.
# Pause: create lab/STOP_CLONE_WAKES
param([int]$Seconds = 360)
$stop = Join-Path $PSScriptRoot "..\lab\STOP_CLONE_WAKES"
if (Test-Path -LiteralPath $stop) {
  Write-Output "wake-clone-fixer: STOP_CLONE_WAKES present — not arming"
  exit 0
}
Start-Sleep -Seconds $Seconds
if (Test-Path -LiteralPath $stop) {
  Write-Output "wake-clone-fixer: STOP_CLONE_WAKES present — not arming"
  exit 0
}
Write-Output 'AGENT_LOOP_WAKE_clone_fixer {"prompt":"CLONE FIXER: Read pulse-sandbox/lab/clone/FIXER.md + queue.json. Fix ONE highest open P0 then P1 then P2 on the tape.html clone. Typecheck. Mark done in queue. Short chat. Re-arm: powershell -File scripts/wake-clone-fixer.ps1 360. Stop if pump said stop clone/fixer or STOP_CLONE_WAKES exists."}'
