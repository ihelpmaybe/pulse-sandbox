# One-shot / manual: burn Pulse Sandbox clone backlog via Codex CLI.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File lab\codex-wake.ps1 [-ToastOnly]

param(
  [switch]$ToastOnly,
  [switch]$NoToast
)

$ErrorActionPreference = "Stop"
$Root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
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
    # fallback balloon
    Add-Type -AssemblyName System.Windows.Forms
    $ni = New-Object System.Windows.Forms.NotifyIcon
    $ni.Icon = [System.Drawing.SystemIcons]::Information
    $ni.Visible = $true
    $ni.ShowBalloonTip(8000, $Title, $Body, [System.Windows.Forms.ToolTipIcon]::Info)
    Start-Sleep -Seconds 2
    $ni.Dispose()
  }
}

if (-not $NoToast) {
  Show-Toast "Codex quota likely reset" "A seat — Pulse Sandbox desk/found starters (not PulseChain.com clone). B seat is the other household Codex login on this PC CLI."
}

if ($ToastOnly) { exit 0 }

$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" +
  [System.Environment]::GetEnvironmentVariable("Path", "User")

$exe = "C:\Users\punki\AppData\Local\Microsoft\WinGet\Packages\OpenAI.Codex_Microsoft.Winget.Source_8wekyb3d8bbwe\codex-x86_64-pc-windows-msvc.exe"
if (-not (Test-Path $exe)) {
  $cmd = Get-Command codex -EA SilentlyContinue
  if ($cmd) { $exe = $cmd.Source } else { throw "codex CLI not found" }
}

$promptPath = Join-Path $PSScriptRoot "_codex-prompt.txt"
if (-not (Test-Path $promptPath)) {
  throw "Missing $promptPath — recreate from CODEX-LOOP.md"
}

$log = Join-Path $PSScriptRoot "codex-wake-last.jsonl"
$msg = Join-Path $PSScriptRoot "_codex-wake-last-message.txt"
$err = Join-Path $PSScriptRoot "_codex-wake.err.log"
$pidFile = Join-Path $PSScriptRoot "_codex-wake.pid"

if (Test-Path (Join-Path $PSScriptRoot "STOP_CLONE_WAKES")) {
  Show-Toast "Codex wake skipped" "STOP_CLONE_WAKES is present"
  exit 0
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
$p.StandardInput.Write((Get-Content $promptPath -Raw))
$p.StandardInput.Close()

$fsOut = [IO.File]::Open($log, "Create", "Write", "Read")
$fsErr = [IO.File]::Open($err, "Create", "Write", "Read")
$null = $p.StandardOutput.BaseStream.CopyToAsync($fsOut)
$null = $p.StandardError.BaseStream.CopyToAsync($fsErr)
Set-Content -Path $pidFile -Value $p.Id
Show-Toast "Codex wake started" "pid $($p.Id) — clone backlog loop"
exit 0
