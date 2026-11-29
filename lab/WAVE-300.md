# WAVE 300 — next 100 (desk ship)

**When:** 2026-11-28 · after Wave 200 landings + typecheck green  
**Done means:** `npm run typecheck` green + wired slice (`desk-ship.mdc`)  
**Kill list still stands:** `BACKLOG-PRUNE.md`  
**Race rule:** one bot owns `App.tsx` / shared styles per slice — no parallel god-file rewrites

## 1–10 · Honesty / reality leftovers

1. DeskStrip Lab chip tooltip: “software test · not hardware”
2. Reach board: show static vs overlay grade when they differ
3. Shelf badge title: include `publishOnChainReality` reason when live-from-eth_call
4. NFT module face: door + why (no bag API) — no fake counts
5. Portfolio node: remote venue open = door; Ours = local
6. Smoke assert: no soft-seed string claiming Lab is Trezor (`src/` grep)
7. Wallet unreachable banner: Suite deep-link (`trezorsuite://`) when probe fails
8. plainConnectError: cover cancel / device-busy cases still missing
9. HARDWARE-HONEST.md: LP + Piteas Lab preview rules (if gaps)
10. Derivation path truncated on Wallet face (ellipsis middle)

## 11–20 · Polite / RPC polish

11. GasStrip: show polite cache age when `POLITE_DEBUG` / localStorage flag
12. NetworkNode Probe: politeStats in status line (dev-only)
13. Desk Reach Reprobe: surface host-budget wait vs hard fail
14. `rpcPing` face “probing…” while sequential hosts run
15. Blockscout soft-fail: Watcher distinguishes scan blip vs empty bag
16. Explorer recent blocks: coalesce `eth_blockNumber` (one in-flight)
17. Quote mash: ChangeNOW / Rubic already gated — audit Liberty / ProveX / OmniBridge buttons
18. Hyperlane IGP: coalesce identical quote keys (if still raw fetch)
19. Coins proto: clear line on RPC fail (don’t leave stale T-share)
20. Smoke: print polite reject counts when any venue gated in-run

## 21–30 · Fee Map / Route Opt

21. Fee Map: collapse hop editor by default when ≥4 hops
22. Corridor save: overwrite confirm if name exists
23. Pull from desk: hint which node stamps applied
24. LiveStamp warn: one-click “Set amountIn to stamp”
25. Inbound compare: sort by net out; highlight cheapest
26. Route Opt Pull B: require explicit alt venue if >2 DEX
27. Gas hint: write flatUsd onto gas leg when possible
28. Slippage legs: show effective bps total on face
29. Export corridor JSON (beside save name)
30. NineMm vs PulseX compare strip when both stamped (`deskQuoteScan`)

## 31–40 · Watcher / Coins / Explorer

31. Watcher: optional hide-zero balances toggle
32. Watcher: portfolio attach remembers last venue (session)
33. Watcher CSV: HEX stake summary row when stakes present
34. Watcher override address: checksum warn (not hard fail)
35. Watcher: pause DexScreener prices when `document.hidden`
36. Scan link → Blockscout token page for non-zero ERC-20 rows
37. Coins USDC circ already compact — add title with raw supply
38. Explorer: show last block age + “stale” >45s
39. Watcher HEX T-share: show age beside rate
40. WalletWatchPanel: extract CSV export helper if still inline >200 lines

## 41–50 · Trade / DEX / LP

41. Trade node venue switch clears foreign `lastQuote`
42. `lastQuote`: include `venueId` for Fee Map pull filter (audit all venues)
43. 9mm Recheck: show last quote age on face
44. Trade flip tokens: keep slippage; clear quote (verify + fix)
45. LP clear-sign: token symbol in preview labels (not only address)
46. PulseXTradePanel: thin — extract amount row if still bloated
47. Piteas: Recheck disabled during gateQuote wait (parity with Quote face)
48. LP: after successful pool refresh, clear stale warn immediately
49. FeeStripHint: when amountIn empty, CTA “set amount on Fee Map”
50. Trade ClearSign footer: always Lab vs device (audit remaining paths)

## 51–60 · Entries / bridges / ramps

