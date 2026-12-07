# Pulse Sandbox — local static server for the portable web pack (normie zip).
# Serves this folder on localhost and opens the browser. No Node.
# Also forwards allowlisted POST /rpc-proxy (same idea as vite-rpc-proxy)
# and GET probes (/bridge-probe official·liberty·provex·coast·kraken, …)
# plus /tape-dex + /tape-gecko + /hexchart-api (same idea as the Vite dev proxy).
# Hidden via Open-Pulse-Sandbox.vbs. Stops on Quit, tab close (bye+grace), or idle.
#
# Test-RpcUrlAllowed parity with src/lib/rpcUrlPolicy.ts:
#   block metadata (169.254.*) · no userinfo · https for public · http only LAN/local
#   catalog hosts from rpc-allow-hosts.json (emit-rpc-allow-hosts.mts / desk-pack)

param([switch]$Tape, [switch]$NoBrowser)
$ErrorActionPreference = "Stop"
$root = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
# Do not keep the pack folder as cwd — that locks the folder for delete on Windows.
try { Set-Location -LiteralPath $env:TEMP } catch { }
$preferredPorts = 5179..5189
$script:ShouldStop = $false
$script:LastBeat = [datetime]::UtcNow
$script:StartedAt = [datetime]::UtcNow
$script:SeenClient = $false
$script:PendingBye = $false
$script:ByeAt = $null
$byeGraceSec = 3
$idleQuitSec = 45
$orphanQuitSec = 90

function Get-ContentType([string]$path) {
  switch -Regex ($path) {
    '\.html$' { "text/html; charset=utf-8"; break }
    '\.js$' { "text/javascript; charset=utf-8"; break }
    '\.css$' { "text/css; charset=utf-8"; break }
    '\.json$' { "application/json"; break }
    '\.webmanifest$' { "application/manifest+json"; break }
    '\.svg$' { "image/svg+xml"; break }
    '\.png$' { "image/png"; break }
    '\.jpe?g$' { "image/jpeg"; break }
    '\.woff2?$' { "font/woff2"; break }
    '\.ico$' { "image/x-icon"; break }
    default { "application/octet-stream" }
  }
}

function Write-JsonResponse($res, [int]$code, [string]$json) {
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)
  $res.StatusCode = $code
  $res.ContentType = "application/json; charset=utf-8"
  $res.Headers.Add("Cache-Control", "no-store")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Touch-Beat {
  $script:LastBeat = [datetime]::UtcNow
  $script:SeenClient = $true
  $script:PendingBye = $false
  $script:ByeAt = $null
}

function Test-ShouldIdleQuit {
  $now = [datetime]::UtcNow
  if (-not $script:SeenClient) {
    return (($now - $script:StartedAt).TotalSeconds -ge $orphanQuitSec)
  }
  $idle = ($now - $script:LastBeat).TotalSeconds
  if ($idle -ge $idleQuitSec) { return $true }
  if ($script:PendingBye -and $script:ByeAt) {
    $sinceBye = ($now - $script:ByeAt).TotalSeconds
    if ($sinceBye -ge $byeGraceSec -and $idle -ge ($byeGraceSec - 0.5)) {
      return $true
    }
  }
  return $false
}

function Get-RpcAllowHosts {
  $hosts = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
  $pack = Join-Path $root "rpc-allow-hosts.json"
  if (Test-Path -LiteralPath $pack -PathType Leaf) {
    try {
      $arr = Get-Content -LiteralPath $pack -Raw | ConvertFrom-Json
      foreach ($h in $arr) { [void]$hosts.Add([string]$h) }
    } catch { }
  }
  # Fallback core Pulse + ETH public hosts if pack file missing
  foreach ($h in @(
      "127.0.0.1:8545",
      "localhost:8545",
      "127.0.0.1:8546",
      "localhost:8546",
      "127.0.0.1:8555",
      "localhost:8555",
      "127.0.0.1:18545",
      "localhost:18545",
      "pulsechain-rpc.publicnode.com",
      "rpc.pulsechain.com",
      "rpc.hairylabs.io",
      "rpc.lite.projectpi.xyz",
      "ethereum-rpc.publicnode.com",
      "eth.llamarpc.com",
      "rpc.ankr.com",
      "cloudflare-eth.com"
    )) { [void]$hosts.Add($h) }
  return $hosts
}

$script:RpcAllow = Get-RpcAllowHosts

