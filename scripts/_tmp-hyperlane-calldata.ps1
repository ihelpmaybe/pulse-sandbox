function ConvertTo-AbiWordHex([string]$hexNo0x, [int]$bytes = 32) {
  $h = $hexNo0x.ToLowerInvariant() -replace '^0x', ''
  if ($h.Length % 2 -eq 1) { $h = "0$h" }
  $need = $bytes * 2
  if ($h.Length -gt $need) { $h = $h.Substring($h.Length - $need) }
  return $h.PadLeft($need, "0")
}
$sel = "8bd90b82"
$dest = ConvertTo-AbiWordHex ([Convert]::ToString(369, 16))
$recv = ConvertTo-AbiWordHex "eaEAcA6cB7806e815CF7D75A637EC96159519230"
$amt = ConvertTo-AbiWordHex (([bigint]100000000).ToString("x"))
$data = "0x$sel$dest$recv$amt"
Write-Output $data
$expect = "0x8bd90b820000000000000000000000000000000000000000000000000000000000000171000000000000000000000000eaEAcA6cB7806e815CF7D75A637EC961595192300000000000000000000000000000000000000000000000000000000005f5e100"
if ($data.ToLowerInvariant() -eq $expect.ToLowerInvariant()) { Write-Output "MATCH" } else { Write-Output "MISMATCH"; exit 1 }