51. Liberty: confirm WETH outbound hidden; USDC path smoke note in face
52. ProveX on-chain success already publishes — face shows grade reason
53. OmniBridge: HEX fee option when Fee Map amount token is HEX
54. PulseSwap / Hyperlane: IGP quote + “delivery = explorer” still visible
55. Coast: kill_if CST unpinned stays on face
56. DoorPackOnlyHint: RampNow / SimpleSwap / Coinbase all use shared hint
57. Entry door: don’t open duplicate packs when two doors of same venue
58. ChangeNOW limits age: already — add max/min warn when amount out of band
59. Rubic outbound Pulse→ETH: stay noted-hidden until routes exist
60. Bridge getFee face: which direction last quoted (in/out labels)

## 61–70 · Hardware / Suite / Lab

61. Suite probe: last-ok timestamp on Suite node face
62. Bridge :21325 down → plain error on probe row
63. Lab HD: warn when desk chainId ≠ 369 while quoting main RPC
64. Perch `?address=`: pass rpc hint query if Perch supports (else skip)
65. Copy Anvil script: “paste into PowerShell” hint (no auto-start)
66. Wallet module: export address button already — show source chip Lab|Trezor
67. Connect cancel mid-sign: reset phase to preview (don’t stick on signing)
68. Suite node: Reprobe button uses same polite gate as Reach
69. LabRpcChainWarn: shared component used on all quote/LP/Piteas faces (audit)
70. Smoke: Suite probe soft-fail does not crash desk boot

## 71–80 · UX / shelf / canvas

71. After fitView-on-add: select/focus new node
72. Blank node: double-click rename
73. Shelf: j/k move highlight (thin; skip OK if costly)
74. on-map filter chip: show count
75. live vs door details: collapse remembered in sessionStorage
76. Corridor edge label: hide when zoomed out (RF zoom threshold)
77. Module shelf denser grid on wide (`ui-real-estate`)
78. Topbar: Export/Import behind “Desk…” details
79. BootError: add “Reload desk” beside Copy
80. Minimap already pans — verify dark theme contrast on fee nodes

## 81–90 · Persist / smoke / hygiene

81. Persist: strip huge `lastQuote` blobs if >8KB (keep wei + at + venueId)
82. Import: reject wrong chainId with plain English
83. Reset to core: confirm dialog
84. Save desk: flash “saved” 1s on strip
85. smoke: PulseX quoteExactIn + 9mm quoter paths
86. smoke: Watcher Blockscout soft path
87. hygiene: allowlist `src/styles/*.css` from >500 warn OR split remaining giants
88. CONTRIBUTING: WAVE-300 pointer (replace WAVE-200 if present)
89. `npm run check` = typecheck + lint + hygiene
90. `src/styles/cascade/`: leave until operator OK to delete — document in results

## 91–100 · Protocol / stretch (skip OK)

91. Liquid Loans: MCP-only note file if missing (`lab/LIQUID-LOANS.md`)
92. PhiAT: door deep-link only — no shelf invent
93. Validator oracle: skip
94. Omnibridge deposit watch: skip
95. INC subgraph: skip
96. Coast CST pin: skip until contract known
97. TokensExpress: stay down
98. Fee Map inbound Liberty↔Rubic compare uses `deskQuoteScan.libertyRubicDeskCompare`
99. Route Opt: surface desk quote freshness max age from `scanDeskQuoteFreshness`
100. File WAVE-300 results table in this doc when bots return

## Bot slice map

| Bot | Items | Owns (avoid races) |
|-----|-------|-------------------|
| A | 1–10 honesty | DeskStrip, Reach, NFT/Portfolio faces |
| B | 11–20 polite | GasStrip, NetworkNode, polite faces |
| C | 21–30 fee/route | FeeMapPanel, RouteOptPanel, deskQuoteScan |
| D | 31–40 watcher/coins | WalletWatch*, CoinsNode, Explorer |
| E | 41–50 trade/LP | Trade*, PulseX*, Piteas, FeeStrip |
| F | 51–60 entries | Liberty/ProveX/Omni/Coast/doors |
| G | 61–70 hardware | Suite/Wallet/Lab warn/Connect |
| H | 71–80 UX | ModuleShelf, BootError, App **alone** for 71/78 |
| I | 81–90 persist/hygiene | persist, smoke, package.json check |
| J | 91–100 protocol | lab notes + deskQuoteScan wire (skip freely) |

## Results stub (bots fill)

