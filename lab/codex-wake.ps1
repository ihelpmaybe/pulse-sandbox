# Burn Pulse Sandbox DESK seat via Codex CLI (gap/desk/found/swarm only).
# Usage:
#   powershell -NoProfile -ExecutionPolicy Bypass -File lab\codex-wake.ps1
#   powershell -NoProfile -ExecutionPolicy Bypass -File lab\codex-wake.ps1 -Loop
#   powershell -NoProfile -ExecutionPolicy Bypass -File lab\codex-wake.ps1 -ToastOnly

param(
  [switch]$ToastOnly,
  [switch]$NoToast,
  [switch]$Loop,
  # AFK default: no wall-clock kill. Plus/usage empty is the real stop (Codex exits).
  # Pass -MaxHours 5 only if you want a deliberate timer. 0 = unlimited.
  [int]$MaxHours = 0,
  [int]$RestartDelaySec = 20
)

$ErrorActionPreference = "Stop"
# script is pulse-sandbox\lab\codex-wake.ps1 → repo root = parent of lab
$Root = Split-Path $PSScriptRoot -Parent

function Show-Toast([string]$Title, [string]$Body) {
  try {
    [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
    [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
    $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
    $xml.LoadXml(@"
<toast><visual><binding template='ToastGeneric'>
<text>$Title</text><text>$Body</text>
</binding></visual></toast>
"@)
    $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier("PulseSandbox.CodexWake").Show($toast)
  } catch {
    Add-Type -AssemblyName System.Windows.Forms
    $ni = New-Object System.Windows.Forms.NotifyIcon
    $ni.Icon = [System.Drawing.SystemIcons]::Information
    $ni.Visible = $true
    $ni.ShowBalloonTip(8000, $Title, $Body, [System.Windows.Forms.ToolTipIcon]::Info)
    Start-Sleep -Seconds 2
    $ni.Dispose()
  }
}

function Test-DeskStop {
  if (Test-Path (Join-Path $PSScriptRoot "STOP_DESK_WAKES")) { return "STOP_DESK_WAKES" }
  if (Test-Path (Join-Path $PSScriptRoot "STOP_CLONE_WAKES")) { return "STOP_CLONE_WAKES" }
  return $null
}

if (-not $NoToast) {
  Show-Toast "Codex desk wake" "Pulse Sandbox desk only — gap/desk/found/swarm. Clone + HEX = other AI."
}

if ($ToastOnly) { exit 0 }

$stop = Test-DeskStop
if ($stop) {
  if (-not $NoToast) { Show-Toast "Codex wake skipped" "$stop is present" }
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
if (-not (Test-Path $promptPath)) {
  throw "Missing $promptPath — recreate from CODEX-LOOP.md"
}

$log = Join-Path $PSScriptRoot "codex-wake-last.jsonl"
$msg = Join-Path $PSScriptRoot "_codex-wake-last-message.txt"
$err = Join-Path $PSScriptRoot "_codex-wake.err.log"
$pidFile = Join-Path $PSScriptRoot "_codex-wake.pid"
$meta = Join-Path $PSScriptRoot "_codex-wake-meta.txt"

$prompt = Get-Content $promptPath -Raw -Encoding UTF8
$deadline = if ($MaxHours -gt 0) { (Get-Date).AddHours($MaxHours) } else { [datetime]::MaxValue }
$round = 0

do {
  $round++
  $stop = Test-DeskStop
  if ($stop) {
    Set-Content -Path $meta -Value "stopped=$stop round=$round $(Get-Date -Format o)"
    if (-not $NoToast) { Show-Toast "Codex desk stopped" $stop }
    break
  }
  if ($MaxHours -gt 0 -and (Get-Date) -ge $deadline) {
    Set-Content -Path $meta -Value "deadline round=$round $(Get-Date -Format o)"
    if (-not $NoToast) { Show-Toast "Codex desk window done" "$MaxHours h elapsed — $round rounds" }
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
  Set-Content -Path $meta -Value ("seat=DESK root=$Root round=$round pid=$($p.Id) started=$(Get-Date -Format o) loop=$Loop")

  if ($round -eq 1 -and -not $NoToast) {
    Show-Toast "Codex desk started" "pid $($p.Id) — pulse-sandbox gap/desk/found/swarm"
  }

  if (-not $Loop) {
    # Fire-and-forget single exec (historic behavior)
    exit 0
  }

  $p.WaitForExit()
  try { $fsOut.Close() } catch {}
  try { $fsErr.Close() } catch {}
  Set-Content -Path $meta -Value ("seat=DESK root=$Root round=$round exit=$($p.ExitCode) ended=$(Get-Date -Format o)")

  $stop = Test-DeskStop
  if ($stop) { break }
  if ($MaxHours -gt 0 -and (Get-Date) -ge $deadline) { break }

  Start-Sleep -Seconds $RestartDelaySec
} while ($true)

exit 0
