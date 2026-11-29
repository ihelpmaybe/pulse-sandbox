# Longer work between ticks (default 180s). Ship batches on wake — not scan-and-nap.
param([int]$Seconds = 180)
Start-Sleep -Seconds $Seconds
Write-Output 'AGENT_LOOP_WAKE_sandbox_walk {"prompt":"SPEED MODE auditor: drain ALL open fixer-queue P0/P1 then P2 this tick (multi-fix). npm run walk:audit only after a ship batch. Prefer money-path over copy nits. Seed known walk-MD debt if queue empty. Short chat (1-2 lines). Re-arm wake-auditor.ps1 180s. Stop only if pump said stop walk."}'