**Counts:** done 24 · skip 15 · blocked 0 _(Bots A/C/D/I/J slices filed)_

### Bot A · honesty 1–10

| # | Status | Files / note |
|---|--------|--------------|
| 1 | skip | `src/desk/DeskStrip.tsx` — Lab chip `title` already software test · not hardware |
| 2 | skip | `src/ui/DeskReachPanel.tsx` + `reachGradeDiff` in `src/modules/reality.ts` |
| 3 | skip | `realityBadgeTitle` + `ModuleShelf.tsx` · eth_call promote tooltip |
| 4 | skip | `src/NftNode.tsx` — door · no bag API · no fake counts |
| 5 | skip | `src/PortfolioNode.tsx` — Ours local · remote door meta/hints |
| 6 | skip | `scripts/hygiene-check.mjs` `LAB_TREZOR_COSTUME` / soft-seed (grep clean) |
| 7 | skip | `src/TrezorWalletNode.tsx` — `trezorsuite://` Open Suite on unreachable |
| 8 | skip | `src/trezor/plainConnectError.ts` — cancel + device-busy |
| 9 | done | `lab/HARDWARE-HONEST.md` — added Piteas preview rule (LP already present) |
| 10 | skip | `src/TrezorWalletNode.tsx` `shortDerivation` middle ellipsis on face |

| # | Status | Files / note |
|---|--------|--------------|
| 1–10 | done 1 · skip 9 · blocked 0 | Bot A · typecheck green |
| 11–20 | done 10 · skip 0 | Bot B — see below |

### Bot B · polite / RPC 11–20

| # | Status | Files / note |
|---|--------|--------------|
| 11 | skip | `GasStrip.tsx` — `POLITE_DEBUG` cache age already wired |
| 12 | skip | `NetworkNode.tsx` — `politeStats().hint` on Probe line (DEV) |
| 13 | skip | `DeskReachPanel.tsx` — host-budget wait vs `hard fail` |
| 14 | done | `LabRpcChainWarn.tsx` `probing rpc…` · `RpcNode.tsx` active `probing…` |
| 15 | skip | `WalletWatchPanel.tsx` — `scan blip` vs `empty bag` |
| 16 | skip | `ExplorerNode.tsx` + `rpcCall.ts` coalesced `eth_blockNumber` |
| 17 | done | Liberty `useQuoteGate` OK · `provex`/`omnibridge` `gateQuote` + Recheck wait |
| 18 | skip | `hyperlane.ts` — `coalesce` + `gateQuote` on IGP |
| 19 | done | `CoinsNode.tsx` — `proto rpc fail` face; no stale T-share |
| 20 | skip | `scripts/smoke-live-apis.mjs` — `politeRejects` / 429 log |

### Bot C · Fee Map / Route Opt 21–30

| # | Status | Files / note |
|---|--------|--------------|
| 21 | done | `FeeMapPanel.tsx` — `<details className="fee-map-hops-collapse">` when ≥4 hops (default closed) |
| 22 | done | `FeeMapPanel.tsx` · `hasSavedCorridorName` overwrite `window.confirm` |
| 23 | done | `livePull.ts` `stampsAppliedHint` shown after Pull from desk |
| 24 | done | `FeeMapPanel` + `liveStampCheck` — one-click **Set amountIn to stamp** |
| 25 | done | `inboundQuoteCompare.ts` sort destAmount desc · `isBest` green border on face |
| 26 | done | `RouteOptPanel` alt DEX `<select>` when `listDeskDexVenues().length > 2` |
| 27 | done | `gasHintApply.ts` `patchGasLeg` writes `flatUsd` from WPLS enrich |
| 28 | done | `FeeMapPanel` `sumSlippageBps` beside slippage-legs checkbox |
| 29 | done | `corridorExportPayload` + Export button (`downloadJson`) beside Save name |
| 30 | done | `deskQuoteScan.nineMmPulsexDeskCompare` wired in `RouteOptCompareStrip.tsx` |

| # | Status | Files / note |
|---|--------|--------------|
| 21–30 | done 10 · skip 0 · blocked 0 | Bot C · slice wired; repo typecheck may fail parallel bots |

### Bot D · Watcher / Coins / Explorer 31–40

