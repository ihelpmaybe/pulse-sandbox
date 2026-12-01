# WAVE 200 — next 100 (desk ship)

**When:** 2026-11-28 · after Wave 100 + hygiene + walk feed  
**Done means:** typecheck green + wired slice (see `desk-ship.mdc`)  
**Kill list still stands:** `BACKLOG-PRUNE.md` (TokensExpress 403, SimpleSwap key, RampNow HMAC, Coinbase key, Origin)

## 1–10 · Honesty / reality

| # | status | note |
|---|--------|------|
| 1 | done | CoinsNode: Lab HD / Wallet (Connect) |
| 2 | done | Confirm-on-device; trade notes Connect wording |
| 3 | done | DeskStrip Lab tooltip: software test · not hardware |
| 4 | done | Reach: static→overlay when differ (`reachGradeDiff`) |
| 5 | done | Shelf badge title via `realityBadgeTitle` (eth_call) |
| 6 | done | NFT face: door · no bag API · no fake counts |
| 7 | done | Portfolio Ours=local · remote=door labels |
| 8 | done | ProveX face tracks shelf live after protocolFee |
| 9 | done | Bridge HTTP alone never live; getFee promotes |
| 10 | done | hygiene-check Lab HD.*Trezor / Confirm on Trezor |

1. CoinsNode: any remaining “Need Trezor” → Lab HD / Wallet (Connect) wording  
2. Audit all `Confirm on Trezor` strings → “device” when Connect; Lab never claims Trezor  
3. DeskStrip Lab chip tooltip: “software test · not hardware”  
4. Reach board: show static vs overlay grade when they differ  
5. Shelf badge title: include `publishOnChainReality` reason when live-from-eth_call  
6. NFT module: face says door + why (no bag API) — no fake counts  
7. Portfolio node: remote venue open = door label; Ours = local  
8. ProveX door vs on-chain fee: badge matches eth_call success  
9. Bridge HTTP “reachable” never flips shelf to live without getFee  
10. Smoke assert: no `src/` string “Lab.*Trezor” / soft-seed Trezor

## 11–20 · Polite / RPC

11. GasStrip: show polite cache age when POLITE_DEBUG  
12. NetworkNode Probe: use politeStats in status line (dev)  
13. Desk Reach Reprobe: surface host-budget wait vs hard fail  
14. `rpcPing` sequential — add face “probing…” so UI doesn’t look stuck  
15. Blockscout soft-fail: Watcher status distinguishes scan blip vs empty bag  
16. DexScreener: respect 429 via politeFetch everywhere left  
17. `mapLimit` on Coins proto multi-read (HEX globals + USDC supply)  
18. Quote panels: disable mash while gateQuote cooldown (show seconds)  
19. Hyperlane IGP: coalesce identical quote keys  
20. Smoke: print polite reject counts if any venue gated in-run

## 21–30 · Fee Map / Route Opt

21. Split RouteOptPanel (~500) → rank list + compare strip modules  
22. Fee Map: collapse hop editor by default when ≥4 hops  
23. Corridor save: overwrite confirm if name exists  
24. Pull from desk: toast/hint which node stamps applied  
25. LiveStamp warn: one-click “Set amountIn to stamp”  
26. Inbound compare: sort by net out; highlight cheapest  
27. Route Opt Pull B: require explicit alt venue pick if >2 DEX  
28. Gas hint: write flatUsd onto gas leg when possible  
29. Slippage legs: show effective bps total on face  
30. Export corridor JSON (beside save name)

## 31–40 · Watcher / Explorer / Coins

31. Watcher: HEX T-share face (if globals share rate cheap)  
32. Watcher: optional hide zero balances toggle  
33. Watcher: portfolio attach remembers last venue  
34. Watcher CSV: include HEX stake summary row  
35. Explorer node: recent blocks polite (1 eth_blockNumber coalesce)  
36. Coins: kill stale proto if RPC fails (don’t leave old T-share)  
37. Coins USDC circ: format compact (M/B)  
38. Watcher override address validates checksum warn  
39. Watcher: pause prices when tab hidden (already interval — verify quotes)  
40. Scan link opens Blockscout token page for non-zero rows (optional)

## 41–50 · Trade / DEX / LP

41. PulseX quote: show gateQuote cooldown on button  
42. Piteas: same cooldown UX  
43. 9mm: Recheck shows last quote age  
44. PulseX LP: pool TVL refresh uses polite (already) — face “stale” >2m  
45. Trade node venue switch clears foreign lastQuote  
46. lastQuote: include venue id for Fee Map pull filter  
47. PulseX: native vs ERC-20 path badge already — add gas estimate age  
48. NineMm vs PulseX compare strip on Route Opt when both stamped  
49. LP clear-sign: show token symbol in preview labels  
50. Trade: flip tokens keeps slippage; clears quote (verify)

## 51–60 · Entries / bridges / ramps

51. ChangeNOW: show cached limits TTL age  
52. Rubic compare strip: hide outbound Pulse→ETH until routes exist (note)  
53. Liberty: hide WETH outbound preset (API 400) — keep USDC  
54. PulseSwap face: IGP quote + “delivery = explorer” note  
55. Coast: stay door; face kill_if if CST still unpinned  
56. RampNow / SimpleSwap / Coinbase: one shared “door pack only” hint component  
57. Bridge getFee: PLS default + USDC already — add HEX if feeMap exposes  
58. ProveX on-chain: publishOnChainReality on success  
59. OmniBridge: mapLimit already — face which direction quoted  
60. Entry door shared node: don’t duplicate packs when two doors open

