# Longer work between ticks (default 240s). Docs batch on wake.
param([int]$Seconds = 240)
Start-Sleep -Seconds $Seconds
Write-Output 'AGENT_LOOP_WAKE_sandbox_novice {"prompt":"SPEED MODE novice: clear ALL open novice-queue items this tick; only then walk:novice. Prefer U0/U1 money-path confusion. Short chat. Re-arm wake-novice.ps1 240s. Stop only if pump said stop novice."}'
