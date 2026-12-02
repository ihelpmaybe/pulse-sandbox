# Mint lab/starters/found/*.md from open TODO-LIBRARY.md checkboxes (full foundation spine).
# Idempotent. Does not touch product code.
param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

$lib = Join-Path $RepoRoot "lab\TODO-LIBRARY.md"
$outDir = Join-Path $RepoRoot "lab\starters\found"
$doneDir = Join-Path $RepoRoot "lab\starters\_done"
New-Item -ItemType Directory -Force -Path $outDir, $doneDir | Out-Null
if (-not (Test-Path $lib)) { throw "missing $lib" }

function Get-Sev([string]$section) {
  $s = $section.ToLowerInvariant()
  if ($s -match '^g(1|2|8|11)\b') { return "P0" }
  if ($s -match '^g\d') { return "P1" }
  if ($s -match '^b(1|2|16)\b' -or $s -match '^b16b' -or $s -match '^[ij]\d') { return "P1" }
  if ($s -match '^d[01]\b') { return "P1" }
  if ($s -match '^h3b') { return "P1" }
  if ($s -match '^a\b') { return "P2" }
  return "P2"
}

function Get-Hours([string]$sev) {
  switch ($sev) { "P0" { "2-4" } "P1" { "1-3" } default { "1-2" } }
}

$sha = [Security.Cryptography.SHA256]::Create()
$existing = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
Get-ChildItem $outDir, $doneDir -Filter "LIB-*.md" -File -EA SilentlyContinue | ForEach-Object {
  if ($_.BaseName -match '^(LIB-[a-f0-9]+)') { [void]$existing.Add($matches[1]) }
}

$section = "library"
$n = 0
Get-Content $lib | ForEach-Object {
  if ($_ -match '^## (.+)$') {
    $section = $matches[1].Trim()
    return
  }
  if ($_ -match '^### (.+)$') {
    $section = $matches[1].Trim()
    return
  }
  if ($_ -notmatch '^- \[ \] (.+)$') { return }
  $title = $matches[1].Trim()
  if ($title.Length -lt 6) { return }

  $hash = [BitConverter]::ToString(
    $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes(($section + "|" + $title).ToLowerInvariant()))
  ).Replace("-", "").Substring(0, 10).ToLowerInvariant()
  $fid = "LIB-$hash"
  if ($existing.Contains($fid)) { return }

  $safe = ($title -replace '[^\w\-]+', '-').Trim('-')
  if ($safe.Length -gt 52) { $safe = $safe.Substring(0, 52).TrimEnd('-') }
  $path = Join-Path $outDir "$fid-$safe.md"
  if (Test-Path $path) { return }
  if (Get-ChildItem $doneDir -Filter "$fid-*.md" -EA SilentlyContinue) { return }

  $sev = Get-Sev $section
  $hours = Get-Hours $sev
  $secShort = if ($section.Length -gt 60) { $section.Substring(0, 60) } else { $section }

  $body = @"
---
id: $fid
sev: $sev
lane: found
section: $secShort
hours: $hours
---

# JOB
$title

# CONTEXT
Foundation spine from ``lab/TODO-LIBRARY.md`` · section **$secShort**.
Desk-first: strengthen the shell / contract before inventing a parallel app.
See ``lab/ROI-PLAN.md`` (D0 → D1 → M0).

# DONE WHEN
- Smallest shippable slice in real source (or honest docs/smoke if the job is documentation-only).
- ``npm run typecheck`` green when code touched.
- Does not bypass clear-sign, polite RPC, or reality badges.
- No Lab HD labeled as Trezor/hardware; no fake burns; no mainnet nag.

# TOUCH
- Prefer paths named in the job line.
- Else start from existing ``src/`` / ``scripts/`` / ``lab/`` peers for this section.
- New UI → ``src/ui/`` · chain logic → ``src/chain/`` · modules → ``src/modules/``.

# BANS
- No second desk / parallel wallet stack
- No Origin; no secrets in commits
- One starter per turn — then move this file to ``lab/starters/_done/``
"@
  Set-Content -LiteralPath $path -Value $body -Encoding UTF8
  [void]$existing.Add($fid)
  $n++
}

$open = @(Get-ChildItem $outDir -Filter "*.md" -File).Count
$bySev = Get-ChildItem $outDir -Filter "*.md" -File | ForEach-Object {
  if ((Get-Content $_.FullName -TotalCount 6) -join "`n" -match 'sev:\s*(P\d)') { $matches[1] } else { "?" }
} | Group-Object | ForEach-Object { "$($_.Name)=$($_.Count)" }
Write-Output "minted=$n foundOpen=$open sev=[$($bySev -join ', ')]"
