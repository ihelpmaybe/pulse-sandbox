# Plan B Codex desk wake — same seat/prompt as codex-wake.ps1, separate logs.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File lab\codex-wake-b.ps1 [-Loop]

param(
  [switch]$Loop,
  [int]$MaxHours = 5,
  [int]$RestartDelaySec = 20
)

$ErrorActionPreference = "Stop"
$Root = Split-Path $PSScriptRoot -Parent

function Test-DeskStop {
  if (Test-Path (Join-Path $PSScriptRoot "STOP_DESK_WAKES")) { return "STOP_DESK_WAKES" }
  if (Test-Path (Join-Path $PSScriptRoot "STOP_CLONE_WAKES")) { return "STOP_CLONE_WAKES" }
  return $null
}

$stop = Test-DeskStop
if ($stop) {
  Write-Host "Codex B wake skipped: $stop"
  exit 0
}

$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" +
  [System.Environment]::GetEnvironmentVariable("Path", "User")

$exe = $env:CODEX_EXE
if (-not $exe -or -not (Test-Path $exe)) {
  $wingetHit = Get-ChildItem -Path (Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Packages") -Filter "codex-*.exe" -Recurse -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -like "codex-*windows*.exe" } |
    Select-Object -First 1 -ExpandProperty FullName
  if ($wingetHit) { $exe = $wingetHit }
}
if (-not $exe -or -not (Test-Path $exe)) {
  $cmd = Get-Command codex -EA SilentlyContinue
  if ($cmd) { $exe = $cmd.Source } else { throw "codex CLI not found — set CODEX_EXE or install codex on PATH" }
}

$promptPath = Join-Path $PSScriptRoot "_codex-prompt.txt"
if (-not (Test-Path $promptPath)) { throw "Missing $promptPath" }
$prompt = Get-Content $promptPath -Raw

$log = Join-Path $PSScriptRoot "codex-exec-b.jsonl"
$msg = Join-Path $PSScriptRoot "_codex-b-last-message.txt"
$err = Join-Path $PSScriptRoot "_codex-b.err.log"
$pidFile = Join-Path $PSScriptRoot "_codex-b.pid"
$meta = Join-Path $PSScriptRoot "_codex-b-meta.txt"

$deadline = (Get-Date).AddHours($MaxHours)
$round = 0

do {
  $round++
  $stop = Test-DeskStop
  if ($stop) {
    Set-Content -Path $meta -Value "stopped=$stop round=$round $(Get-Date -Format o)"
    break
  }
  if ((Get-Date) -ge $deadline) {
    Set-Content -Path $meta -Value "deadline round=$round $(Get-Date -Format o)"
    break
  }

  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $exe
  $psi.Arguments = "exec -C `"$Root`" --approve-for-me --skip-git-repo-check --json -o `"$msg`" -"
  $psi.WorkingDirectory = $Root
  $psi.RedirectStandardInput = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true

  $p = [Diagnostics.Process]::Start($psi)
  $p.StandardInput.Write($prompt)
  $p.StandardInput.Close()

  $fsOut = [IO.File]::Open($log, "Create", "Write", "Read")
  $fsErr = [IO.File]::Open($err, "Create", "Write", "Read")
  $null = $p.StandardOutput.BaseStream.CopyToAsync($fsOut)
  $null = $p.StandardError.BaseStream.CopyToAsync($fsErr)
  Set-Content -Path $pidFile -Value $p.Id
  Set-Content -Path $meta -Value ("seat=DESK plan=B root=$Root round=$round pid=$($p.Id) started=$(Get-Date -Format o) loop=$Loop")

  if (-not $Loop) { exit 0 }

  $p.WaitForExit()
  try { $fsOut.Close() } catch {}
  try { $fsErr.Close() } catch {}
  Set-Content -Path $meta -Value ("seat=DESK plan=B root=$Root round=$round exit=$($p.ExitCode) ended=$(Get-Date -Format o)")

  $stop = Test-DeskStop
  if ($stop) { break }
  if ((Get-Date) -ge $deadline) { break }
  Start-Sleep -Seconds $RestartDelaySec
} while ($true)

exit 0