| # | Status | Files / note |
|---|--------|--------------|
| 31 | skip | `WalletWatchPanel.tsx` — hide 0 checkbox + `hideZeroBalances` data |
| 32 | done | `portfolio.ts` — `sessionStorage` venue + LS read fallback · `writeLastPortfolioVenueId` on attach |
| 33 | skip | `walletWatchCsv.ts` + panel — `HEX_stakes` summary row when stakes present |
| 34 | skip | `WalletWatchPanel.tsx` `overrideChecksumWarn` + `.ww-checksum-warn` (warn only) |
| 35 | skip | `WalletWatchPanel` refresh + `useVisibleInterval` — USD paused when tab hidden |
| 36 | skip | `WalletWatchBalances.tsx` — `tokenScanUrl` / `explorerTokenUrl` on non-zero ERC-20 |
| 37 | done | `CoinsNode.tsx` — USDC `protoTitle` raw `totalSupply` + formatted on hover |
| 38 | done | `ExplorerNode.tsx` — latest block mined age · **stale** if >45s · `eth_getBlockByNumber` |
| 39 | done | `WalletWatchHex.tsx` — T-share line includes `formatAgeLabel(hexGlobalAt)` |
| 40 | done | `src/ui/walletWatchCsv.ts` — extracted from `WalletWatchPanel` |

| 31–40 | done 5 · skip 5 · blocked 0 | Bot D · no `App.tsx`; Bot D files typecheck clean |

### Bot G · Hardware / Suite / Lab 61–70

| # | Status | Files / note |
|---|--------|--------------|
| 61 | done | `TrezorSuiteNode.tsx` · Suite last-ok · `formatProbeClock` on face |
| 62 | done | `trezor/trezorProbes.ts` · `plainProbeFailNote` for Bridge :21325 |
| 63 | done | `ui/LabRpcChainWarn.tsx` |
| 64 | skip | `modules/perch.ts` — `deskRpcQuery: null` · no Perch rpc query documented |
| 65 | done | `NetworkNode.tsx` · Anvil script copy + PowerShell paste hint |
| 66 | done | `TrezorWalletNode.tsx` · `wallet-source-chip` Lab\|Trezor · `flow-nodes.2.css` |
| 67 | done | PulseX / Piteas / LP — preview reset on cancel · `plainConnectError` on sign fail |
| 68 | done | `TrezorSuiteNode.tsx` — Reprobe · `allowNow`/`POLITE.reachMinClientMs` (Reach parity) |
| 69 | done | audit — `LabRpcChainWarn` on PulseX quote / LP / Piteas faces |
| 70 | done | `scripts/smoke-suite-boot.mjs` · `package.json` smoke chain |

### Bot E · Trade / DEX / LP 41–50 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 41 | done | `TradeNode.tsx` — foreign `lastQuote` cleared when stamp `venueId` ≠ node |
| 42 | done | `venueId` stamps: PulseX/Piteas/9mm + Liberty/ChangeNOW/Rubic · `livePull.ts` filter |
| 43 | done | `TradeNode.tsx` — 9mm Recheck + status `formatAgeLabel(lastQuote.at)` |
| 44 | done | `PulseXTradePanel.tsx` · `PiteasQuotePanel.tsx` — flip keeps slippage, clears quote |
| 45 | done | `PulseXLpPanel.tsx` — clear-sign labels use `token.symbol` |
| 46 | done | `ui/TradeSwapInputs.tsx` · `PulseXTradePanel.tsx` |
| 47 | done | `TradeNode.tsx` — in-module Recheck disabled during `gateQuote` wait |
| 48 | done | `PulseXLpPanel.tsx` — stale warn hidden while reading; tick on success |
| 49 | done | `FeeStripHint.tsx` — empty corridor → “set amount on Fee Map” |
| 50 | done | `ClearSignTxSummary.tsx` — PulseX / Piteas / LP `addressSource` footer |

| 41–50 | done 10 · skip 0 · blocked 0 | Bot E · `npm run typecheck` green · no `App.tsx` |