$script:MiniRpcLoopbackPorts = @(8545, 8546, 8555, 18545)

function Test-LoopbackHost([string]$hostName) {
  $h = $hostName.ToLowerInvariant()
  return ($h -eq "localhost" -or $h -eq "127.0.0.1" -or $h -eq "::1")
}

function Test-MiniRpcLoopbackPort([string]$hostName, [int]$port) {
  if (-not (Test-LoopbackHost $hostName)) { return $true }
  return $script:MiniRpcLoopbackPorts -contains $port
}

function Test-LanOrLocal([string]$hostName) {
  $h = $hostName.ToLowerInvariant()
  if ($h -eq "localhost" -or $h -eq "127.0.0.1" -or $h -eq "::1") { return $true }
  $parts = $h.Split(".")
  if ($parts.Count -ne 4) { return $false }
  $a = 0; $b = 0
  if (-not [int]::TryParse($parts[0], [ref]$a)) { return $false }
  if (-not [int]::TryParse($parts[1], [ref]$b)) { return $false }
  if ($a -eq 10 -or $a -eq 127) { return $true }
  if ($a -eq 192 -and $b -eq 168) { return $true }
  if ($a -eq 172 -and $b -ge 16 -and $b -le 31) { return $true }
  return $false
}

# Returns $null when allowed; otherwise same reason strings as src/lib/rpcUrlPolicy.ts
function Get-RpcUrlDenyReason([string]$url) {
  try {
    $u = [Uri]$url
    if ($u.UserInfo) { return "no user or password in the url" }
    if ($u.Scheme -ne "http" -and $u.Scheme -ne "https") { return "http or https only" }
    $hostName = $u.Host.ToLowerInvariant()
    if ($hostName -eq "169.254.169.254" -or $hostName.StartsWith("169.254.")) { return "blocked host" }
    if ($script:RpcAllow.Contains($u.Authority)) { return $null }
    if ($u.Scheme -eq "http" -and -not (Test-LanOrLocal $hostName)) {
      return "custom public RPC must be https"
    }
    if ($u.Scheme -eq "http" -and (Test-LoopbackHost $hostName) -and
        -not (Test-MiniRpcLoopbackPort $hostName $u.Port)) {
      return "loopback mini RPC port not allowlisted"
    }
    return $null
  } catch {
    return "bad url"
  }
}

function Test-RpcUrlAllowed([string]$url) {
  return $null -eq (Get-RpcUrlDenyReason $url)
}

function Get-QueryParam([uri]$uri, [string]$name) {
  $q = $uri.Query.TrimStart("?")
  if ([string]::IsNullOrWhiteSpace($q)) { return $null }
  foreach ($pair in $q.Split("&")) {
    $kv = $pair.Split("=", 2)
    if ($kv.Count -ge 2 -and $kv[0] -eq $name) {
      return [Uri]::UnescapeDataString($kv[1])
    }
  }
  return $null
}