### Bot F results (51–60) · 2026-11-28

| # | status | files |
|---|--------|-------|
| 51 | done | `ui/ChangeNowQuotePanel.tsx` |
| 52 | done | `ui/RubicQuotePanel.tsx` · `chain/rubic.ts` |
| 53 | done | `ui/LibertyQuotePanel.tsx` · `chain/liberty.ts` |
| 54 | done | `ui/HyperlaneIgpPanel.tsx` · `EntryDoorNode.tsx` |
| 55 | done | `CoastNode.tsx` · `chain/coast.ts` |
| 56 | done | `ui/DoorPackOnlyHint.tsx` · `EntryDoorNode.tsx` · `OnrampNode.tsx` |
| 57 | done | `chain/omnibridgeFees.ts` · `ui/BridgeOnChainFeePanel.tsx` |
| 58 | skip | already `publishOnChainReality` in `ProveXOnChainFeePanel.tsx` |
| 59 | done | `ui/BridgeOnChainFeePanel.tsx` |
| 60 | skip | per-venue `hopId` already unique — no shared pack dup |

## 61–70 · Hardware / Suite / Lab

61. Suite probe: last-ok timestamp on face  
62. Bridge probe row: plain error if :21325 down  
63. Wallet unreachable banner: link “open Suite” deep-link if any  
64. plainConnectError: cover cancel / device busy  
65. Lab HD Anvil #0: warn chainId ≠ 369 when quoting main RPC  
66. Perch ?address= : also pass rpc hint query if Perch supports  
67. Clear-sign footer always Lab vs device (audit Piteas/PulseX/LP)  
68. HARDWARE-HONEST.md: add LP preview rule  
69. Derivation path shown truncated on Wallet face  
70. No auto-start Anvil — Copy lab script already; add “paste into PowerShell” hint

## 71–80 · UX / shelf / canvas

71. After fitView-on-add: optional select/focus new node  
72. Blank node: double-click rename  
73. Shelf: keyboard j/k move highlight (Wave 100 skipped — thin)  
74. on-map filter: count in chip  
75. live vs door details: collapse remembered in sessionStorage  
76. Minimap: click pans to node (if RF supports)  
77. Corridor edge label: hide when zoomed out  
78. Module shelf grid denser on wide (ui-real-estate)  
79. Topbar: hide Export/Import behind “Desk…” details to free width  
80. BootError: “Copy” already — add “Reload desk”

## 81–90 · Persist / smoke / hygiene

81. Persist: strip huge lastQuote blobs if >N KB (keep wei + at)  
82. Import: reject wrong chainId with plain English  
83. Reset to core: confirm dialog  
84. Save desk: flash “saved” 1s on strip  
85. smoke: PulseX quoteExactIn + 9mm quoter  
86. smoke: Watcher Blockscout soft path  
87. hygiene: allowlist `src/styles/*.css` from >500 warn or split flow-nodes further  
88. Delete `src/styles/cascade/` when operator OK  
89. CONTRIBUTING: WAVE-200 pointer  
90. `npm run lint` CI-ish script `check` = typecheck+lint+hygiene

## 91–100 · Protocol / stretch (skip OK)

91. HEX globals on Watcher face (share rate) — thin  
92. PulseX factory dig: show pair address on Coins HEX line  
93. Liquid Loans: MCP-only note on shelf if added  
94. PhiAT: door deep-link only  
95. Validator: skip  
96. Omnibridge deposit watch: skip  
97. INC subgraph: skip  
98. Coast CST: skip until contract pinned  
99. TokensExpress: stay down  
100. File WAVE-200 results table in this doc when bots return

## Bot slice map

| Bot | Items |
|-----|-------|
| A | 1–10 honesty |
| B | 11–20 polite |
| C | 21–30 fee/route |
| D | 31–40 watcher/coins |
| E | 41–50 trade/LP |
| F | 51–60 entries |
| G | 61–70 hardware |
| H | 71–80 UX |
| I | 81–90 persist/hygiene |
| J | 91–100 protocol (skip freely) |

## Results stub (bots fill)

**Counts (placeholder):** done _ · skip _ · blocked _ — other bots: update when your slice returns.  
**Bot J (91–100):** done 5 · skip 5 · blocked 0

| # | Status | Files / note |
|---|--------|--------------|
| 1–10 | _ | Bot A |
| 11–20 | _ | Bot B |
| 21–30 | _ | Bot C |
| 31–40 | _ | Bot D |
| 41–50 | _ | Bot E |
| 51–60 | _ | Bot F |
| 61–70 | _ | Bot G |
| 71–80 | _ | Bot H |
| 81–90 | _ | Bot I |
| 91 | done | `WalletWatchPanel.tsx` · `WalletWatchHex.tsx` — HEX T-share via `fetchHexGlobalFace` (coalesce) |
| 92 | done | `CoinsNode.tsx` — HEX line + PulseX v2 pair from `digTopCoreWplsPair` |
| 93 | skip | no Liquid Loans desk module · `lab/LIQUID-LOANS.md` MCP-only |
| 94 | done | `lab/PHIAT.md` · door deep-link only · no shelf invent |
| 95 | skip | Validator — no pinned oracle |
| 96 | skip | Omnibridge deposit watch — too heavy |
| 97 | skip | INC subgraph — none free on desk |
| 98 | skip | Coast CST until contract pinned |
| 99 | done | TokensExpress stays `down` (`reality.ts` · BACKLOG-PRUNE) |
| 100 | done | this results stub section |
