# Complete desk starter farm — empty instruction files for every desk surface.
# Idempotent. Sources: MODULE_REGISTRY shelves + fixed chrome/clear-sign catalog.
param(
  [string]$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
)

$outDir = Join-Path $RepoRoot "lab\starters\desk"
$doneDir = Join-Path $RepoRoot "lab\starters\_done"
New-Item -ItemType Directory -Force -Path $outDir, $doneDir | Out-Null

function Test-Exists([string]$id) {
  if (Get-ChildItem $outDir, $doneDir -Filter "$id.md" -File -EA SilentlyContinue) { return $true }
  if (Get-ChildItem $outDir, $doneDir -Filter "$id-*.md" -File -EA SilentlyContinue) { return $true }
  return $false
}

function Write-EmptyStarter {
  param(
    [string]$Id,
    [string]$Sev,
    [string]$Hours,
    [string]$Job,
    [string[]]$DoneWhen,
    [string[]]$Touch = @("- (agent fills)"),
    [string]$Group = "desk"
  )
  if (Test-Exists $Id) { return $false }
  $done = ($DoneWhen | ForEach-Object { "- $_" }) -join "`n"
  $touch = ($Touch | ForEach-Object { if ($_ -match '^-') { $_ } else { "- $_" } }) -join "`n"
  $path = Join-Path $outDir "$Id.md"
  @"
---
id: $Id
sev: $Sev
lane: desk
group: $Group
hours: $Hours
status: empty
---

# JOB
$Job

# DONE WHEN
$done

# TOUCH
$touch

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
"@ | Set-Content -LiteralPath $path -Encoding UTF8
  return $true
}

$n = 0