function Invoke-LocalGet([string]$target, $res) {
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $text = $wc.DownloadString($target)
    $bytes = [Text.Encoding]::UTF8.GetBytes($text)
    $res.StatusCode = 200
    $res.ContentType = "text/plain; charset=utf-8"
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch {
    Write-JsonResponse $res 502 ("{`"error`":`"" + ($_.Exception.Message -replace '"','''') + "`"}")
  }
}

function Get-PortfolioProbeOrigin([string]$venue) {
  switch ($venue) {
    "ours" { "http://127.0.0.1:3131/"; break }
    "blubox" { "https://blubox.watch/"; break }
    "lume" { "https://lume.website/"; break }
    "stats" { "https://www.pulsechainstats.com/"; break }
    default { "http://127.0.0.1:3131/" }
  }
}

function Get-BridgeProbeOrigin([string]$venue) {
  switch ($venue) {
    "liberty" { "https://libertyswap.finance/"; break }
    "provex" { "https://provex.com/"; break }
    "coast" { "https://app.0xcoast.com/"; break }
    "kraken" { "https://www.kraken.com/"; break }
    default { "https://bridge.pulsechain.com/" }
  }
}

function Invoke-PortfolioBag($req, $res) {
  $address = Get-QueryParam $req.Url "address"
  if ([string]::IsNullOrWhiteSpace($address) -or $address -notmatch '^0x[a-fA-F0-9]{40}$') {
    Write-JsonResponse $res 400 '{"error":"need 0x address"}'
    return
  }
  $url = "http://127.0.0.1:3131/api/agent/bag?address=$([Uri]::EscapeDataString($address))"
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $text = $wc.DownloadString($url)
    $bytes = [Text.Encoding]::UTF8.GetBytes($text)
    $res.StatusCode = 200
    $res.ContentType = "application/json; charset=utf-8"
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch {
    Write-JsonResponse $res 502 '{"error":"Ours bag unreachable (:3131)"}'
  }
}

function Invoke-DefillamaPulseTvl($res) {
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $text = $wc.DownloadString("https://api.llama.fi/v2/chains")
    $chains = $text | ConvertFrom-Json
    $pulse = $null
    foreach ($c in $chains) {
      $n = ([string]$c.name).ToLowerInvariant()
      if ($n -eq "pulse" -or $n -eq "pulsechain") { $pulse = $c; break }
    }
    if (-not $pulse) {
      Write-JsonResponse $res 200 '{"error":"Pulse chain not in llama v2/chains"}'
      return
    }
    $tvl = $pulse.tvl
    $sym = if ($pulse.tokenSymbol) { [string]$pulse.tokenSymbol } else { "PLS" }
    $name = [string]$pulse.name
    $payload = "{`"tvl`":$tvl,`"tokenSymbol`":`"$sym`",`"name`":`"$name`",`"source`":`"defillama`"}"
    Write-JsonResponse $res 200 $payload
  } catch {
    Write-JsonResponse $res 502 ("{`"error`":`"" + ($_.Exception.Message -replace '"','''') + "`"}")
  }
}

# Desk Reach — same fan-out as Vite DESK_REACH_TARGETS (scripts/desk-reach-targets.json)
$script:DeskReachCacheJson = $null
$script:DeskReachCacheAt = [datetime]::MinValue
$script:ReachTtlSec = 90

function Get-DeskReachTargets {
  $path = Join-Path $root "desk-reach-targets.json"
  if (-not (Test-Path -LiteralPath $path)) {
    $path = Join-Path $PSScriptRoot "desk-reach-targets.json"
  }
  if (-not (Test-Path -LiteralPath $path)) { return @() }
  try {
    return @(Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json)
  } catch {
    return @()
  }
}

function Invoke-DeskReachProbe($target) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  $id = [string]$target.id
  $label = [string]$target.label
  $claim = [string]$target.claim
  $url = [string]$target.url
  $kind = [string]$target.kind
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    if ($kind -eq "rpc") {
      $wc.Headers["Content-Type"] = "application/json"
      $body = '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'
      $text = $wc.UploadString($url, "POST", $body)
      $ok = ($text -match '"result"' -or $text -match '"jsonrpc"')
      $note = if ($text.Length -gt 120) { $text.Substring(0, 120) } else { $text }
      $status = 200
      if ($ok -and $null -ne $target.expectChainId) {
        try {
          $chainBody = '{"jsonrpc":"2.0","id":2,"method":"eth_chainId","params":[]}'
          $chainText = $wc.UploadString($url, "POST", $chainBody)
          $chainObj = $chainText | ConvertFrom-Json
          $parsed = [Convert]::ToInt32([string]$chainObj.result, 16)
          if ($parsed -ne [int]$target.expectChainId) {
            $ok = $false
            $note = "chainId $parsed ≠ $($target.expectChainId)"
          }
        } catch {
          $ok = $false
          $note = $_.Exception.Message
        }
      }
    } else {
      $text = $wc.DownloadString($url)
      $ok = $true
      $status = 200
      $note = $null
      if ($id -eq "tokensex") {
        # DownloadString only succeeds on 2xx — treat success as 200
        $ok = $true
      }
      if ($id -eq "suite") {
        $ok = $true
        $note = "Suite /status"
      }
      if ($id -eq "simpleswap-api") {
        $ok = $false
        $note = "x-api-key required"
      }
    }
    $sw.Stop()
    return [ordered]@{
      id = $id; label = $label; claim = $claim; ok = [bool]$ok
      status = $status; ms = [int]$sw.ElapsedMilliseconds; note = $note
    }
  } catch {
    $sw.Stop()
    $msg = $_.Exception.Message
    $status = $null
    $note = $msg
    if ($id -eq "suite" -and $msg -match "404") {
      $note = "Suite Desktop missing — /status not up"
    }
    if ($id -eq "simpleswap-api" -and $msg -match "401") {
      $note = "x-api-key required"
    }
    if ($id -eq "tokensex" -and $msg -match "403") {
      $note = "403 blocked from desk"
    }
    return [ordered]@{
      id = $id; label = $label; claim = $claim; ok = $false
      status = $status; ms = [int]$sw.ElapsedMilliseconds; note = $note
    }
  }
}

