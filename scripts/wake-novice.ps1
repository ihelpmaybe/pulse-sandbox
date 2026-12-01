# Longer work between ticks (default 240s). Docs batch on wake.
# Absent if lab/STOP_WAKES exists — pump killed the forever loop.
param([int]$Seconds = 240)
$stop = Join-Path $PSScriptRoot "..\lab\STOP_WAKES"
if (Test-Path -LiteralPath $stop) {
  Write-Output "wake-novice: STOP_WAKES present — not arming"
  exit 0
}
Start-Sleep -Seconds $Seconds
if (Test-Path -LiteralPath $stop) {
  Write-Output "wake-novice: STOP_WAKES present — not arming"
  exit 0
}
Write-Output 'AGENT_LOOP_WAKE_sandbox_novice {"prompt":"SPEED MODE novice: clear ALL open novice-queue items this tick; only then walk:novice. Prefer U0/U1 money-path confusion. Short chat. Re-arm wake-novice.ps1 240s. Stop only if pump said stop novice."}'
