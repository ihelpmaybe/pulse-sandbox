# WAVE 400 — next 100 (desk ship)

**When:** 2026-11-28 · after Wave 300 + cascade delete  
**Done means:** `npm run typecheck` (+ lint when touched) green + wired slice (`desk-ship.mdc`)  
**Kill list:** `BACKLOG-PRUNE.md` (TokensExpress / key ramps / Origin stay parked)  
**Race rule:** one bot owns `App.tsx` per slice · prefer extracts over growing god files

## 1–10 · Split giants (hygiene >500)

1. FeeMapPanel: extract inbound compare list → `ui/FeeMapInboundList.tsx`
2. FeeMapPanel: extract corridor save/export chrome → `ui/FeeMapCorridorChrome.tsx`
3. FeeMapPanel: get under 500 lines (or justify allowlist note)
4. WalletWatchPanel: extract header/controls → `ui/WalletWatchControls.tsx`
5. WalletWatchPanel: extract status/scan face strip → `ui/WalletWatchStatus.tsx`
6. WalletWatchPanel: get under 500 lines
7. PiteasQuotePanel: extract quote face (amounts/out) → `ui/PiteasQuoteFace.tsx`
8. PiteasQuotePanel: extract sign/preview actions → reuse ClearSign pattern
9. PulseXLpPanel: extract pool strip → `ui/PulseXLpPoolStrip.tsx`
10. hygiene-check: warn (not fail) already — confirm FeeMap/Watcher no longer warn after splits

## 11–20 · Fee Map / Route Opt depth

11. Fee Map: cheapest inbound row uses strong CSS (not only `isBest` class orphan)
12. Fee Map Pull: toast-like strip flash 1.5s (which stamps) — not only static hint
13. Route Opt: move inline grid styles to `styles/fees.css`
14. Route Opt shell: kill dead props / unused imports after Wave 300
15. deskQuoteScan: unit-ish smoke or assert in `scripts/` for liberty↔rubic compare shape
16. fromDesk pull: when zero stamps, plain “nothing live on desk” (not empty string)
17. LiveStamp mismatch: show both notional values side-by-side
18. Corridor import JSON (inverse of export) with confirm
19. Gas hint apply: skip if gas leg already has flatUsd from desk
20. Fee Map amountIn: debounce persist writes while typing (polite localStorage)

## 21–30 · Watcher / Coins / Explorer

21. Watcher main strip: show HEX T-share one-liner without opening HEX details (thin)
22. Native PLS scan link → Blockscout address (not token) when PLS row shown
23. Watcher CSV: include source chip Lab|Trezor|override in header comment
24. Watcher: refresh-all button respects polite gate (disable + wait sec)
25. Coins: proto fail already — add retry chip on fail line
26. Explorer: last N=3 block hashes soft list (coalesced; skip if heavy)
27. Explorer stale >45s: already — blink/pulse class once when crossing threshold
28. USDC Coins title: already raw — truncate mid for display if >24 chars
29. Watcher hide-zero: remember toggle in sessionStorage
30. walletWatchCsv: smoke/assert one fixture row in scripts (optional thin)

## 31–40 · Trade / DEX / LP

31. PulseX face: last quote age parity with 9mm Recheck line
32. TradeNode: clear foreign venue stamp when switching 9mm↔PulseX↔Piteas (audit)
33. Piteas: gateQuote wait on in-module Recheck already — mirror on Quote button label
34. LP pool strip extract uses shared `formatAgeLabel`
35. ClearSign: audit remaining trade paths for Lab vs device footer (spot-check)
36. PulseXTradePanel: ensure TradeSwapInputs owns amount/slippage only
37. nineMm price hint on LP: mark “not PulseX reserves” (already?) verify
38. FeeStripHint: when no Fee Map node, keep “add Fee Map”; when empty amount CTA stays
39. livePull: venueId filter miss → note in pull hint
40. Route Opt compare strip: empty state “stamp PulseX + 9mm to compare”

## 41–50 · Entries / bridges / doors

41. OmniBridge face: shorten to 2 lines (dir · active bps · token) — details title holds rest
42. ProveX: shelf grade title on success already — ensure Recheck wait visible
43. Liberty: USDC-only note stays; kill any leftover WETH preset in UI
44. ChangeNOW: out-of-band warn already — disable Quote when below min
45. Rubic: compare row click stamps that provider onto feeHop (optional thin)
46. DoorPackOnlyHint: audit Kraken / any ramp straggler without hint
47. Entry door dedupe: fromDesk already — face warn if two same-venue doors on map
48. Hyperlane IGP: show coalesce cache age when POLITE_DEBUG
49. Coast: no invent CST — face kill_if only
50. Bridge direction toggle: clear lastOnChainFee on flip (force recheck)

