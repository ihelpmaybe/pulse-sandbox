$dir = 'C:\Users\punki\.cursor\projects\c-Users-punki-Desktop-windows-clone\agent-transcripts\43db1b66-d626-44ca-bdfc-4187ae00a873\subagents'
$out = 'c:\Users\punki\Desktop\windows-clone\pulse-sandbox\lab\_swarm-raw'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$n = 0
Get-ChildItem $dir -Filter '*.jsonl' | ForEach-Object {
  $base = $_.BaseName.Substring(0, 8)
  $all = Get-Content -LiteralPath $_.FullName -Raw
  $destOk = Join-Path $out ($base + '.txt')
  $destMiss = Join-Path $out ($base + '-miss.txt')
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
Get-ChildItem $out | Select-Object Name, Length