# ---------- Chrome / shell (entire desk contract) ----------
$chrome = @(
  @{ Id="DESK-CHROME-shell-boot"; Sev="P0"; H="1"; Job="Desk boots dark-first with no white flash; shell chrome mounts."; Done=@("Black paint before JS","Shell loads without brick"); Touch=@("index.html","src/ui/DeskAppShell.tsx") },
  @{ Id="DESK-CHROME-rpc-corner"; Sev="P0"; H="2"; Job="RPC corner: paste/save URL, health, block, chain-id match, failover hint."; Done=@("Wrong chain visible","Health/retry clear"); Touch=@("src/ui/RpcCorner.tsx") },
  @{ Id="DESK-CHROME-polite-rpc"; Sev="P0"; H="2"; Job="All desk eth_calls ride polite layer (budget, backoff, no stampede)."; Done=@("No unbounded Promise.all fan-out on public RPC","typecheck green"); Touch=@("src/lib/polite.ts","callers") },
  @{ Id="DESK-CHROME-multicall"; Sev="P1"; H="2"; Job="Common multi-read desk paths use multicall/batch."; Done=@("Fewer serial eth_calls on watch/bag faces"); Touch=@("src/lib","src/chain") },
  @{ Id="DESK-CHROME-rpc-policy"; Sev="P0"; H="1-2"; Job="RPC URL policy: https-only public, LAN rules, blocked metadata hosts."; Done=@("Bad URL rejected with honest message"); Touch=@("src/lib/rpcUrlPolicy.ts","proxy") },
  @{ Id="DESK-CHROME-lite-rpc"; Sev="P1"; H="2"; Job="Lite/mini RPC attach: lab-labeled, chain-id 369 arm, never auto-start Anvil silently."; Done=@("Wrong chain cannot arm as Pulse","docs path clear"); Touch=@("src/ui/LiteRpcPanel.tsx","lab mini RPC") },
  @{ Id="DESK-CHROME-eth-arm"; Sev="P1"; H="2"; Job="Ethereum network arm for bridge/exit — honest labels, separate from Pulse home."; Done=@("Can arm/disarm ETH without breaking Pulse"); Touch=@("src/modules/ethereum-network.ts","NetworkNode") },
  @{ Id="DESK-CHROME-shelf-tree"; Sev="P0"; H="2"; Job="Modules shelf: groups/subgroups, locked modules, no empty-width waste on wide desk."; Done=@("Shelf fills width (ui-real-estate)","Add/remove works"); Touch=@("src/ModuleShelf.tsx","src/ui/shelfTree.tsx") },
  @{ Id="DESK-CHROME-moduledef"; Sev="P0"; H="2"; Job="Every ModuleDef declares id/kind/label/canSign/reality path; no silent undefined faces."; Done=@("Types enforce contract","registry rows complete"); Touch=@("src/modules/registryTypes.ts","registryShelf*.ts") },
  @{ Id="DESK-CHROME-reality-badges"; Sev="P0"; H="2"; Job="Every shelf card shows live/door/local reality; live requires proof."; Done=@("No fake live","Door labeled door"); Touch=@("src/modules/reality.ts","shelf faces") },
  @{ Id="DESK-CHROME-persist"; Sev="P0"; H="2"; Job="Desk persist: nodes/edges/settings round-trip; no secrets in storage dump."; Done=@("Reload restores layout","keys never persisted raw"); Touch=@("src/desk/deskPersist.ts") },
  @{ Id="DESK-CHROME-export-import"; Sev="P1"; H="2"; Job="Export/import desk JSON without secrets; honest failure if corrupt."; Done=@("Round-trip works","secret fields stripped"); Touch=@("desk persist / chrome menu") },
  @{ Id="DESK-CHROME-tidy"; Sev="P1"; H="1-2"; Job="Tidy desk layout packs cards without destroying locked topology."; Done=@("Tidy runnable","no jump thrash"); Touch=@("src/desk/tidyDeskLayout.ts") },
  @{ Id="DESK-CHROME-money-arrows"; Sev="P1"; H="2"; Job="Money arrows between nodes stay correct after move/tidy/persist."; Done=@("Arrows track addresses","reload OK"); Touch=@("src/desk/moneyArrow.ts","useMoneyArrows.ts") },
  @{ Id="DESK-CHROME-strip"; Sev="P1"; H="1-2"; Job="Desk strip cues (gas/fee/stamp) readable and non-lying."; Done=@("Strip matches armed chain"); Touch=@("src/desk/DeskStrip.tsx","GasStrip.tsx") },
  @{ Id="DESK-CHROME-signer-menu"; Sev="P0"; H="2"; Job="Signer menu: Connect / Trezor / Lab HD — Lab never labeled hardware."; Done=@("Wording audit clean","disconnect clears dependents"); Touch=@("src/ui/DeskSignerMenu.tsx","LabAddressBar") },
  @{ Id="DESK-CHROME-clearsign-kit"; Sev="P0"; H="3"; Job="Clear-sign kit is the only write path; summary shows chain/spender/amounts/middle addr."; Done=@("Grep: no bypass sendTx outside kit","summary always shown"); Touch=@("src/ui/ClearSignTxSummary.tsx","chain/actions") },
  @{ Id="DESK-CHROME-lookalike"; Sev="P1"; H="1-2"; Job="Lookalike / middle-digit ack gate on outbound addresses."; Done=@("Mismatch blocks until ack"); Touch=@("src/ui/LookalikeAckGate.tsx") },
  @{ Id="DESK-CHROME-tx-risk"; Sev="P1"; H="1"; Job="Tx risk strip visible on sign faces where relevant."; Done=@("Risk cues show before sign"); Touch=@("src/ui/TxRiskStrip.tsx") },
  @{ Id="DESK-CHROME-reach"; Sev="P1"; H="2"; Job="Desk Reach panel names pipe bottlenecks (RPC/API)."; Done=@("Reach probe useful when public dies"); Touch=@("src/ui/DeskReachPanel.tsx") },
  @{ Id="DESK-CHROME-update-chip"; Sev="P2"; H="1"; Job="Update chip optional only — never forced auto-reload under user."; Done=@("No skipWaiting/forced reload"); Touch=@("src/ui/DeskUpdateChip.tsx") },
  @{ Id="DESK-CHROME-donate-honesty"; Sev="P2"; H="0.5"; Job="Donate chip never framed as required / unlock."; Done=@("Optional wording only"); Touch=@("src/ui/DeskDonateChip.tsx") },
  @{ Id="DESK-CHROME-theme-tokens"; Sev="P1"; H="1-2"; Job="Shared dark-first theme tokens file used by shell + modules."; Done=@("One tokens source","modules can import"); Touch=@("src/styles/") },
  @{ Id="DESK-CHROME-canvas-persist"; Sev="P1"; H="2"; Job="Canvas pan/zoom/selection persist sanely with modules."; Done=@("Reload keeps view prefs if designed"); Touch=@("src/desk/useDeskCanvas.ts") },
  @{ Id="DESK-CHROME-blank-nodes"; Sev="P2"; H="1"; Job="Blank nodes / sync blank count honest — no fake modules."; Done=@("Blank is blank"); Touch=@("src/desk/syncBlankCount.ts") },
  @{ Id="DESK-CHROME-zip-pack"; Sev="P0"; H="2"; Job="desk:pack / zip serve runs without Python; reach/proxy parity noted."; Done=@("Pack smoke without worker"); Touch=@("scripts/desk-pack.mjs","serve-desk.ps1") },
  @{ Id="DESK-CHROME-mcp-offline"; Sev="P1"; H="2"; Job="MCP/worker soft-offline: desk usable if AI worker missing."; Done=@("No brick without MCP"); Touch=@("lab/CONNECT-MY-AI.md","socket") },
  @{ Id="DESK-CHROME-agent-no-sendtx"; Sev="P0"; H="2"; Job="Agent tools cannot broadcast; signing human-only policy object visible."; Done=@("Tool allowlist has no sendTx"); Touch=@("MCP / policy") },
  @{ Id="DESK-CHROME-walk-import"; Sev="P1"; H="2"; Job="Walk pack import view-only — list steps, never auto-broadcast."; Done=@("Import shows steps","no sendTx"); Touch=@("src/modules/walkPack.ts","WalkPackPoster") },
  @{ Id="DESK-CHROME-walk-export"; Sev="P1"; H="1-2"; Job="Walk pack export from desk without signing."; Done=@("Export file only"); Touch=@("walk pack UI") },
  @{ Id="DESK-CHROME-abi-face"; Sev="P1"; H="2"; Job="ABI/easy-read face: paste address → common fields via polite reads."; Done=@("Read-only","no write"); Touch=@("src/ui/AbiFacePanel.tsx","src/chain/abiFace.ts") },
  @{ Id="DESK-CHROME-lena-host"; Sev="P1"; H="2"; Job="Lena View host slot on desk (shell only; BarFeed later)."; Done=@("Slot wired","no fake chart data required"); Touch=@("desk chart host") },
  @{ Id="DESK-CHROME-module-audit"; Sev="P1"; H="2"; Job="Module audit face: permissions / canSign / no shell listed."; Done=@("Audit panel for a module"); Touch=@("shelf / audit UI") },
  @{ Id="DESK-CHROME-safety-dust"; Sev="P1"; H="1-2"; Job="Dust/spam handling on watch/history — no copy-as-to by default."; Done=@("Dust gated"); Touch=@("WalletWatch / history") },
  @{ Id="DESK-CHROME-mobile-honesty"; Sev="P1"; H="1"; Job="v1 labeled desktop-operator honest; no fake full-desk-on-phone claim."; Done=@("Copy honest"); Touch=@("START-HERE / shell copy") },
  @{ Id="DESK-CHROME-advice-line"; Sev="P1"; H="1"; Job="Exports/MD: tools & data not investment advice + provenance hooks."; Done=@("Disclaimer present on exports"); Touch=@("report/export paths") }
)

