# Pulse Sandbox — local static server for the portable web pack (portable zip).
# Serves this folder on localhost and opens the browser. No Node.
# Also forwards allowlisted POST /rpc-proxy (parity with vite-rpc-proxy.ts)
# and GET probes (/bridge-probe official·liberty·provex·coast·kraken, …)
# plus /tape-dex + /tape-gecko + /hexchart-api (same idea as the Vite dev proxy).
# Hidden via Open-Pulse-Sandbox.vbs. Stops on Quit, tab close (bye+grace), or idle.
#
# Test-RpcUrlAllowed parity with src/lib/rpcUrlPolicy.ts:
#   block metadata/unspecified (0.0.0.0, 169.254.*, ::, fe80::, fd00:ec2::254, metadata.google.internal, metadata.goog)
#   no userinfo · https for public · http only LAN/local · loopback HTTP restricted to mini-RPC ports

param([switch]$Tape, [switch]$NoBrowser)
$ErrorActionPreference = "Stop"
try {
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
} catch { }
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

$script:DeskProxyUserAgent = "PulseSandbox/0.1 (portable-desk; polite-rpc)"
$script:MaxRpcBodyBytes = 1048576
$script:MaxMcpRpcBodyBytes = 4096
$script:MaxUpstreamResponseBytes = 4194304
$script:RpcUpstreamTimeoutMs = 20000
$script:ReachProbeTimeoutMs = 8000
$script:LocalProbeTimeoutMs = 1500
$script:QuoteTimeoutMs = 12000
$script:BagTimeoutMs = 60000
$script:RpcHostWindowSec = 60
$script:RpcHostMaxPerWindow = 10
$script:PublicRpcBudgetByHost = @{}
$script:PulseBlockscoutApiHost = "api.scan.pulsechain.com"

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
  $res.Headers.Set("Cache-Control", "no-store")
  $res.Headers.Set("X-Content-Type-Options", "nosniff")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Write-JsonError($res, [int]$code, [string]$message) {
  $json = ([ordered]@{ error = $message } | ConvertTo-Json -Compress)
  Write-JsonResponse $res $code $json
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
$script:MetadataHosts = New-Object 'System.Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
foreach ($mh in @("0.0.0.0", "169.254.169.254", "metadata.google.internal", "metadata.goog")) {
  [void]$script:MetadataHosts.Add($mh)
}

function Strip-HostBrackets([string]$hostName) {
  $h = $hostName.ToLowerInvariant().TrimEnd(".")
  if ($h.StartsWith("[") -and $h.EndsWith("]")) {
    return $h.Substring(1, $h.Length - 2)
  }
  return $h
}

function ConvertTo-Ipv4Octets([string]$hostName) {
  if ($hostName -notmatch '^(\d+)\.(\d+)\.(\d+)\.(\d+)$') { return $null }
  $o0 = 0; $o1 = 0; $o2 = 0; $o3 = 0
  if (-not [int]::TryParse($Matches[1], [ref]$o0)) { return $null }
  if (-not [int]::TryParse($Matches[2], [ref]$o1)) { return $null }
  if (-not [int]::TryParse($Matches[3], [ref]$o2)) { return $null }
  if (-not [int]::TryParse($Matches[4], [ref]$o3)) { return $null }
  if ($o0 -gt 255 -or $o1 -gt 255 -or $o2 -gt 255 -or $o3 -gt 255) { return $null }
  return @($o0, $o1, $o2, $o3)
}

function Test-Ipv4MappedLoopback([string]$bare) {
  if ($bare -match '^::ffff:127\.\d+\.\d+\.\d+$') {
    return ($null -ne (ConvertTo-Ipv4Octets $bare.Substring(7)))
  }
  if ($bare -match '^::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}$') {
    return $true
  }
  return $false
}

function Test-Ipv4MappedMetadataOrUnspecified([string]$bare) {
  if ($bare -eq "::" -or $bare -eq "0:0:0:0:0:0:0:0") { return $true }
  if ($bare -eq "::ffff:0:0" -or $bare -eq "::ffff:0.0.0.0") { return $true }
  if ($bare -match '^::ffff:a9fe:[0-9a-f]{1,4}$') { return $true }
  if ($bare -match '^::ffff:169\.254\.\d+\.\d+$') { return $true }
  if ($bare -eq "fd00:ec2::254") { return $true }
  if ($bare -match '^fe[89ab][0-9a-f]:') { return $true }
  return $false
}

function Test-LoopbackHost([string]$hostName) {
  $bare = Strip-HostBrackets $hostName
  if (
    $bare -eq "localhost" -or
    $bare.EndsWith(".localhost") -or
    $bare -eq "::1" -or
    (Test-Ipv4MappedLoopback $bare)
  ) {
    return $true
  }
  $octets = ConvertTo-Ipv4Octets $bare
  if ($null -ne $octets -and $octets[0] -eq 127) { return $true }
  $ipObj = $null
  if ([Net.IPAddress]::TryParse($bare, [ref]$ipObj)) {
    if ([Net.IPAddress]::IsLoopback($ipObj)) { return $true }
    if ($ipObj.AddressFamily -eq [Net.Sockets.AddressFamily]::InterNetworkV6 -and $ipObj.IsIPv4MappedToIPv6) {
      $v4 = $ipObj.MapToIPv4().GetAddressBytes()
      if ($v4.Length -eq 4 -and $v4[0] -eq 127) { return $true }
    }
  }
  return $false
}

function Test-BlockedHost([string]$hostName) {
  $bare = Strip-HostBrackets $hostName
  if ($script:MetadataHosts.Contains($bare) -or $bare.StartsWith("169.254.")) { return $true }
  if (Test-Ipv4MappedMetadataOrUnspecified $bare) { return $true }
  $ipObj = $null
  if ([Net.IPAddress]::TryParse($bare, [ref]$ipObj)) {
    if ($ipObj.AddressFamily -eq [Net.Sockets.AddressFamily]::InterNetwork) {
      $b = $ipObj.GetAddressBytes()
      if ($b.Length -eq 4) {
        if ($b[0] -eq 0 -and $b[1] -eq 0 -and $b[2] -eq 0 -and $b[3] -eq 0) { return $true }
        if ($b[0] -eq 169 -and $b[1] -eq 254) { return $true }
      }
    } elseif ($ipObj.AddressFamily -eq [Net.Sockets.AddressFamily]::InterNetworkV6) {
      if ($ipObj.Equals([Net.IPAddress]::IPv6Any)) { return $true }
      if ($ipObj.IsIPv6LinkLocal) { return $true }
      if ($ipObj.IsIPv4MappedToIPv6) {
        $v4 = $ipObj.MapToIPv4().GetAddressBytes()
        if ($v4.Length -eq 4) {
          if ($v4[0] -eq 0 -and $v4[1] -eq 0 -and $v4[2] -eq 0 -and $v4[3] -eq 0) { return $true }
          if ($v4[0] -eq 169 -and $v4[1] -eq 254) { return $true }
        }
      }
    }
  }
  return $false
}

function Test-MiniRpcLoopbackPort([string]$hostName, [int]$port) {
  if (-not (Test-LoopbackHost $hostName)) { return $true }
  return ($port -gt 0 -and $port -le 65535 -and ($script:MiniRpcLoopbackPorts -contains $port))
}

function Test-LanOrLocal([string]$hostName) {
  $bare = Strip-HostBrackets $hostName
  if (Test-LoopbackHost $bare) { return $true }
  $octets = ConvertTo-Ipv4Octets $bare
  if ($null -eq $octets) { return $false }
  $a = $octets[0]
  $b = $octets[1]
  if ($a -eq 10 -or $a -eq 127) { return $true }
  if ($a -eq 192 -and $b -eq 168) { return $true }
  if ($a -eq 172 -and $b -ge 16 -and $b -le 31) { return $true }
  return $false
}

# Returns $null when allowed; otherwise same reason strings as src/lib/rpcUrlPolicy.ts
function Get-RpcUrlDenyReason([string]$url) {
  if ([string]::IsNullOrWhiteSpace($url)) { return "bad url" }
  $u = $null
  if (-not [Uri]::TryCreate($url, [UriKind]::Absolute, [ref]$u)) { return "bad url" }
  if ($u.UserInfo) { return "no user or password in the url" }
  if ($u.Scheme -ne "http" -and $u.Scheme -ne "https") { return "http or https only" }
  $hostName = if ([string]::IsNullOrWhiteSpace($u.DnsSafeHost)) { $u.Host } else { $u.DnsSafeHost }
  $hostName = $hostName.ToLowerInvariant().TrimEnd(".")
  if ([string]::IsNullOrWhiteSpace($hostName)) { return "bad url" }
  if (Test-BlockedHost $hostName) { return "blocked host" }
  if ($u.Scheme -eq "http" -and -not (Test-LanOrLocal $hostName)) {
    return "custom public RPC must be https"
  }
  if ($u.Scheme -eq "http" -and (Test-LoopbackHost $hostName) -and
      -not (Test-MiniRpcLoopbackPort $hostName $u.Port)) {
    return "loopback mini RPC must use port $($script:MiniRpcLoopbackPorts -join ', ')"
  }
  return $null
}

function Test-RpcUrlAllowed([string]$url) {
  return $null -eq (Get-RpcUrlDenyReason $url)
}

function Read-RequestBodyLimited($req, [int]$maxBytes) {
  if ($req.ContentLength64 -gt $maxBytes) {
    return @{ ok = $false; status = 413; error = "Request body exceeds $maxBytes bytes" }
  }
  $ms = New-Object IO.MemoryStream
  try {
    $buf = New-Object byte[] 8192
    $total = 0
    while ($true) {
      $read = $req.InputStream.Read($buf, 0, $buf.Length)
      if ($read -le 0) { break }
      $total += $read
      if ($total -gt $maxBytes) {
        return @{ ok = $false; status = 413; error = "Request body exceeds $maxBytes bytes" }
      }
      $ms.Write($buf, 0, $read)
    }
    $text = [Text.Encoding]::UTF8.GetString($ms.ToArray())
    return @{ ok = $true; text = $text }
  } finally {
    $ms.Dispose()
  }
}

function Read-StreamTextLimited([IO.Stream]$stream, [int]$maxBytes) {
  if ($null -eq $stream) { return "" }
  $ms = New-Object IO.MemoryStream
  try {
    $buf = New-Object byte[] 8192
    $total = 0
    while ($true) {
      $read = $stream.Read($buf, 0, $buf.Length)
      if ($read -le 0) { break }
      $take = [Math]::Min($read, $maxBytes - $total)
      if ($take -gt 0) {
        $ms.Write($buf, 0, $take)
        $total += $take
      }
      if ($total -ge $maxBytes) { break }
    }
    return [Text.Encoding]::UTF8.GetString($ms.ToArray())
  } finally {
    $ms.Dispose()
  }
}

function Invoke-UpstreamHttp {
  param(
    [Parameter(Mandatory = $true)][string]$Url,
    [string]$Method = "GET",
    [string]$Body = $null,
    [string]$ContentType = $null,
    [string]$Accept = $null,
    [int]$TimeoutMs = 20000,
    [bool]$AllowRedirect = $true
  )
  try {
    $httpReq = [System.Net.HttpWebRequest]::Create($Url)
    $httpReq.Method = $Method
    $httpReq.UserAgent = $script:DeskProxyUserAgent
    $httpReq.Timeout = $TimeoutMs
    $httpReq.ReadWriteTimeout = $TimeoutMs
    $httpReq.AllowAutoRedirect = $AllowRedirect
    if ($Accept) { $httpReq.Accept = $Accept }
    if ($ContentType) { $httpReq.ContentType = $ContentType }
    if ($null -ne $Body -and $Method -ne "GET" -and $Method -ne "HEAD") {
      $bodyBytes = [Text.Encoding]::UTF8.GetBytes($Body)
      $httpReq.ContentLength = $bodyBytes.Length
      $reqStream = $httpReq.GetRequestStream()
      try {
        $reqStream.Write($bodyBytes, 0, $bodyBytes.Length)
      } finally {
        $reqStream.Close()
      }
    }
    $httpResp = $httpReq.GetResponse()
    try {
      $code = [int]$httpResp.StatusCode
      $ct = [string]$httpResp.ContentType
      $respStream = $httpResp.GetResponseStream()
      try {
        $text = Read-StreamTextLimited $respStream $script:MaxUpstreamResponseBytes
      } finally {
        if ($respStream) { $respStream.Close() }
      }
      return @{
        ok = ($code -ge 200 -and $code -lt 300)
        status = $code
        contentType = $ct
        body = $text
        error = $null
      }
    } finally {
      $httpResp.Close()
    }
  } catch [System.Net.WebException] {
    $webEx = $_.Exception
    if ($webEx.Response -is [System.Net.HttpWebResponse]) {
      $errResp = [System.Net.HttpWebResponse]$webEx.Response
      try {
        $code = [int]$errResp.StatusCode
        $ct = [string]$errResp.ContentType
        $errText = ""
        try {
          $errStream = $errResp.GetResponseStream()
          try {
            $errText = Read-StreamTextLimited $errStream $script:MaxUpstreamResponseBytes
          } finally {
            if ($errStream) { $errStream.Close() }
          }
        } catch { }
        return @{
          ok = $false
          status = $code
          contentType = $ct
          body = $errText
          error = $webEx.Message
        }
      } finally {
        $errResp.Close()
      }
    }
    return @{
      ok = $false
      status = $null
      contentType = ""
      body = ""
      error = $webEx.Message
    }
  } catch {
    return @{
      ok = $false
      status = $null
      contentType = ""
      body = ""
      error = $_.Exception.Message
    }
  }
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
  $r = Invoke-UpstreamHttp -Url $target -Method "GET" -TimeoutMs $script:LocalProbeTimeoutMs -AllowRedirect $true
  if ($null -eq $r.status) {
    Write-JsonError $res 502 ($r.error)
    return
  }
  $bytes = [Text.Encoding]::UTF8.GetBytes($r.body)
  $res.StatusCode = $r.status
  $res.ContentType = if ([string]::IsNullOrWhiteSpace($r.contentType)) { "text/plain; charset=utf-8" } else { $r.contentType }
  $res.Headers.Set("X-Content-Type-Options", "nosniff")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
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
    Write-JsonError $res 400 "need 0x address"
    return
  }
  $url = "http://127.0.0.1:3131/api/agent/bag?address=$([Uri]::EscapeDataString($address))"
  $r = Invoke-UpstreamHttp -Url $url -Method "GET" -TimeoutMs $script:BagTimeoutMs -AllowRedirect $true
  if ($null -eq $r.status) {
    Write-JsonError $res 502 "Ours bag unreachable (:3131)"
    return
  }
  $bytes = [Text.Encoding]::UTF8.GetBytes($r.body)
  $res.StatusCode = $r.status
  $res.ContentType = if ([string]::IsNullOrWhiteSpace($r.contentType)) { "application/json; charset=utf-8" } else { $r.contentType }
  $res.Headers.Set("X-Content-Type-Options", "nosniff")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Invoke-DefillamaPulseTvl($res) {
  $r = Invoke-UpstreamHttp -Url "https://api.llama.fi/v2/chains" -Method "GET" -TimeoutMs $script:QuoteTimeoutMs -AllowRedirect $true
  if ($null -eq $r.status) {
    Write-JsonError $res 502 ($r.error)
    return
  }
  if (-not $r.ok) {
    Write-JsonError $res $r.status ("llama $($r.status)")
    return
  }
  try {
    $chains = $r.body | ConvertFrom-Json
    $pulse = $null
    foreach ($c in $chains) {
      $n = ([string]$c.name).ToLowerInvariant()
      if ($n -eq "pulse" -or $n -eq "pulsechain") { $pulse = $c; break }
    }
    if (-not $pulse) {
      Write-JsonResponse $res 200 '{"error":"Pulse chain not in llama v2/chains"}'
      return
    }
    $payload = ([ordered]@{
        tvl = $pulse.tvl
        tokenSymbol = if ($pulse.tokenSymbol) { [string]$pulse.tokenSymbol } else { "PLS" }
        name = [string]$pulse.name
        source = "defillama"
      } | ConvertTo-Json -Compress)
    Write-JsonResponse $res 200 $payload
  } catch {
    Write-JsonError $res 502 ($_.Exception.Message)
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
    if ($kind -eq "rpc") {
      $body = '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'
      $r = Invoke-UpstreamHttp -Url $url -Method "POST" -Body $body -ContentType "application/json" -TimeoutMs $script:ReachProbeTimeoutMs -AllowRedirect $false
      $status = $r.status
      $text = $r.body
      $ok = ($r.ok -and ($text -match '"result"' -or $text -match '"jsonrpc"'))
      $note = if ($text.Length -gt 120) { $text.Substring(0, 120) } elseif ($text.Length -gt 0) { $text } else { $r.error }
      if ($ok -and $null -ne $target.expectChainId) {
        try {
          $chainBody = '{"jsonrpc":"2.0","id":2,"method":"eth_chainId","params":[]}'
          $chainRes = Invoke-UpstreamHttp -Url $url -Method "POST" -Body $chainBody -ContentType "application/json" -TimeoutMs $script:ReachProbeTimeoutMs -AllowRedirect $false
          if (-not $chainRes.ok) {
            $ok = $false
            $note = if ($chainRes.error) { $chainRes.error } else { "chainId HTTP $($chainRes.status)" }
          } else {
            $chainObj = $chainRes.body | ConvertFrom-Json
            $parsed = [Convert]::ToInt32([string]$chainObj.result, 16)
            if ($parsed -ne [int]$target.expectChainId) {
              $ok = $false
              $note = "chainId $parsed ≠ $($target.expectChainId)"
            }
          }
        } catch {
          $ok = $false
          $note = $_.Exception.Message
        }
      }
      $sw.Stop()
      return [ordered]@{
        id = $id; label = $label; claim = $claim; ok = [bool]$ok
        status = $status; ms = [int]$sw.ElapsedMilliseconds; note = $note
      }
    }

    $r = Invoke-UpstreamHttp -Url $url -Method "GET" -TimeoutMs $script:ReachProbeTimeoutMs -AllowRedirect $true
    $status = $r.status
    $ok = [bool]$r.ok
    $note = if ($ok) { $null } else { $r.error }

    if ($id -eq "tokensex") {
      $ok = ($status -eq 200)
      if ($status -eq 403) { $note = "403 blocked from desk" }
    }
    if ($id -eq "suite") {
      $ok = ($status -eq 200)
      if (-not $ok -and $status -eq 404) {
        $note = "Suite Desktop missing — /status not up"
      } elseif ($ok) {
        $note = "Suite /status"
      }
    }
    if ($id -eq "simpleswap-api") {
      $ok = $false
      if ($status -eq 401) { $note = "x-api-key required" }
    }
    if (($id -eq "api-scan" -or $id -eq "api-scan-getabi") -and $ok) {
      try {
        $j = $r.body | ConvertFrom-Json
        if ([string]$j.status -ne "1") {
          $ok = $false
          $m = if ($j.message) { [string]$j.message } else { "status≠1" }
          $note = if ($m.Length -gt 80) { $m.Substring(0, 80) } else { $m }
        } elseif ($id -eq "api-scan-getabi") {
          $abi = if ($j.result -is [string]) { $j.result.Trim() } else { "" }
          if ([string]::IsNullOrWhiteSpace($abi) -or $abi -eq "Contract source code not verified" -or -not $abi.StartsWith("[")) {
            $ok = $false
            $note = "no verified ABI envelope"
          }
        }
      } catch {
        $ok = $false
        $note = "bad Blockscout JSON"
      }
    }
    $sw.Stop()
    return [ordered]@{
      id = $id; label = $label; claim = $claim; ok = [bool]$ok
      status = $status; ms = [int]$sw.ElapsedMilliseconds; note = $note
    }
  } catch {
    $sw.Stop()
    return [ordered]@{
      id = $id; label = $label; claim = $claim; ok = $false
      status = $null; ms = [int]$sw.ElapsedMilliseconds; note = $_.Exception.Message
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
  if ($h.Length -lt 256) { return $null }
  # dynamic array: offset · length · (addr,amount) × N
  $len = [int](ConvertFrom-HexUInt $h.Substring(64, 64))
  if ($len -lt 1) { return $null }
  $base = 128
  $nativeAmt = ConvertFrom-HexUInt $h.Substring($base + 64, 64)
  $totalUsdcWei = ""
  $totalUsdcHuman = $amountUsdc
  if ($len -ge 2 -and $h.Length -ge 384) {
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
  $r = Invoke-UpstreamHttp -Url $script:EthPublicRpc -Method "POST" -Body $rpcBody -ContentType "application/json" -TimeoutMs $script:QuoteTimeoutMs -AllowRedirect $false
  if (-not $r.ok) {
    $msg = if ($r.error) { $r.error } else { "eth_call failed" }
    Write-JsonResponse $res 502 ([ordered]@{ ok = $false; error = $msg } | ConvertTo-Json -Compress)
    return
  }
  try {
    $j = $r.body | ConvertFrom-Json
    if ($j.error -or -not $j.result) {
      $msg = if ($j.error.message) { [string]$j.error.message } else { "eth_call failed" }
      Write-JsonResponse $res 502 ([ordered]@{ ok = $false; error = $msg } | ConvertTo-Json -Compress)
      return
    }
    $decoded = ConvertFrom-HyperlaneQuoteResult ([string]$j.result) $amountUsdc $recipient
    if (-not $decoded) {
      Write-JsonResponse $res 502 '{"ok":false,"error":"no native IGP quote"}'
      return
    }
    Write-JsonResponse $res 200 ($decoded | ConvertTo-Json -Compress -Depth 4)
  } catch {
    Write-JsonResponse $res 502 ([ordered]@{ ok = $false; error = $_.Exception.Message } | ConvertTo-Json -Compress)
  }
}

function Invoke-DeskReach($req, $res) {
  $force = (Get-QueryParam $req.Url "force") -eq "1"
  $now = [datetime]::UtcNow
  $elapsed = ($now - $script:DeskReachCacheAt).TotalSeconds
  if (
    -not $force -and
    $script:DeskReachCacheJson -and
    $elapsed -ge 0 -and
    $elapsed -lt $script:ReachTtlSec
  ) {
    $cached = $script:DeskReachCacheJson | ConvertFrom-Json
    $cached.cached = $true
    $res.Headers.Set("X-Desk-Reach-Cache", "hit")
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
  $script:DeskReachCacheAt = [datetime]::UtcNow
  $res.Headers.Set("X-Desk-Reach-Cache", $(if ($force) { "force" } else { "miss" }))
  Write-JsonResponse $res 200 $json
}

function Invoke-TrezorSuite($res) {
  foreach ($u in @("http://127.0.0.1:21335/status", "http://127.0.0.1:21335/")) {
    $r = Invoke-UpstreamHttp -Url $u -Method "GET" -TimeoutMs $script:LocalProbeTimeoutMs -AllowRedirect $true
    if ($r.ok -or ($r.status -eq 404)) {
      if ($r.ok) {
        $bytes = [Text.Encoding]::UTF8.GetBytes($r.body)
        $res.StatusCode = $r.status
        $res.ContentType = if ([string]::IsNullOrWhiteSpace($r.contentType)) { "application/json; charset=utf-8" } else { $r.contentType }
        $res.Headers.Set("X-Content-Type-Options", "nosniff")
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        Write-JsonResponse $res 200 ([ordered]@{ ok = $true; status = $r.status; path = $u } | ConvertTo-Json -Compress)
      }
      return
    }
  }
  Write-JsonError $res 502 "Suite unreachable (:21335)"
}

function Invoke-TrezorBridge($res) {
  $classic = Invoke-UpstreamHttp -Url "http://127.0.0.1:21325/" -Method "GET" -TimeoutMs $script:LocalProbeTimeoutMs -AllowRedirect $true
  if ($classic.ok) {
    $text = $classic.body
    $snippet = $text.Substring(0, [Math]::Min(200, $text.Length))
    Write-JsonResponse $res 200 ([ordered]@{ ok = $true; flavor = "classic"; port = 21325; body = $snippet } | ConvertTo-Json -Compress)
    return
  }
  $body = '{"jsonrpc":"2.0","method":"getInfo","params":{},"id":1}'
  $node = Invoke-UpstreamHttp -Url "http://127.0.0.1:21328/" -Method "POST" -Body $body -ContentType "application/json" -TimeoutMs $script:LocalProbeTimeoutMs -AllowRedirect $false
  if ($node.ok) {
    $info = $null
    try { $info = $node.body | ConvertFrom-Json } catch { $info = $null }
    Write-JsonResponse $res 200 ([ordered]@{ ok = $true; flavor = "node-bridge"; port = 21328; info = $info } | ConvertTo-Json -Compress -Depth 6)
    return
  }
  Write-JsonResponse $res 502 '{"error":"unreachable","tried":[21325,21328]}'
}

function Invoke-TapeGet([string]$path, [string]$query, [string]$prefix, [string]$origin, $res) {
  $rest = $path.Substring($prefix.Length)
  if ($rest.Contains("..") -or $rest.Contains("\") -or $rest.Contains("//")) {
    Write-JsonError $res 400 "bad tape path"
    return
  }
  if ([string]::IsNullOrWhiteSpace($rest)) { $rest = "/" }
  if ($null -eq $query) { $query = "" }
  Invoke-UpstreamGetPassthrough ($origin + $rest + $query) $res
}

function Invoke-UpstreamGetPassthrough([string]$target, $res) {
  $r = Invoke-UpstreamHttp -Url $target -Method "GET" -TimeoutMs $script:RpcUpstreamTimeoutMs -AllowRedirect $true
  if ($null -eq $r.status) {
    Write-JsonError $res 502 ($r.error)
    return
  }
  $bytes = [Text.Encoding]::UTF8.GetBytes($r.body)
  $res.StatusCode = $r.status
  $res.ContentType = if ([string]::IsNullOrWhiteSpace($r.contentType)) { "application/json; charset=utf-8" } else { $r.contentType }
  $res.Headers.Set("X-Content-Type-Options", "nosniff")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Test-PublicRpcHostBudget([string]$budgetHost, [int]$cost, $res) {
  if ($cost -gt $script:RpcHostMaxPerWindow) {
    Write-JsonError $res 413 "RPC batch exceeds $($script:RpcHostMaxPerWindow) calls"
    return $false
  }
  $now = [datetime]::UtcNow
  $existing = $script:PublicRpcBudgetByHost[$budgetHost]
  $live = New-Object 'System.Collections.Generic.List[datetime]'
  if ($null -ne $existing) {
    foreach ($t in $existing) {
      $age = ($now - $t).TotalSeconds
      if ($age -ge 0 -and $age -lt $script:RpcHostWindowSec) {
        $live.Add($t)
      }
    }
  }
  $excess = $live.Count + $cost - $script:RpcHostMaxPerWindow
  if ($excess -gt 0) {
    if ($live.Count -eq 0) {
      $script:PublicRpcBudgetByHost.Remove($budgetHost)
    } else {
      $script:PublicRpcBudgetByHost[$budgetHost] = $live
    }
    $refIdx = [Math]::Min($excess - 1, [Math]::Max(0, $live.Count - 1))
    $waitSec = if ($live.Count -gt 0) {
      [int][Math]::Ceiling($script:RpcHostWindowSec - ($now - $live[$refIdx]).TotalSeconds)
    } else { 1 }
    if ($waitSec -lt 1) { $waitSec = 1 }
    $res.Headers.Set("Retry-After", [string]$waitSec)
    Write-JsonError $res 429 "Desk public RPC budget exhausted"
    return $false
  }
  for ($i = 0; $i -lt $cost; $i++) { $live.Add($now) }
  $script:PublicRpcBudgetByHost[$budgetHost] = $live
  if ($script:PublicRpcBudgetByHost.Count -gt 200) {
    foreach ($k in @($script:PublicRpcBudgetByHost.Keys)) {
      $kept = New-Object 'System.Collections.Generic.List[datetime]'
      foreach ($t in $script:PublicRpcBudgetByHost[$k]) {
        $age = ($now - $t).TotalSeconds
        if ($age -ge 0 -and $age -lt $script:RpcHostWindowSec) { $kept.Add($t) }
      }
      if ($kept.Count -eq 0) { $script:PublicRpcBudgetByHost.Remove($k) }
      else { $script:PublicRpcBudgetByHost[$k] = $kept }
    }
  }
  return $true
}

function Invoke-RpcProxy($req, $res) {
  $upstream = Get-QueryParam $req.Url "url"
  if ([string]::IsNullOrWhiteSpace($upstream)) {
    Write-JsonError $res 400 "missing url"
    return
  }
  $deny = Get-RpcUrlDenyReason $upstream
  if ($null -ne $deny) {
    Write-JsonError $res 403 $deny
    return
  }
  $u = [Uri]$upstream
  $hostName = (if ([string]::IsNullOrWhiteSpace($u.DnsSafeHost)) { $u.Host } else { $u.DnsSafeHost }).ToLowerInvariant().TrimEnd(".")
  if ($hostName -eq $script:PulseBlockscoutApiHost) {
    Write-JsonError $res 403 "Blockscout scan API is not JSON-RPC — use desk Blockscout fetch, not /rpc-proxy"
    return
  }
  $read = Read-RequestBodyLimited $req $script:MaxRpcBodyBytes
  if (-not $read.ok) {
    Write-JsonError $res $read.status $read.error
    return
  }
  $body = $read.text
  if ([string]::IsNullOrWhiteSpace($body)) {
    Write-JsonError $res 400 "empty body"
    return
  }
  if (-not (Test-LanOrLocal $hostName)) {
    $trimmed = $body.TrimStart()
    if (-not ($trimmed.StartsWith("{") -or $trimmed.StartsWith("["))) {
      Write-JsonError $res 400 "invalid RPC JSON"
      return
    }
    $cost = 1
    try {
      $parsed = $body | ConvertFrom-Json
      if ($null -eq $parsed) {
        Write-JsonError $res 400 "invalid RPC JSON"
        return
      }
      if ($trimmed.StartsWith("[")) {
        $items = @($parsed)
        $cost = [Math]::Max(1, $items.Count)
      }
    } catch {
      Write-JsonError $res 400 "invalid RPC JSON"
      return
    }
    if (-not (Test-PublicRpcHostBudget $u.Authority $cost $res)) {
      return
    }
  }
  $r = Invoke-UpstreamHttp -Url $upstream -Method "POST" -Body $body -ContentType "application/json" -TimeoutMs $script:RpcUpstreamTimeoutMs -AllowRedirect $false
  if ($null -eq $r.status) {
    Write-JsonError $res 502 ($r.error)
    return
  }
  if ($r.status -ge 300 -and $r.status -lt 400) {
    Write-JsonError $res 502 "upstream redirect blocked"
    return
  }
  $bytes = [Text.Encoding]::UTF8.GetBytes($r.body)
  $res.StatusCode = $r.status
  $res.ContentType = "application/json; charset=utf-8"
  $res.Headers.Set("X-Content-Type-Options", "nosniff")
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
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
      $hostHeader = [string]$req.Headers["Host"]
      $remoteIp = if ($req.RemoteEndPoint) { $req.RemoteEndPoint.Address } else { $null }
      $origin = $req.Headers["Origin"]
      if (
        $hostHeader -notmatch '^(localhost|127\.0\.0\.1)(:\d+)?$' -or
        $null -eq $remoteIp -or
        -not [Net.IPAddress]::IsLoopback($remoteIp) -or
        $req.Headers["x-desk-selection"] -ne "1"
      ) {
        Write-JsonResponse $res 403 '{}'
      } elseif ($req.HttpMethod -eq "POST" -and $origin -eq "http://$hostHeader") {
        $read = Read-RequestBodyLimited $req $script:MaxMcpRpcBodyBytes
        if (-not $read.ok) {
          Write-JsonResponse $res $read.status '{}'
        } else {
          $selection = $read.text.Trim()
          if (Test-RpcUrlAllowed $selection) {
            $script:selectedPulseRpc = $selection
            Write-JsonResponse $res 200 '{}'
          } else {
            Write-JsonResponse $res 400 '{}'
          }
        }
      } elseif ($req.HttpMethod -eq "GET" -and -not $origin -and -not $req.Headers["Sec-Fetch-Site"]) {
        Write-JsonResponse $res 200 (ConvertTo-Json -Compress @{ url = $script:selectedPulseRpc })
      } else {
        Write-JsonResponse $res 403 '{}'
      }
      continue
    }

    if ($path -eq "/rpc-proxy") {
      if ($req.HttpMethod -ne "POST") {
        Write-JsonError $res 405 "POST only"
        continue
      }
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
      $pair = $pair.Trim()
      if ($pair -notmatch '^[A-Za-z0-9.,_-]{1,64}$') {
        Write-JsonError $res 400 "invalid ticker pair"
        continue
      }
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
      $read = Read-RequestBodyLimited $req $script:MaxRpcBodyBytes
      if (-not $read.ok) {
        Write-JsonError $res $read.status $read.error
        continue
      }
      if ([string]::IsNullOrWhiteSpace($read.text)) {
        Write-JsonError $res 400 "empty body"
        continue
      }
      $r = Invoke-UpstreamHttp -Url "https://api-v2.rubic.exchange/api/routes/quoteBest" -Method "POST" -Body $read.text -ContentType "application/json" -TimeoutMs $script:RpcUpstreamTimeoutMs -AllowRedirect $true
      if ($null -eq $r.status) {
        Write-JsonError $res 502 ($r.error)
        continue
      }
      $bytes = [Text.Encoding]::UTF8.GetBytes($r.body)
      $res.StatusCode = $r.status
      $res.ContentType = if ([string]::IsNullOrWhiteSpace($r.contentType)) { "application/json; charset=utf-8" } else { $r.contentType }
      $res.Headers.Set("X-Content-Type-Options", "nosniff")
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      continue
    }

    if ($path -eq "/" -or $path -eq "/index.html") {
      Touch-Beat
    }

    $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart("/"))
    if ([string]::IsNullOrWhiteSpace($rel)) { $rel = "index.html" }
    $rootFull = [IO.Path]::GetFullPath($root)
    if (-not $rootFull.EndsWith("\")) { $rootFull = $rootFull + "\" }
    try {
      $candidate = Join-Path $root ($rel -replace "/", [IO.Path]::DirectorySeparatorChar)
      $fullCandidate = [IO.Path]::GetFullPath($candidate)
    } catch {
      $res.StatusCode = 400
      $bytes = [Text.Encoding]::UTF8.GetBytes("Bad request")
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
      continue
    }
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