# Hyperlane USDC warp (Ethereum → Pulse) — matches src/chain/hyperlane.ts
$script:HyperlaneWarp = "0x7E5db36f762A3eae5d6ef18f16dEe9DF619bb539"
$script:HyperlaneDomain = 369
$script:HyperlaneFallbackRecipient = "0xeaEAcA6cB7806e815CF7D75A637EC96159519230"
$script:HyperlaneSelector = "8bd90b82" # quoteTransferRemote(uint32,bytes32,uint256)
$script:EthPublicRpc = "https://ethereum-rpc.publicnode.com"

function ConvertTo-UsdcWei([string]$amountUsdc) {
  if ([string]::IsNullOrWhiteSpace($amountUsdc) -or $amountUsdc -notmatch '^\d+(\.\d+)?$') {
    return $null
  }
  $parts = $amountUsdc.Split(".")
  $whole = [bigint]$parts[0]
  $frac = if ($parts.Count -gt 1) { $parts[1] } else { "" }
  $padded = ($frac + "000000").Substring(0, [Math]::Min(6, ($frac + "000000").Length))
  if ($padded.Length -lt 6) { $padded = $padded.PadRight(6, "0") }
  $padded = $padded.Substring(0, 6)
  return ($whole * [bigint]1000000) + [bigint]$padded
}

function ConvertTo-AbiWordHex([string]$hexNo0x, [int]$bytes = 32) {
  $h = $hexNo0x.ToLowerInvariant() -replace '^0x', ''
  if ($h.Length % 2 -eq 1) { $h = "0$h" }
  $need = $bytes * 2
  if ($h.Length -gt $need) { $h = $h.Substring($h.Length - $need) }
  return $h.PadLeft($need, "0")
}

function New-HyperlaneQuoteCalldata([string]$recipient, [bigint]$amountWei) {
  $dest = ConvertTo-AbiWordHex ([Convert]::ToString($script:HyperlaneDomain, 16))
  $recv = ($recipient -replace '^0x', '').ToLowerInvariant()
  if ($recv.Length -ne 40) { return $null }
  $recvWord = ConvertTo-AbiWordHex $recv
  $amt = ConvertTo-AbiWordHex ([string]$amountWei.ToString("x"))
  return "0x$($script:HyperlaneSelector)$dest$recvWord$amt"
}

function ConvertFrom-HexUInt([string]$word) {
  $h = $word.TrimStart("0")
  if ([string]::IsNullOrWhiteSpace($h)) { return [bigint]0 }
  return [bigint]::Parse($h, [System.Globalization.NumberStyles]::HexNumber)
}

function ConvertFrom-HyperlaneQuoteResult([string]$hex, [string]$amountUsdc, [string]$recipient) {
  $h = ($hex -replace '^0x', '').ToLowerInvariant()
  if ($h.Length -lt 192) { return $null }
  # dynamic array: offset · length · (addr,amount) × N
  $len = [int](ConvertFrom-HexUInt $h.Substring(64, 64))
  if ($len -lt 1) { return $null }
  $base = 128
  $nativeAmt = ConvertFrom-HexUInt $h.Substring($base + 64, 64)
  $totalUsdcWei = ""
  $totalUsdcHuman = $amountUsdc
  if ($len -ge 2) {
    $tokenAmt = ConvertFrom-HexUInt $h.Substring($base + 128 + 64, 64)
    $totalUsdcWei = [string]$tokenAmt
    $totalUsdcHuman = ([double]$tokenAmt / 1e6).ToString("0.######", [CultureInfo]::InvariantCulture)
  }
  $eth = ([double]$nativeAmt / 1e18).ToString("0.############", [CultureInfo]::InvariantCulture)
  return [ordered]@{
    ok = $true
    amountUsdc = $amountUsdc
    nativeFeeWei = [string]$nativeAmt
    nativeFeeEth = $eth
    totalUsdcWei = $totalUsdcWei
    totalUsdcHuman = $totalUsdcHuman
    recipient = $recipient
  }
}

