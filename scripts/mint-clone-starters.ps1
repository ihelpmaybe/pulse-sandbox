# Mint lab/starters/clone/*.md from lab/clone/SITE-BACKLOG.md.
# PulseChain.com clone track — NOT "Pulse Tape" (that's the markets board surface).
# Idempotent. Does not touch product code.
param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,
  [int]$MaxNew = 0
)

$RepoRoot = (Resolve-Path $RepoRoot).Path
$source = Join-Path $RepoRoot "lab\clone\SITE-BACKLOG.md"
if (-not (Test-Path $source)) { throw "missing $source" }

$outDir = Join-Path $RepoRoot "lab\starters\clone"
$doneDir = Join-Path $RepoRoot "lab\starters\_done"
$legacyTape = Join-Path $RepoRoot "lab\starters\tape"
New-Item -ItemType Directory -Force -Path $outDir, $doneDir | Out-Null

$existing = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
$scanDirs = @($outDir, $doneDir)
if (Test-Path $legacyTape) { $scanDirs += $legacyTape }
Get-ChildItem $scanDirs -Filter "TAPE-*.md" -File -EA SilentlyContinue | ForEach-Object {
  if ($_.BaseName -match '^(TAPE-[a-f0-9]+)') { [void]$existing.Add($matches[1]) }
  elseif ($_.BaseName -match '^(TAPE-[\w\-]+)') { [void]$existing.Add($matches[1]) }
}

function Get-Sev([string]$title, [string]$section) {
  if ($title -match '\bP0\b' -or $section -match 'P0') { return "P0" }
  if ($title -match '\bP1\b' -or $section -match 'P1') { return "P1" }
  if ($title -match '\bP2\b' -or $section -match 'P2') { return "P2" }
  if ($title -match '\bP3\b' -or $section -match 'P3') { return "P3" }
  return "P1"
}

function New-CloneStarter([string]$title, [string]$sev, [string]$doneWhen) {
  if ($title.Length -lt 8) { return $false }
  foreach ($k in @('KILL', 'PAUSED', 'HANDED OFF', 'ASK FIRST', 'BLOCKED')) {
    if ($title -match [regex]::Escape($k)) { return $false }
  }

  $hash = [BitConverter]::ToString(
    [Security.Cryptography.SHA256]::Create().ComputeHash(
      [Text.Encoding]::UTF8.GetBytes($title.ToLowerInvariant())
    )
  ).Replace("-", "").Substring(0, 10).ToLowerInvariant()
  # Keep TAPE- id prefix so remints stay idempotent with first-pass files.
  $fid = "TAPE-$hash"
  if ($existing.Contains($fid)) { return $false }
  if (Get-ChildItem $doneDir -Filter "$fid-*.md" -EA SilentlyContinue) { return $false }

  $safe = ($title -replace '[^\w\-]+', '-').Trim('-')
  if ($safe.Length -gt 48) { $safe = $safe.Substring(0, 48).TrimEnd('-') }
  $path = Join-Path $outDir "$fid-$safe.md"
  if (Test-Path $path) { return $false }

  if (-not $doneWhen) { $doneWhen = "Ship an observable artifact named by the job line." }

  $body = @"
---
id: $fid
sev: $sev
lane: clone
hours: 1-4
source: lab/clone/SITE-BACKLOG.md
---

# JOB
$title

# DONE WHEN
- $doneWhen
- ``npm run typecheck`` green when TS/CSS touched.
- Verifiable on the markets board (``tape.html``) vs https://pulsechain.com/ — not an essay-only finish.

# TOUCH
- Prefer ``src/ui/PulseHome.tsx``, ``src/ui/TapeBoard.tsx``, ``src/ui/TapeChart.tsx``, ``src/styles/pulse-home.css``, ``src/styles/tape.css``, ``src/lib/tapeFeed.ts``, ``src/lib/pulseHomeChain.ts``
- Infer from the job line; start at the named surface.

# BANS
- No fake PLSX burn totals / Lab HD as Trezor / Origin / mainnet nag
- No second app or parallel wallet stack
- One starter per turn — then move this file to ``lab/starters/_done/``
- Do not call this job "Pulse Tape" — Pulse Tape is the board; this lane is the PulseChain.com clone track
"@
  Set-Content -LiteralPath $path -Value $body -Encoding UTF8
  [void]$existing.Add($fid)
  return $true
}

$n = 0
$section = ""
Get-Content $source -Encoding UTF8 | ForEach-Object {
  $line = $_
  if ($line -match '^##\s+(.+)$') { $section = $matches[1]; return }
  if ($line -match '^- \[x\]') { return }
  if ($line -notmatch '^- \[ \] (.+)$') { return }

  $raw = $matches[1].Trim()
  $doneWhen = $null
  $title = $raw
  if ($raw -match '^(.*?)\s+done\s*=\s*(.+)$') {
    $title = $matches[1].Trim()
    $doneWhen = $matches[2].Trim()
  }
  $sev = Get-Sev $title $section
  if (New-CloneStarter $title $sev $doneWhen) {
    $n++
    if ($MaxNew -gt 0 -and $n -ge $MaxNew) { break }
  }
}

$open = (Get-ChildItem $outDir -Filter "TAPE-*.md" -File -EA SilentlyContinue).Count
$done = @(Get-ChildItem $doneDir -Filter "TAPE-*.md" -File -EA SilentlyContinue).Count
Write-Output "repo=pulse-sandbox source=SITE-BACKLOG.md minted=$n cloneOpen=$open cloneDone=$done"
