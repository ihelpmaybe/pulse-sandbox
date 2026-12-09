# One-shot extract of Swarm sections from agent transcript jsonl.
# Set AGENT_TRANSCRIPTS_DIR to the subagents folder, or pass -Dir.
param(
  [string]$Dir = $env:AGENT_TRANSCRIPTS_DIR,
  [string]$Out = (Join-Path $PSScriptRoot "_swarm-raw")
)

if (-not $Dir) {
  throw "Set AGENT_TRANSCRIPTS_DIR or pass -Dir to the transcript subagents folder."
}
if (-not (Test-Path -LiteralPath $Dir)) {
  throw "Transcript dir not found: $Dir"
}

New-Item -ItemType Directory -Force -Path $Out | Out-Null
$n = 0
Get-ChildItem -LiteralPath $Dir -Filter '*.jsonl' | ForEach-Object {
  $base = $_.BaseName.Substring(0, 8)
  $all = Get-Content -LiteralPath $_.FullName -Raw
  $destOk = Join-Path $Out ($base + '.txt')
  $destMiss = Join-Path $Out ($base + '-miss.txt')
  if ($all -match '## Swarm') {
    $idx = $all.LastIndexOf('## Swarm')
    $chunk = $all.Substring($idx)
    $chunk = $chunk.Replace('\n', [string][char]10)
    $chunk = $chunk.Replace('\"', '"')
    Set-Content -LiteralPath $destOk -Value $chunk -Encoding UTF8
    $n++
  } else {
    Set-Content -LiteralPath $destMiss -Value ('NO SWARM HEADER len=' + $all.Length) -Encoding UTF8
  }
}
Write-Output ('extracted=' + $n)
Get-ChildItem $Out | Select-Object Name, Length