function Invoke-HyperlaneIgpQuote($req, $res) {
  $amountUsdc = Get-QueryParam $req.Url "amountUsdc"
  if ([string]::IsNullOrWhiteSpace($amountUsdc)) { $amountUsdc = "100" }
  $recipient = Get-QueryParam $req.Url "recipient"
  if ([string]::IsNullOrWhiteSpace($recipient)) { $recipient = $script:HyperlaneFallbackRecipient }
  if ($recipient -notmatch '^0x[a-fA-F0-9]{40}$') {
    Write-JsonResponse $res 400 '{"ok":false,"error":"recipient 0x…40"}'
    return
  }
  $amountWei = ConvertTo-UsdcWei $amountUsdc
  if ($null -eq $amountWei -or $amountWei -le 0) {
    Write-JsonResponse $res 400 '{"ok":false,"error":"amount like 100 or 10.5"}'
    return
  }
  $data = New-HyperlaneQuoteCalldata $recipient $amountWei
  if (-not $data) {
    Write-JsonResponse $res 400 '{"ok":false,"error":"bad recipient"}'
    return
  }
  $rpcBody = "{`"jsonrpc`":`"2.0`",`"id`":1,`"method`":`"eth_call`",`"params`":[{`"to`":`"$($script:HyperlaneWarp)`",`"data`":`"$data`"},`"latest`"]}"
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["Content-Type"] = "application/json"
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $text = $wc.UploadString($script:EthPublicRpc, "POST", $rpcBody)
    $j = $text | ConvertFrom-Json
    if ($j.error -or -not $j.result) {
      $msg = if ($j.error.message) { [string]$j.error.message } else { "eth_call failed" }
      $esc = $msg -replace '"',''''
      Write-JsonResponse $res 502 ("{`"ok`":false,`"error`":`"$esc`"}")
      return
    }
    $decoded = ConvertFrom-HyperlaneQuoteResult ([string]$j.result) $amountUsdc $recipient
    if (-not $decoded) {
      Write-JsonResponse $res 502 '{"ok":false,"error":"no native IGP quote"}'
      return
    }
    Write-JsonResponse $res 200 ($decoded | ConvertTo-Json -Compress -Depth 4)
  } catch {
    Write-JsonResponse $res 502 ("{`"ok`":false,`"error`":`"" + ($_.Exception.Message -replace '"','''') + "`"}")
  }
}

function Invoke-DeskReach($req, $res) {
  $force = (Get-QueryParam $req.Url "force") -eq "1"
  $now = [datetime]::UtcNow
  if (
    -not $force -and
    $script:DeskReachCacheJson -and
    ($now - $script:DeskReachCacheAt).TotalSeconds -lt $script:ReachTtlSec
  ) {
    $cached = $script:DeskReachCacheJson | ConvertFrom-Json
    $cached.cached = $true
    Write-JsonResponse $res 200 ($cached | ConvertTo-Json -Compress -Depth 6)
    return
  }
  $targets = Get-DeskReachTargets
  if ($targets.Count -eq 0) {
    Write-JsonResponse $res 200 '{"when":"","rows":[],"cached":false,"error":"desk-reach-targets.json missing"}'
    return
  }
  $rows = New-Object System.Collections.Generic.List[object]
  foreach ($t in $targets) {
    $rows.Add((Invoke-DeskReachProbe $t))
  }
  $body = [ordered]@{
    when = (Get-Date).ToUniversalTime().ToString("o")
    rows = @($rows)
    cached = $false
  }
  $json = $body | ConvertTo-Json -Compress -Depth 6
  $script:DeskReachCacheJson = $json
  $script:DeskReachCacheAt = $now
  Write-JsonResponse $res 200 $json
}

function Invoke-TrezorSuite($res) {
  foreach ($u in @("http://127.0.0.1:21335/status", "http://127.0.0.1:21335/")) {
    try {
      $wc = New-Object Net.WebClient
      $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
      $text = $wc.DownloadString($u)
      $bytes = [Text.Encoding]::UTF8.GetBytes($text)
      $res.StatusCode = 200
      $res.ContentType = "application/json; charset=utf-8"
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      return
    } catch { }
  }
  Write-JsonResponse $res 502 '{"error":"Suite unreachable (:21335)"}'
}

