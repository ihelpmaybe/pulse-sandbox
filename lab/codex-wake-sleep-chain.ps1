# Sleep-chain: desk Codex wakes while operator is away.
# Cycle: wait FirstDelayMin → burn MaxHours → wait AfterBurnBufferMin → burn again…
# Cadence between starts ≈ MaxHours + AfterBurnBufferMin (default 5h + 20m).

param(
  [int]$FirstDelayMin = 75,
  [int]$AfterBurnBufferMin = 20,
  [int]$MaxHours = 5,
  [int]$Cycles = 2
)

$ErrorActionPreference = "Stop"
$wake = Join-Path $PSScriptRoot "codex-wake.ps1"
$meta = Join-Path $PSScriptRoot "_codex-wake-chain-meta.txt"

function Write-Meta([string]$Line) {
  Add-Content -Path $meta -Value ("{0} {1}" -f (Get-Date -Format o), $Line)
}

Set-Content -Path $meta -Value ("{0} chain start FirstDelayMin={1} MaxHours={2} AfterBurnBufferMin={3} Cycles={4}" -f (Get-Date -Format o), $FirstDelayMin, $MaxHours, $AfterBurnBufferMin, $Cycles)

if ($FirstDelayMin -gt 0) {
  $fire = (Get-Date).AddMinutes($FirstDelayMin)
  Write-Meta ("sleep first until {0}" -f $fire.ToString('o'))
  Start-Sleep -Seconds ($FirstDelayMin * 60)
}

for ($i = 1; $i -le $Cycles; $i++) {
  if (Test-Path (Join-Path $PSScriptRoot "STOP_DESK_WAKES")) {
    Write-Meta "STOP_DESK_WAKES — abort chain"
    exit 0
  }

  $started = Get-Date
  Write-Meta ("cycle $i/$Cycles desk wake start")
  & powershell -NoProfile -ExecutionPolicy Bypass -File $wake -Loop -MaxHours $MaxHours
  Write-Meta ("cycle $i/$Cycles desk wake ended exit=$LASTEXITCODE elapsedMin={0}" -f [int]((Get-Date) - $started).TotalMinutes)

  if ($i -ge $Cycles) { break }

  # Next window: 5h burn + buffer (default 20m) from this cycle's start.
  $next = $started.AddHours($MaxHours).AddMinutes($AfterBurnBufferMin)
  $waitSec = [int]($next - (Get-Date)).TotalSeconds
  if ($waitSec -lt 0) { $waitSec = $AfterBurnBufferMin * 60 }
  Write-Meta ("sleep until next cycle {0} (waitSec={1})" -f $next.ToString('o'), $waitSec)
  Start-Sleep -Seconds $waitSec
}

Write-Meta "chain complete"
exit 0
