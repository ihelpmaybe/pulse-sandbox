# Lab: fork PulseChain on Anvil, swap PLS→HEX via PulseX Router02, print HEX balance.
# Test / demo HD only — not Trezor. Default: stop Anvil when done (use -KeepAnvil to leave running).
param(
  [switch]$KeepAnvil
)

$ErrorActionPreference = "Stop"

$ForkUrl = "https://pulsechain-rpc.publicnode.com"
$Rpc = "http://127.0.0.1:8545"
$ChainId = 369

$Router = "0x165C3410fC91EF562C50559f7d2289fEbed552d9"
$Wpls = "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"
$Hex = "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39"
$User = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
# Official Anvil account #0 (Foundry default mnemonic) — Test / demo HD only, never Trezor
$Pk = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
$SwapValue = "1000000000000000000000" # 1000 PLS

function Resolve-Tool([string]$Name) {
  $cmd = Get-Command $Name -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $foundry = Join-Path $env:USERPROFILE ".foundry\bin\$Name.exe"
  if (Test-Path $foundry) { return $foundry }
  throw "$Name not found (install Foundry or add to PATH)"
}

$Anvil = Resolve-Tool "anvil"
$Cast = Resolve-Tool "cast"

function Test-AnvilRpc {
  try {
    & $Cast block-number --rpc-url $Rpc 2>$null | Out-Null
    return $LASTEXITCODE -eq 0
  } catch {
    return $false
  }
}

function Wait-AnvilReady {
  param([int]$TimeoutSec = 90)
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    if (Test-AnvilRpc) { return }
    Start-Sleep -Milliseconds 500
  }
  throw "Anvil RPC $Rpc did not become ready within ${TimeoutSec}s"
}

$startedAnvil = $false
$anvilProc = $null

if (-not (Test-AnvilRpc)) {
  Write-Host "Starting Anvil fork (chain $ChainId) …"
  $anvilProc = Start-Process -FilePath $Anvil -ArgumentList @(
    "--fork-url", $ForkUrl,
    "--chain-id", "$ChainId",
    "--port", "8545",
    "--accounts", "1",
    "--balance", "100000000"
  ) -PassThru -WindowStyle Hidden
  $startedAnvil = $true
  Wait-AnvilReady
  Write-Host "Anvil ready (pid $($anvilProc.Id))"
} else {
  Write-Host "Using existing Anvil at $Rpc"
}

try {
  $ts = & $Cast block latest --field timestamp --rpc-url $Rpc
  $dl = [int]$ts + 3600

  Write-Host "Swap PLS -> HEX (Router02, legacy tx) …"
  & $Cast send $Router `
    "swapExactETHForTokens(uint256,address[],address,uint256)" `
    0 "[$Wpls,$Hex]" $User $dl `
    --value $SwapValue --legacy --private-key $Pk --rpc-url $Rpc
  if ($LASTEXITCODE -ne 0) { throw "cast send failed (exit $LASTEXITCODE)" }

  $bal = $null
  for ($i = 0; $i -lt 5; $i++) {
    try {
      $bal = & $Cast call $Hex "balanceOf(address)(uint256)" $User --rpc-url $Rpc
      if ($LASTEXITCODE -eq 0 -and $bal) { break }
    } catch { }
    Start-Sleep -Milliseconds 400
  }

  if ($bal) {
    # cast may print "478575868 [4.785e8]" — take the leading integer
    $raw = ([string]$bal -split '\s+')[0]
    Write-Host "HEX balance (raw): $raw"
    try {
      $human = [decimal]$raw / [decimal]1e8
      Write-Host "HEX balance (8 dp): $human"
    } catch {
      Write-Host "HEX balance (human): (parse skipped)"
    }
  } else {
    Write-Host "HEX balanceOf unavailable (fork eth_call quirk); swap tx was sent — check receipt logs."
  }
} finally {
  if ($startedAnvil -and -not $KeepAnvil) {
    if ($anvilProc -and -not $anvilProc.HasExited) {
      Write-Host "Stopping Anvil (pid $($anvilProc.Id)) …"
      Stop-Process -Id $anvilProc.Id -Force -ErrorAction SilentlyContinue
    }
  } elseif ($KeepAnvil -and $startedAnvil) {
    Write-Host "Anvil left running at $Rpc (pid $($anvilProc.Id)); use desk Lab Anvil RPC or stop manually."
  }
}