function Invoke-TrezorBridge($res) {
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $text = $wc.DownloadString("http://127.0.0.1:21325/")
    $safe = ($text.Substring(0, [Math]::Min(200, $text.Length))) -replace '"', ''''
    Write-JsonResponse $res 200 ("{`"ok`":true,`"flavor`":`"classic`",`"port`":21325,`"body`":`"$safe`"}")
    return
  } catch { }
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $wc.Headers["Content-Type"] = "application/json"
    $body = '{"jsonrpc":"2.0","method":"getInfo","params":{},"id":1}'
    $text = $wc.UploadString("http://127.0.0.1:21328/", "POST", $body)
    Write-JsonResponse $res 200 ("{`"ok`":true,`"flavor`":`"node-bridge`",`"port`":21328,`"info`":$text}")
    return
  } catch { }
  Write-JsonResponse $res 502 '{"error":"unreachable","tried":[21325,21328]}'
}

function Invoke-TapeGet([string]$path, [string]$query, [string]$prefix, [string]$origin, $res) {
  $rest = $path.Substring($prefix.Length)
  if ($rest.Contains("..") -or $rest.Contains("\") -or $rest.Contains("//")) {
    Write-JsonResponse $res 400 '{"error":"bad tape path"}'
    return
  }
  if ([string]::IsNullOrWhiteSpace($rest)) { $rest = "/" }
  if ($null -eq $query) { $query = "" }
  Invoke-UpstreamGetPassthrough ($origin + $rest + $query) $res
}

function Invoke-UpstreamGetPassthrough([string]$target, $res) {
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $text = $wc.DownloadString($target)
    $bytes = [Text.Encoding]::UTF8.GetBytes($text)
    $res.StatusCode = 200
    $res.ContentType = "application/json; charset=utf-8"
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch {
    Write-JsonResponse $res 502 ("{`"error`":`"" + ($_.Exception.Message -replace '"','''') + "`"}")
  }
}

function Invoke-RpcProxy($req, $res) {
  $upstream = Get-QueryParam $req.Url "url"
  if ([string]::IsNullOrWhiteSpace($upstream)) {
    Write-JsonResponse $res 400 '{"error":"missing url"}'
    return
  }
  $deny = Get-RpcUrlDenyReason $upstream
  if ($null -ne $deny) {
    $esc = $deny -replace '"',''''
    Write-JsonResponse $res 403 ("{`"error`":`"$esc`"}")
    return
  }
  $reader = New-Object IO.StreamReader($req.InputStream, $req.ContentEncoding)
  try { $body = $reader.ReadToEnd() } finally { $reader.Close() }
  if ([string]::IsNullOrWhiteSpace($body)) {
    Write-JsonResponse $res 400 '{"error":"empty body"}'
    return
  }
  try {
    $wc = New-Object Net.WebClient
    $wc.Headers["Content-Type"] = "application/json"
    $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
    $text = $wc.UploadString($upstream, "POST", $body)
    $bytes = [Text.Encoding]::UTF8.GetBytes($text)
    $res.StatusCode = 200
    $res.ContentType = "application/json; charset=utf-8"
    $res.ContentLength64 = $bytes.Length
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
  } catch {
    Write-JsonResponse $res 502 ("{`"error`":`"" + ($_.Exception.Message -replace '"','''') + "`"}")
  }
}

# HttpListener is already in System on Windows PowerShell 5.1.

$listener = $null
$prefix = $null
foreach ($port in $preferredPorts) {
  $tryPrefix = "http://127.0.0.1:$port/"
  $try = [System.Net.HttpListener]::new()
  $try.Prefixes.Add($tryPrefix)
  try {
    $try.Start()
    $listener = $try
    $prefix = $tryPrefix
    break
  } catch {
    $try.Close()
  }
}

if (-not $listener) {
  $msg = "Pulse Sandbox could not start — ports 5179-5189 busy. Close other Sandbox copies and try again."
  try {
    Set-Content -LiteralPath (Join-Path $root "sandbox-serve-error.txt") -Value $msg
  } catch { }
  if ([Environment]::UserInteractive -and $Host.Name -eq "ConsoleHost") {
    Write-Host $msg
    pause
  }
  exit 1
}

try {
  Set-Content -LiteralPath (Join-Path $root "sandbox-serve-url.txt") -Value $prefix
} catch { }

$startUrl = if ($Tape) { $prefix + "tape.html" } else { $prefix }
if (-not $NoBrowser) { Start-Process $startUrl }

