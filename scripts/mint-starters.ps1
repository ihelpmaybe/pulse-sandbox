# Mint lab/starters/swarm/*.md from open TODO-SWARM.md checkboxes.
# Idempotent. Does not touch product code.
param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path,
  [int]$MaxNew = 0
)

$swarmMd = Join-Path $RepoRoot "lab\TODO-SWARM.md"
$outDir = Join-Path $RepoRoot "lab\starters\swarm"
$doneDir = Join-Path $RepoRoot "lab\starters\_done"
New-Item -ItemType Directory -Force -Path $outDir, $doneDir | Out-Null

if (-not (Test-Path $swarmMd)) { throw "missing $swarmMd" }

$existing = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
Get-ChildItem $outDir, $doneDir -Filter "SW-*.md" -File -EA SilentlyContinue | ForEach-Object {
  if ($_.BaseName -match '^(SW-\d+)') { [void]$existing.Add($matches[1]) }
}

$n = 0
$seq = 0
Get-Content $swarmMd | ForEach-Object {
  if ($_ -notmatch '^- \[ \] (.+)$') { return }
  $title = $matches[1].Trim()
  if ($title.Length -lt 8) { return }
  $seq++
  $id = "SW-{0:D4}" -f $seq
  # Stable id from line hash so renumbering swarm doesn't duplicate forever
  $hash = [BitConverter]::ToString(
    [Security.Cryptography.SHA256]::Create().ComputeHash(
      [Text.Encoding]::UTF8.GetBytes($title.ToLowerInvariant())
    )
  ).Replace("-", "").Substring(0, 10).ToLowerInvariant()
  $fid = "SW-$hash"
  if ($existing.Contains($fid)) { return }
  # also skip if any file already contains this title snippet
  $safe = ($title -replace '[^\w\-]+', '-').Trim('-')
  if ($safe.Length -gt 48) { $safe = $safe.Substring(0, 48).TrimEnd('-') }
  $path = Join-Path $outDir "$fid-$safe.md"
  if (Test-Path $path) { return }
  if (Get-ChildItem $doneDir -Filter "$fid-*.md" -EA SilentlyContinue) { return }

  $body = @"
---
id: $fid
sev: P2
lane: swarm
hours: 1-3
---

# JOB
$title

# DONE WHEN
- Smallest shippable slice lands in real source (not a new essay).
- ``npm run typecheck`` green.
- Behavior matches the job line; no pretend hardware / fake burns / mainnet nag.

# TOUCH
- Infer from the job line (prefer existing ``src/`` / ``scripts/`` / ``lab/`` paths named there).
- If the line names a file, start there.

# BANS
- No second desk or parallel wallet stack
- Lab HD ≠ Trezor / hardware
- No Origin; no secrets in commits
- One starter per turn — then move this file to ``lab/starters/_done/``
"@
  Set-Content -LiteralPath $path -Value $body -Encoding UTF8
  [void]$existing.Add($fid)
  $n++
  if ($MaxNew -gt 0 -and $n -ge $MaxNew) { break }
}

$open = (Get-ChildItem $outDir -Filter "*.md" -File).Count
$done = (Get-ChildItem $doneDir -Filter "*.md" -File -EA SilentlyContinue).Count
Write-Output "minted=$n swarmOpen=$open startersDone=$done"
# Refresh desk catalog + foundation spine (idempotent)
& (Join-Path $PSScriptRoot "mint-desk-starters.ps1") -RepoRoot $RepoRoot
& (Join-Path $PSScriptRoot "mint-foundation-starters.ps1") -RepoRoot $RepoRoot