foreach ($c in $chrome) {
  if (Write-EmptyStarter -Id $c.Id -Sev $c.Sev -Hours $c.H -Job $c.Job -DoneWhen $c.Done -Touch $c.Touch -Group "chrome") { $n++ }
}

# ---------- Clear-sign action faces ----------
$cs = @(
  "send-pls","send-erc20","approve","revoke","swap-exact-in","swap-exact-out",
  "stake-hex-start","stake-hex-end","bridge-message","bridge-claim",
  "lp-add","lp-remove","farm-stake","farm-unstake","nft-list","cdp-adjust"
)
foreach ($a in $cs) {
  $id = "DESK-CS-$a"
  if (Write-EmptyStarter -Id $id -Sev "P0" -Hours "1-3" -Group "clearsign" `
    -Job "Clear-sign face for **$a**: spender, chain, amounts, middle address, honest router/version labels." `
    -DoneWhen @("Sign preview shows all material fields","Lab walk would fail if label lies","typecheck green") `
    -Touch @("src/ui/ClearSignTxSummary.tsx","relevant panel + chain/actions")
  ) { $n++ }
}

# ---------- Per-module empty starters (from registry sources) ----------
function Get-ModuleRows {
  $rows = @()
  $files = @(
    (Join-Path $RepoRoot "src\modules\registryShelf.ts"),
    (Join-Path $RepoRoot "src\modules\registryShelfBuy.ts"),
    (Join-Path $RepoRoot "src\modules\registryShelfExtras.ts")
  ) + (Get-ChildItem (Join-Path $RepoRoot "src\modules\*.ts") | ForEach-Object { $_.FullName })

  foreach ($f in ($files | Select-Object -Unique)) {
    if (-not (Test-Path $f)) { continue }
    $txt = Get-Content $f -Raw -EA SilentlyContinue
    if (-not $txt) { continue }
    # MODULE export blocks
    [regex]::Matches($txt, 'export const (\w+_MODULE)\s*=\s*\{([^}]+(?:\{[^}]*\}[^}]*)*)\}') | ForEach-Object {
      $block = $_.Groups[2].Value
      $id = if ($block -match 'id:\s*"([^"]+)"') { $matches[1] } else { $null }
      $label = if ($block -match 'label:\s*"([^"]+)"') { $matches[1] } else { $id }
      $canSign = if ($block -match 'canSign:\s*(true|false)') { $matches[1] } else { "false" }
      if ($id) { $rows += [pscustomobject]@{ id=$id; label=$label; canSign=$canSign } }
    }
    # inline registry objects with id+label
    [regex]::Matches($txt, 'id:\s*"([^"]+)"[\s\S]{0,200}?label:\s*"([^"]+)"[\s\S]{0,200}?canSign:\s*(true|false)') | ForEach-Object {
      $rows += [pscustomobject]@{ id=$_.Groups[1].Value; label=$_.Groups[2].Value; canSign=$_.Groups[3].Value }
    }
  }
  # entry doors
  $ent = Join-Path $RepoRoot "src\modules\entries.ts"
  if (Test-Path $ent) {
    $t = Get-Content $ent -Raw
    [regex]::Matches($t, 'moduleId:\s*"([^"]+)"[\s\S]{0,120}?shelfLabel:\s*"([^"]+)"') | ForEach-Object {
      $rows += [pscustomobject]@{ id=$_.Groups[1].Value; label=$_.Groups[2].Value; canSign="false" }
    }
  }
  # eco doors
  $spd = Join-Path $RepoRoot "src\modules\shelfProductDoors.ts"
  if (Test-Path $spd) {
    $t = Get-Content $spd -Raw
    [regex]::Matches($t, 'catalogId:\s*"([^"]+)"') | ForEach-Object {
      $cid = $_.Groups[1].Value
      $rows += [pscustomobject]@{ id="eco-$cid"; label="Eco door $cid"; canSign="false" }
    }
  }
  # hw peers
  $hw = Join-Path $RepoRoot "src\modules\hwPeers.ts"
  if (Test-Path $hw) {
    $t = Get-Content $hw -Raw
    [regex]::Matches($t, 'moduleId:\s*"([^"]+)"[\s\S]{0,80}?label:\s*"([^"]+)"') | ForEach-Object {
      $rows += [pscustomobject]@{ id=$_.Groups[1].Value; label=$_.Groups[2].Value; canSign="false" }
    }
  }
  # eco-door is the shared node kind. Only its catalog-specific IDs are shelf rows.
  $rows | Where-Object { $_.id -ne "eco-door" } | Sort-Object id -Unique
}

function Test-DoorModuleId([string]$Id) {
  # Eco catalog + hardware peers are intentional doors. Entry* without canSign are doors/bookmarks
  # (quote-wired entries still use door chrome — do not mint "deep panel" acceptance).
  if ($Id -match '^(eco-|hw-|entry-)') { return $true }
  return $false
}

foreach ($m in (Get-ModuleRows)) {
  $safe = ($m.id -replace '[^\w\-]+','-')
  $label = $m.label
  $isDoor = Test-DoorModuleId $m.id

  if (Write-EmptyStarter -Id "DESK-MOD-$safe-shelf" -Sev "P1" -Hours "1-2" -Group "module" `
    -Job "Shelf module **$label** (``$($m.id)``): ModuleDef complete — group, reality, locked/canSign honest." `
    -DoneWhen @("Appears correctly on shelf","Reality badge correct","typecheck green") `
    -Touch @("src/modules/registryShelf*.ts","module def for $($m.id)")
  ) { $n++ }

  if ($isDoor) {
    if (Write-EmptyStarter -Id "DESK-MOD-$safe-face" -Sev "P1" -Hours "1-2" -Group "module" `
      -Job "Desk **door** face for **$label** (``$($m.id)``): opens the real destination, dense chrome, no fake bag/quote theater." `
      -DoneWhen @("Opens from shelf","Reality labeled door/local (not fake live)","No invented bag counts or fake quotes","typecheck green") `
      -Touch @("matching *Door* / *Peer* / Entry node under src/","shared door chrome only — do not invent a deep panel")
    ) { $n++ }
  } else {
    if (Write-EmptyStarter -Id "DESK-MOD-$safe-face" -Sev "P1" -Hours "2-4" -Group "module" `
      -Job "Desk **deep** face for **$label** (``$($m.id)``): polite reads, dense wide-desk layout, real primary actions — no god-file dump." `
      -DoneWhen @("Panel opens from shelf","Primary in-desk actions visible (not only an external link)","Observable code change in named TOUCH paths","typecheck green") `
      -Touch @("matching *Node / *Panel under src/")
    ) { $n++ }
  }

  if (Write-EmptyStarter -Id "DESK-MOD-$safe-honesty" -Sev "P1" -Hours "1-2" -Group "module" `
    -Job "Honesty pass for **$label**: door vs live, fee story vs live, Lab HD ≠ Trezor, no mainnet nag CTA." `
    -DoneWhen @("Copy/badges audit clean","No fake quotes") `
    -Touch @("panel/door copy","FeeFaceBadge / DoorPackOnlyHint if used")
  ) { $n++ }

  if ($m.canSign -eq "true") {
    if (Write-EmptyStarter -Id "DESK-MOD-$safe-clearsign" -Sev "P0" -Hours "2-4" -Group "module" `
      -Job "Write paths on **$label** all go through clear-sign with correct labels." `
      -DoneWhen @("Every sign shows summary","No silent broadcast","Observable change in sign hooks or ClearSignTxSummary") `
      -Touch @("panel sign hooks","chain/actions")
    ) { $n++ }
  }
}

# ---------- Node-type coverage (canvas kinds) ----------
$nt = Join-Path $RepoRoot "src\desk\nodeTypes.ts"
if (Test-Path $nt) {
  $t = Get-Content $nt -Raw
  [regex]::Matches($t, '(?m)^\s{2}([a-z0-9-]+):\s*face\(') | ForEach-Object {
    $kind = $_.Groups[1].Value
    if (Write-EmptyStarter -Id "DESK-NODE-$kind" -Sev "P2" -Hours "1-2" -Group "node" `
      -Job "Canvas node kind **$kind** renders, persists, and faces the desk contract (polite/clear-sign/reality)." `
      -DoneWhen @("Node add/remove/persist OK","typecheck green") `
      -Touch @("src/desk/nodeTypes.ts","corresponding *Node.tsx")
    ) { $script:n++ }
  }
}

$open = @(Get-ChildItem $outDir -Filter "*.md" -File).Count
Write-Output "mintedNew=$n deskOpen=$open"