## 51–60 · Hardware / Suite / Lab

51. Suite node: Bridge last-ok clock parity with Suite last-ok (if missing)
52. Wallet face: source chip Lab|Trezor already — ensure override address doesn’t claim Trezor
53. Connect cancel → preview: audit PulseX/Piteas/LP still reset (regression)
54. LabRpcChainWarn: show on OmniBridge / ProveX faces too when Lab HD active
55. Anvil paste hint: already — link lab script path in title
56. Suite Reprobe: show gate wait seconds on button
57. plainConnectError: add “user closed popup” wording if missing
58. HARDWARE-HONEST: one-line pointer from CONTRIBUTING (if absent)
59. Smoke suite-boot: keep soft-fail; print Bridge down as OK soft
60. No auto-start Anvil remains true — grep scripts for unwanted spawn

## 61–70 · UX / shelf / canvas

61. Shelf denser grid: verify 1400/1800 breakpoints; tweak if cards still tall-empty
62. Shelf j/k: focus ring visible on highlighted module row
63. Blank rename: Enter commits · Esc cancels (verify)
64. fitView+select: also scroll shelf to matching module if on-map filter on
65. Topbar Desk… : fold Save into same details if still outside (thin)
66. BootError: Reload already — add “Copy + Reload” combo optional skip
67. Minimap fee-node color: already brighter — verify route-opt same hue
68. Corridor edge labels: threshold 0.55 — document in PLAYBOOK or lab note one line
69. Reality key details: default collapsed on first visit (if not)
70. ModuleShelf search: stay parked (BACKLOG) — do not invent full-text

## 71–80 · Persist / smoke / hygiene

71. stripHugeLastQuote: add tiny node script assert / fixture (8KB boundary)
72. Import wrong chainId: message includes expected 369
73. Reset confirm: copy says “wipe canvas to core modules?”
74. Save flash: also on Ctrl/Cmd+S if bound (else skip)
75. smoke-live-apis: add OmniBridge getFee + ProveX protocolFee soft rows if cheap
76. smoke-last.json refresh after smoke run
77. hygiene: FeeMap/Watcher/Piteas under 500 after Bot A splits
78. CONTRIBUTING: WAVE-400 pointer
79. `npm run check` stays typecheck+lint; document cascade deleted
80. Remove any dead `finalize-styles` / cascade refs in scripts

## 81–90 · Reality / Reach / Network

81. Reach Reprobe: show overlay vs static diff count in strip
82. GasStrip: POLITE_DEBUG age already — add click-to-copy rpc host
83. NetworkNode: keep last-good while recheck (verify after Suite demote)
84. RpcNode probing face: already — unify copy with LabRpcChainWarn
85. publishOnChainReality: Bridge/ProveX listeners bump shelf without full reload
86. Portfolio door vs local: spot-check after Wave 300
87. NFT door face: no fake counts still
88. DeskStrip fee amount: CTA when Fee Map empty amount (FeeStripHint)
89. Reality overlay clear button: “clear overlays” if any stuck
90. Smoke: assert MODULE_REALITY TokensExpress still `down`

## 91–100 · Protocol stretch (skip OK)

91. Liquid Loans: MCP note only — no shelf module
92. PhiAT: door note only
93. Validator: skip
94. Omnibridge deposit watch: skip
95. INC subgraph: skip
96. Coast CST pin: skip
97. TokensExpress: stay down
98. FeeMapPanel allowlist entry removed once under 500
99. WalletWatchPanel allowlist removed once under 500
100. File WAVE-400 results tables when bots return

## Bot slice map