while ($listener.IsListening -and -not $script:ShouldStop) {
  $ar = $null
  try {
    $ar = $listener.BeginGetContext($null, $null)
  } catch {
    break
  }
  while (-not $ar.IsCompleted) {
    if (Test-ShouldIdleQuit) {
      $script:ShouldStop = $true
      try { $listener.Stop() } catch { }
      break
    }
    Start-Sleep -Milliseconds 200
  }
  if ($script:ShouldStop) { break }
  try {
    $ctx = $listener.EndGetContext($ar)
  } catch {
    break
  }
  $req = $ctx.Request
  $res = $ctx.Response
  try {
    $path = $req.Url.AbsolutePath.TrimEnd("/")
    if ([string]::IsNullOrWhiteSpace($path)) { $path = "/" }

    if ($path -eq "/__sandbox/local") {
      Touch-Beat
      Write-JsonResponse $res 200 '{"local":true,"product":"pulse-sandbox","autoStop":true}'
      continue
    }

    if ($path -eq "/__sandbox/ping" -and ($req.HttpMethod -eq "POST" -or $req.HttpMethod -eq "GET")) {
      Touch-Beat
      Write-JsonResponse $res 200 '{"ok":true}'
      continue
    }

    if ($path -eq "/__sandbox/bye" -and ($req.HttpMethod -eq "POST" -or $req.HttpMethod -eq "GET")) {
      $script:PendingBye = $true
      $script:ByeAt = [datetime]::UtcNow
      Write-JsonResponse $res 200 '{"ok":true,"bye":true}'
      continue
    }

    if ($path -eq "/__sandbox/quit" -and ($req.HttpMethod -eq "POST" -or $req.HttpMethod -eq "GET")) {
      Write-JsonResponse $res 200 '{"ok":true,"stopping":true}'
      $script:ShouldStop = $true
      try { $listener.Stop() } catch { }
      continue
    }

    if ($path -eq "/__sandbox/mcp-rpc") {
      $origin = $req.Headers["Origin"]
      if ($req.Headers["x-desk-selection"] -ne "1") {
        Write-JsonResponse $res 403 '{}'
      } elseif ($req.HttpMethod -eq "POST" -and $origin -eq $req.Url.GetLeftPart([UriPartial]::Authority)) {
        $reader = New-Object IO.StreamReader($req.InputStream)
        try { $selection = $reader.ReadToEnd() } finally { $reader.Dispose() }
        if (Test-RpcUrlAllowed $selection) {
          $script:selectedPulseRpc = $selection
          Write-JsonResponse $res 200 '{}'
        } else { Write-JsonResponse $res 400 '{}' }
      } elseif ($req.HttpMethod -eq "GET" -and -not $origin -and -not $req.Headers["Sec-Fetch-Site"]) {
        Write-JsonResponse $res 200 (ConvertTo-Json -Compress @{url=$script:selectedPulseRpc})
      } else { Write-JsonResponse $res 403 '{}' }
      continue
    }

    if ($path -eq "/rpc-proxy" -and $req.HttpMethod -eq "POST") {
      Touch-Beat
      Invoke-RpcProxy $req $res
      continue
    }

    if ($path -eq "/portfolio-probe" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      $venue = Get-QueryParam $req.Url "venue"
      if ([string]::IsNullOrWhiteSpace($venue)) { $venue = "ours" }
      Invoke-LocalGet (Get-PortfolioProbeOrigin $venue) $res
      continue
    }

    if ($path -eq "/bridge-probe" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      $venue = Get-QueryParam $req.Url "venue"
      if ([string]::IsNullOrWhiteSpace($venue)) { $venue = "official" }
      Invoke-LocalGet (Get-BridgeProbeOrigin $venue) $res
      continue
    }

    if ($path -eq "/portfolio-bag" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      Invoke-PortfolioBag $req $res
      continue
    }

    if ($path -eq "/defillama-pulse-tvl" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      Invoke-DefillamaPulseTvl $res
      continue
    }

    if ($path -eq "/trezor-suite" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      Invoke-TrezorSuite $res
      continue
    }

    if ($path -eq "/trezor-bridge" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      Invoke-TrezorBridge $res
      continue
    }

    if ($path -eq "/kraken-ticker" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      $pair = Get-QueryParam $req.Url "pair"
      if ([string]::IsNullOrWhiteSpace($pair)) { $pair = "XETHZUSD" }
      Invoke-UpstreamGetPassthrough ("https://api.kraken.com/0/public/Ticker?pair=$([Uri]::EscapeDataString($pair))") $res
      continue
    }

    if ($path -eq "/liberty-quote" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      $q = $req.Url.Query
      if ([string]::IsNullOrWhiteSpace($q)) { $q = "" }
      Invoke-UpstreamGetPassthrough ("https://apis.libertyswap.finance/v3/swap/quote$q") $res
      continue
    }

    if ($path -eq "/changenow-quote" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      $q = $req.Url.Query
      if ([string]::IsNullOrWhiteSpace($q)) { $q = "" }
      Invoke-UpstreamGetPassthrough ("https://vip-api.changenow.io/v3/exchange/estimate$q") $res
      continue
    }

    if ($path -eq "/perch-probe" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      Invoke-LocalGet "http://127.0.0.1:5174/" $res
      continue
    }

    if ($path -eq "/desk-reach" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      Invoke-DeskReach $req $res
      continue
    }

    if ($path -eq "/hyperlane-igp-quote" -and $req.HttpMethod -eq "GET") {
      Touch-Beat
      Invoke-HyperlaneIgpQuote $req $res
      continue
    }

    if ($req.HttpMethod -eq "GET" -and ($path -eq "/tape-dex" -or $path.StartsWith("/tape-dex/"))) {
      Touch-Beat
      Invoke-TapeGet $path $req.Url.Query "/tape-dex" "https://api.dexscreener.com" $res
      continue
    }

    if ($req.HttpMethod -eq "GET" -and ($path -eq "/tape-gecko" -or $path.StartsWith("/tape-gecko/"))) {
      Touch-Beat
      Invoke-TapeGet $path $req.Url.Query "/tape-gecko" "https://api.geckoterminal.com" $res
      continue
    }

    if ($req.HttpMethod -eq "GET" -and ($path -eq "/hexchart-api" -or $path.StartsWith("/hexchart-api/"))) {
      Touch-Beat
      Invoke-TapeGet $path $req.Url.Query "/hexchart-api" "https://charts.cointrader.pro" $res
      continue
    }

    if ($path -eq "/rubic-quote" -and $req.HttpMethod -eq "POST") {
      Touch-Beat
      try {
        $reader = New-Object IO.StreamReader($req.InputStream, $req.ContentEncoding)
        try { $body = $reader.ReadToEnd() } finally { $reader.Close() }
        if ([string]::IsNullOrWhiteSpace($body)) {
          Write-JsonResponse $res 400 '{"error":"empty body"}'
          continue
        }
        $wc = New-Object Net.WebClient
        $wc.Headers["Content-Type"] = "application/json"
        $wc.Headers["User-Agent"] = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
        $text = $wc.UploadString("https://api-v2.rubic.exchange/api/routes/quoteBest", "POST", $body)
        $bytes = [Text.Encoding]::UTF8.GetBytes($text)
        $res.StatusCode = 200
        $res.ContentType = "application/json; charset=utf-8"
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } catch {
        Write-JsonResponse $res 502 ("{`"error`":`"" + ($_.Exception.Message -replace '"','''') + "`"}")
      }
      continue
    }

    if ($path -eq "/" -or $path -eq "/index.html") {
      Touch-Beat
    }

    $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart("/"))
    if ([string]::IsNullOrWhiteSpace($rel)) { $rel = "index.html" }
    $rootFull = [IO.Path]::GetFullPath($root)
    if (-not $rootFull.EndsWith("\")) { $rootFull = $rootFull + "\" }
    $candidate = Join-Path $root ($rel -replace "/", [IO.Path]::DirectorySeparatorChar)
    $fullCandidate = [IO.Path]::GetFullPath($candidate)
    if (-not $fullCandidate.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase)) {
      $res.StatusCode = 403
      $bytes = [Text.Encoding]::UTF8.GetBytes("Forbidden")
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      continue
    }
    if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
      $candidate = Join-Path $root "index.html"
    }
    if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
      $res.StatusCode = 404
      $bytes = [Text.Encoding]::UTF8.GetBytes("Not found")
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $bytes = [IO.File]::ReadAllBytes($candidate)
      $res.StatusCode = 200
      $res.ContentType = Get-ContentType $candidate
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    }
  } catch {
    try { $res.StatusCode = 500 } catch { }
  } finally {
    try { $res.OutputStream.Close() } catch { }
  }
}

try { $listener.Close() } catch { }
try {
  Remove-Item -LiteralPath (Join-Path $root "sandbox-serve-url.txt") -Force -ErrorAction SilentlyContinue
} catch { }
try { Set-Location -LiteralPath $env:TEMP } catch { }