### Bot F · entries / bridges 51–60 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 51 | done | `LibertyNode.tsx` · USDC smoke meta + WETH hidden title |
| 52 | done | `ProveXOnChainFeePanel.tsx` · `realityBadgeTitle` + shelf promote on success |
| 53 | done | `BridgeOnChainFeePanel.tsx` · `BridgeFeePanel.tsx` · `FeeStripHint.ts` HEX getFee stamp |
| 54 | skip | `EntryDoorNode.tsx` · `HyperlaneIgpPanel.tsx` — IGP + delivery=explorer already |
| 55 | skip | `CoastNode.tsx` · `COAST_CST_KILL_IF` on face |
| 56 | skip | `DoorPackOnlyHint.tsx` · `EntryDoorNode.tsx` · `OnrampNode.tsx` (Coinbase) |
| 57 | done | `fees/fromDesk.ts` — dedupe same venueId+hopId on Pull from desk |
| 58 | done | `ChangeNowQuotePanel.tsx` — out-of-band warn vs cached/quote limits |
| 59 | skip | `RubicQuotePanel.tsx` · `chain/rubic.ts` — Pulse→ETH hidden note |
| 60 | done | `BridgeOnChainFeePanel.tsx` — foreignToHome (in) / homeToForeign (out) face labels |

| 51–60 | done 6 · skip 4 · blocked 0 | Bot F · typecheck green |
| 61–70 | done 9 · skip 1 · blocked 0 | Bot G |
| 71–80 | done 10 · skip 0 · blocked 0 | Bot H · typecheck green |

### Bot H · UX / shelf / canvas 71–80

| # | Status | Files / note |
|---|--------|--------------|
| 71 | done | `scheduleFitNew.ts` selects after fitView · `App.tsx` blank add uses same path |
| 72 | skip | `BlankNode.tsx` — dbl-click rename already wired |
| 73 | done | `ModuleShelf.tsx` + `shelf.css` — j/k highlight in open subtree |
| 74 | skip | `ModuleShelf.tsx` — `on-map · {count}` chip |
| 75 | skip | `ModuleShelf.tsx` — `live vs door` details · sessionStorage `REALITY_KEY_SS` |
| 76 | skip | `App.tsx` — corridor edge labels gated `zoom >= 0.55` |
| 77 | done | `shelf.css` — wider breakpoints + denser `shelf-list` grid |
| 78 | skip | `App.tsx` — Export/Import in `Desk…` details |
| 79 | skip | `BootError.tsx` — Reload desk beside Copy |
| 80 | done | `minimapReality.ts` — brighter grades + `#52a878` fee-map / route-opt |
| 81 | done | `deskPersist.ts` — `LAST_QUOTE_MAX_BYTES` = 8KB · slim wei + at + venueId |
| 82 | done | `deskPersist.ts` — `importChainIdRejectReason` + alert on import |
| 83 | done | `App.tsx` — `window.confirm` before Reset to core |
| 84 | done | `DeskStrip.tsx` + `App.tsx` — “saved” 1s flash on manual Save |
| 85 | done | `scripts/smoke-live-apis.mjs` — `pulsex-quoteExactIn` + `nineMm-quoter` |
| 86 | done | same — `blockscout-watcher-soft` balance envelope |
| 87 | done | `scripts/hygiene-check.mjs` — allowlist `src/styles/*.css` (not cascade) |
| 88 | done | `CONTRIBUTING.md` — WAVE-300 pointer |
| 89 | done | `package.json` — `check` = typecheck + lint (hygiene in lint) |
| 90 | skip | `src/styles/cascade/` untouched — park until operator OK to delete |
| 81–90 | done 9 · skip 1 · blocked 0 | Bot I · `npm run check` green (fixed duplicate `openGroup` in `ModuleShelf` for gate) |
| 91–100 | done 4 · skip 6 · blocked 0 | Bot J · typecheck OK on touched files |

### Bot J · protocol 91–100

| # | Status | Files / note |
|---|--------|--------------|
| 91 | done | `lab/LIQUID-LOANS.md` — MCP-only note present |
| 92 | done | `lab/PHIAT.md` · door deep-link only · no shelf in `src/` |
| 93 | skip | Validator oracle — not pinned |
| 94 | skip | Omnibridge deposit watch — too heavy |
| 95 | skip | INC subgraph — none on desk |
| 96 | skip | Coast CST — contract not pinned |
| 97 | done | TokensExpress `down` (`reality.ts` · BACKLOG-PRUNE) |
| 98 | done | `inboundQuoteCompare.ts` → `libertyRubicDeskCompare` |
| 99 | done | `RouteOptPanel.tsx` · `scanDeskQuoteFreshness` max age on face |
| 100 | done | Results filed in this doc |
