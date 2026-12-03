# Read-only check for the desk's local PulseChain endpoint.
$ErrorActionPreference = "Stop"
$endpoint = "http://127.0.0.1:8545"
function Read-DeskRpcQuantity([string]$method) {
  $body = @{ jsonrpc = "2.0"; id = 1; method = $method; params = @() } | ConvertTo-Json -Compress
  $reply = Invoke-RestMethod -Uri $endpoint -Method Post -ContentType "application/json" -Body $body -TimeoutSec 10
  if ($reply.error -or $reply.result -notmatch '^0x[0-9a-f]+$') {
    throw "Local RPC returned an invalid response to $method."
  }
  return [Convert]::ToUInt64($reply.result.Substring(2), 16)
}

$deskChain = Read-DeskRpcQuantity "eth_chainId"
if ($deskChain -ne 369) { throw "Local RPC reported chain $deskChain. Expected PulseChain (369)." }
$deskHeight = Read-DeskRpcQuantity "eth_blockNumber"
Write-Output "Local RPC reports chain $deskChain at block $deskHeight."