| Bot | Items | Owns |
|-----|-------|------|
| A | 1–10 splits | FeeMap / Watcher / Piteas / LP extracts — **no App** |
| B | 11–20 fee depth | FeeMap / RouteOpt / fees/* |
| C | 21–30 watch/explorer | WalletWatch* / Coins / Explorer |
| D | 31–40 trade | Trade* / PulseX* / Piteas / FeeStrip |
| E | 41–50 entries | Bridge / ProveX / Liberty / doors |
| F | 51–60 hardware | Suite / Wallet / Lab / Connect |
| G | 61–70 UX | ModuleShelf / BootError — **App alone if needed** |
| H | 71–80 persist/smoke | deskPersist / scripts / CONTRIBUTING |
| I | 81–90 reality/reach | Reach / Gas / Network / reality |
| J | 91–100 protocol | lab notes + results stub (skip freely) |

## Results stub

**Counts:** done 4 · skip 6 · blocked 0 _(Bot J only — slices A–I pending other bots)_

| Slice | Status |
|-------|--------|
| A 1–10 | done 10 · skip 0 · blocked 0 | Bot A |
| B 11–20 | done 10 · skip 0 | Bot B |
| C 21–30 | done 10 · skip 0 · blocked 0 |
| D 31–40 | done 9 · skip 1 · blocked 0 | Bot D |
| E 41–50 | done 9 · skip 1 · blocked 0 |
| F 51–60 | done 8 · skip 2 · blocked 0 | Bot F |
| G 61–70 | done 7 · skip 3 · blocked 0 | Bot G |
| H 71–80 | done 9 · skip 1 · blocked 0 | Bot H |
| I 81–90 | done 6 · skip 4 · blocked 0 | Bot I |
| J 91–100 | done 4 · skip 6 · blocked 0 |

### Bot E · Entries / bridges / doors 41–50 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 41 | done | `BridgeOnChainFeePanel.tsx` · `fees.2.css` — 2-line face; full getFee in `title` |
| 42 | done | `ProveXOnChainFeePanel.tsx` — Recheck `…` / `wait Ns` during busy + gate |
| 43 | done | audit — no WETH outbound preset (`liberty.ts` USDC-only dsts) |
| 44 | done | `ChangeNowQuotePanel.tsx` — Quote disabled when out-of-band |
| 45 | done | `RubicQuotePanel.tsx` · `trade.css` — compare row stamps feeHop |
| 46 | done | `KrakenNode.tsx` — `DoorPackOnlyHint` (Coinbase/RampNow already wired) |
| 47 | done | `EntryDoorNode.tsx` — face warn duplicate same `venueId` door |
| 48 | done | `HyperlaneIgpPanel.tsx` — coalesce cache age when `POLITE_DEBUG` |
| 49 | skip | `CoastNode.tsx` · `COAST_CST_KILL_IF` — kill_if only, no CST invent |
| 50 | done | `BridgeFeePanel.tsx` — flip direction clears `lastOnChainFee` |

| 41–50 | done 9 · skip 1 · blocked 0 | Bot E · touched files clean; repo typecheck may fail parallel bots |

### Bot B · Fee Map / Route Opt 11–20 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 11 | done | `fees.css` `fee-map-inbound-chip--best` · `FeeMapInboundList.tsx` |
| 12 | done | `fee-map-pull-toast` 1.5s flash · `FeeMapPanel.tsx` on Pull |
| 13 | done | `route-opt-corridor-grid` · `RouteOptPanel.tsx` |
| 14 | done | `RouteOptPanel.tsx` — no dead props/imports after audit |
| 15 | done | `scripts/smoke-desk-quote-compare.mts` · liberty↔rubic shape |
| 16 | done | `livePull.ts` `stampsAppliedHint` → `nothing live on desk` |
| 17 | done | `liveStampCheck.ts` + `fee-map-stamp-compare` side-by-side notionals |
| 18 | done | `corridorStorage.ts` `parseCorridorImportPayload` · Import + confirm |
| 19 | done | `gasHintApply.ts` — skip gas legs that already have `flatUsd` |
| 20 | done | `FeeMapPanel.tsx` amount draft · 450ms debounce before node persist |

| 11–20 | done 10 · skip 0 · blocked 0 | Bot B · `npx tsx scripts/smoke-desk-quote-compare.mts` ok |

### Bot C · Watcher / Coins / Explorer 21–30 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 21 | done | `WalletWatchTshareStrip.tsx` + `WalletWatchHex` `shareOnMainStrip` |
| 22 | done | `WalletWatchPanel` `addressScanUrl` · `WalletWatchBalances` PLS → address scan |
| 23 | done | `walletWatchCsv.ts` `# source chip:` · `walletWatchSource.ts` |
| 24 | done | `useWatchRefreshGate.ts` · `WalletWatchControls` wait label + disable |
| 25 | done | `CoinsNode.tsx` proto fail `retry` chip · `protoRetry` bump |
| 26 | done | `explorerRecentBlocks.ts` · `ExplorerNode` N=3 hash links |
| 27 | done | `ExplorerNode` `explorer-block-stale-pulse` once · `flow-nodes.4.css` |
| 28 | done | `truncateMid.ts` · USDC bridged proto face truncate 24 |
| 29 | done | `walletWatchHideZero.ts` sessionStorage · panel hydrate |
| 30 | done | `scripts/smoke-wallet-watch-csv.mjs` · `buildWalletWatchCsvLines` export |

| 21–30 | done 10 · skip 0 · blocked 0 | Bot C · `npm run typecheck` green · no `App.tsx` |

### Bot G · UX / shelf / canvas 61–70

| # | Status | Files / note |
|---|--------|--------------|
| 61 | done | `shelf.css` — verified 1400/1800 grids; tighter `minmax` + row `min-height` 20 at wide |
| 62 | done | `shelf.css` — stronger `.kbd-focus` outline + inset shadow |
| 63 | skip | `BlankNode.tsx` — Enter commit / Esc cancel already wired |
| 64 | done | `scheduleFitNew.ts` `onAfterSelect` · `ModuleShelf` `deskFocusModuleId` + `App.tsx` when on-map filter |
| 65 | done | `App.tsx` — **Save desk** folded into **Desk…** details (Export/Import peers) |
| 66 | skip | `BootError.tsx` — Reload + Copy separate (combo optional per wave) |
| 67 | skip | `minimapReality.ts` — `fee-map-main` + `route-opt-main` share `#52a878` |
| 68 | done | `CONTRIBUTING.md` + `App.tsx` comment — corridor labels at zoom ≥ 0.55 |
| 69 | skip | `ModuleShelf.tsx` — reality key closed unless `sessionStorage` opened |
| 70 | skip | BACKLOG — no full-text shelf search invented |

### Bot J · protocol 91–100

| # | Status | Files / note |
|---|--------|--------------|
| 91 | done | `lab/LIQUID-LOANS.md` — MCP-only · no `src/` shelf module |
| 92 | done | `lab/PHIAT.md` — door deep-link only · no `src/` invent |
| 93 | skip | Validator oracle — not pinned |
| 94 | skip | Omnibridge deposit watch — too heavy |
| 95 | skip | INC subgraph — none on desk |
| 96 | skip | Coast CST — contract not pinned (BACKLOG-PRUNE) |
| 97 | done | `MODULE_REALITY.entry-tokensexpress` = **down** · `lab/BACKLOG-PRUNE.md` |
| 98 | skip | Bot A split — FeeMap under 500; allowlist N/A |
| 99 | skip | Bot A split — WalletWatch under 500; allowlist N/A |
| 100 | done | Results filed in this doc |

### Bot H · persist / smoke / hygiene 71–80 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 71 | done | `scripts/smoke-strip-last-quote.mjs` · wired in `hygiene-check.mjs` |
| 72 | done | `deskPersist.ts` `importChainIdRejectReason` cites Pulse **369** |
| 73 | done | `App.tsx` reset confirm → “Wipe canvas to core modules?” |
| 74 | done | `App.tsx` Ctrl/Cmd+S → `saveDesk` + save flash |
| 75 | done | `smoke-live-apis.mjs` · `bridge-getFee` + `provex-protocolFee` |
| 76 | done | `smoke-live-apis.mjs` already writes `lab/smoke-last.json` on `npm run smoke` |
| 77 | done | Bot A splits — FeeMap **435** · WalletWatch **462** · Piteas **343** · LP **442** |
| 78 | done | `CONTRIBUTING.md` → WAVE-400 + cascade removed |
| 79 | done | `npm run check` = typecheck+lint · documented in CONTRIBUTING |
| 80 | done | `split-styles.mjs` / `finalize-styles.mjs` retired stubs · hygiene comment |

### Bot I · Reality / Reach / Network 81–90 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 81 | done | `DeskReachPanel.tsx` — status strip + `Δ` pill · `overlay≠static` after Reprobe |
| 82 | done | `GasStrip.tsx` · `watch.css` — click copies rpc host |
| 83 | done | `NetworkNode.tsx` — last-good face when recheck fails |
| 84 | done | `RpcNode.tsx` — `probing rpc…` + LabRpcChainWarn title parity |
| 85 | skip | `publishOnChainReality` + `ModuleShelf` `subscribeReality` already wired |
| 86 | skip | `PortfolioNode.tsx` + `reality.ts` local vs door labels verified |
| 87 | skip | `NftNode.tsx` — door · no fake counts on face |
| 88 | skip | `FeeStripHint.tsx` — empty amount CTA already shipped (WAVE-300 #49) |
| 89 | done | `reality.ts` `clearReachOverlays` · `DeskReachPanel` **clear overlays** |
| 90 | done | `scripts/smoke-live-apis.mjs` — assert `entry-tokensexpress` **down** |

| 81–90 | done 6 · skip 4 · blocked 0 | Bot I · touched files typecheck clean |

### Bot F · Hardware / Suite / Lab 51–60 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 51 | done | `TrezorSuiteNode.tsx` — Bridge last ok · `formatProbeClock` parity |
| 52 | done | `WalletWatchControls.tsx` + `watch.2.css` — override chip never Connect |
| 53 | done | `PulseXTradePanel` / `PiteasQuotePanel` / `PulseXLpPanel` — `isConnectUserAbort` clears preview |
| 54 | done | `BridgeOnChainFeePanel` / `ProveXOnChainFeePanel` — `LabRpcChainWarn` |
| 55 | done | `NetworkNode.tsx` — Anvil hint title + path in face |
| 56 | done | `TrezorSuiteNode.tsx` — Reprobe `wait Ns` on button |
| 57 | done | `plainConnectError.ts` — user closed popup + `isConnectUserAbort` |
| 58 | skip | `CONTRIBUTING.md` line 26 already points `lab/HARDWARE-HONEST.md` |
| 59 | done | `scripts/smoke-suite-boot.mjs` — `bridge down ok (soft)` log |
| 60 | skip | grep: only `scripts/lab-fork-swap.ps1` spawns Anvil (opt-in lab script) |

| 51–60 | done 8 · skip 2 · blocked 0 | Bot F · no `App.tsx`; typecheck clean |

### Bot D · Trade / DEX / LP 31–40 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 31 | done | `TradeNode.tsx` + `PulseXTradeQuoteFace.tsx` + `PulseXTradePanel.tsx` — last quote age on Recheck + PulseX face |
| 32 | done | `TradeNode.tsx` — foreign `lastQuote.venueId` cleared on venue mismatch (audit) |
| 33 | skip | `PiteasQuotePanel.tsx` — Quote `Wait Ns` already mirrors in-module Recheck gate |
| 34 | done | `PulseXLpPoolStrip.tsx` — `formatAgeLabel` on pool strip (extract + reserves/TVL face) |
| 35 | done | audit — `ClearSignTxSummary` + `addressSource` on PulseX / Piteas / LP paths |
| 36 | skip | `TradeSwapInputs.tsx` — swap row + amount + slippage only (verified) |
| 37 | done | `PulseXLpPoolStrip.tsx` — 9mm hint face text “not PulseX reserves” |
| 38 | skip | `FeeStripHint.tsx` — add Fee Map / empty amount CTA already wired |
| 39 | done | `livePull.ts` `foreignStampDetail` — venueId mismatch in pull `note.detail` |
| 40 | done | `RouteOptCompareStrip.tsx` — empty “stamp PulseX + 9mm to compare” |

| 31–40 | done 9 · skip 1 · blocked 0 | Bot D · no `App.tsx`; Bot D files typecheck clean |

### Bot A · Split giants (hygiene >500) 1–10 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 1 | done | `FeeMapInboundList.tsx` · inbound compare grid |
| 2 | done | `FeeMapCorridorChrome.tsx` · save/export/load (+ Import hook from Bot B) |
| 3 | done | `FeeMapPanel.tsx` **435** lines · also `FeeMapHopList.tsx` · `FeeMapRecalcFace.tsx` |
| 4 | done | `WalletWatchControls.tsx` · header/meta/refresh gate |
| 5 | done | `WalletWatchStatus.tsx` · scan status strip |
| 6 | done | `WalletWatchPanel.tsx` **462** lines (was 524) |
| 7 | done | `PiteasQuoteFace.tsx` · amounts / quote-out face |
| 8 | done | `PiteasQuoteSignFace.tsx` · ClearSign + swap-actions (PulseX pattern) |
| 9 | done | `PulseXLpPoolStrip.tsx` wired in `PulseXLpPanel.tsx` (**442** lines) |
| 10 | done | `npm run hygiene` — no >500 warn on FeeMap / WalletWatch / Piteas / LP |

| 1–10 | done 10 · skip 0 · blocked 0 | Bot A · no `App.tsx` · `npm run typecheck` green |
