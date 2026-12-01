# WAVE 500 — next 200 (desk ship)

**When:** 2026-11-28 · after Wave 400 in-flight + shelf/canvas overlap fix  
**Done means:** `npm run typecheck` green + wired slice (`desk-ship.mdc`)  
**Kill list:** `BACKLOG-PRUNE.md` · cascade already deleted · no Origin · no mainnet nag  
**Race rule:** one bot owns `App.tsx` · finish incomplete Wave-400 wires before inventing new chrome

## 1–20 · Finish races / giants

1. Stabilize any TS6133 unused left by Wave 400 mid-wires (wire or delete — no orphans)
2. FeeMapInboundList: `hint: string | null` already — ensure empty state copy clear
3. WalletWatchPanel: finish Controls/Status extract; panel &lt;500 lines
4. FeeMapPanel: finish CorridorChrome/InboundList; panel &lt;450 lines
5. PiteasQuotePanel: extract QuoteFace if still &gt;400
6. PulseXLpPanel: extract pool strip if still &gt;400
7. App.tsx: wire or remove `shelfDeskFocusId` completely (no half-state)
8. Rubic: compare-row stamp → feeHop (finish if unused callback)
9. PulseX: lastQuoteAge on QuoteFace (finish prop if orphan)
10. Suite: Bridge last-ok + Reprobe wait already — regression smoke
11. DeskReach: clear overlays + overlay count on face (finish Wave 400 I)
12. Fee Map corridor import JSON confirm (finish if half-landed)
13. Fee Map amountIn debounce persist (finish if half-landed)
14. hygiene-check: FeeMap/Watcher no longer warn &gt;500
15. CONTRIBUTING → WAVE-500 pointer
16. `npm run check` green after Bot A lands
17. Dead cascade refs scrub (scripts/docs)
18. RouteOpt inline styles → fees.css (if still inline)
19. livePull venueId miss note in pull hint
20. fromDesk zero stamps → “nothing live on desk”

## 21–40 · Fee Map / Route Opt / corridor

21. Cheapest inbound CSS strong (best border already — unify class in fees.css)
22. Pull stamp flash 1.5s strip
23. LiveStamp side-by-side notionals
24. Gas hint skip if flatUsd present
25. Corridor delete confirm when named
26. Corridor rename
27. Hop drag reorder (thin; skip if RF pain)
28. Route Opt empty compare: “stamp PulseX + 9mm”
29. deskQuoteScan script assert liberty↔rubic shape
30. Fee Map slip total already — show in strip when 0 hops too
31. Export includes planning token decimals
32. Import rejects non-corridor JSON plain English
33. Pull B alt venue remembered in session
34. Rank winner highlight on Route Opt face
35. Corridor notes field (1 line)
36. Fee Map hop collapse remember open state session
37. Inbound hide venues with stale quote &gt;10m
38. Route Opt amount wei ↔ human toggle
39. Gas live enrich shows PLS USD source
40. Fee Map meta row denser grid on wide

## 41–60 · Watcher / Coins / Explorer

41. HEX T-share one-liner on main Watcher strip
42. PLS row → Blockscout address link
43. CSV header comment Lab|Trezor|override
44. Refresh-all polite gate + wait sec
45. Coins proto fail → retry chip
46. Explorer N=3 recent blocks soft (or skip if heavy)
47. Explorer stale threshold pulse once
48. Hide-zero remember sessionStorage
49. Watcher price pause when hidden — verify
50. USDC title truncate mid if long
51. Watcher override clear button
52. Stake CSV row when empty stakes → omit (not blank row)
53. Token transfer face: open tx on scan
54. Balances grid fill width (ui-real-estate)
55. Watcher status: distinguish RPC down vs scan blip vs empty
56. Coins select remembers last id session
57. Explorer copy block number button
58. Watcher portfolio venue chip on face
59. HEX share age already — show locked HEX if cheap
60. walletWatchCsv fixture script thin

## 61–80 · Trade / DEX / LP

61. PulseX quote age on face parity 9mm
62. Venue switch clears foreign lastQuote audit all three
63. Piteas Quote button wait label
64. LP formatAgeLabel shared
65. ClearSign Lab vs device audit remaining
66. TradeSwapInputs owns amounts only
67. 9mm LP hint “not PulseX reserves”
68. FeeStripHint CTAs intact after App/DeskStrip churn
69. PulseX native vs ERC-20 badge still true
70. Flip keeps slippage clears quote — regression
71. LP stale warn clears on refresh success
72. Piteas extract sign actions module
73. nineMm Recheck disabled in gate
74. Gas estimate age on PulseX face
75. Trade node law line Lab vs Connect
76. Route Opt vs Trade stamp venueId consistency
77. LP TokenSelect keyboardable
78. PulseX error plain (no viem dump)
79. Prepare swap preview shows router address short
80. after sign cancel → preview (regression)

## 81–100 · Entries / bridges / doors

81. OmniBridge face 2-line compact
82. ProveX Recheck wait visible
83. Liberty no WETH preset leftover
84. ChangeNOW disable Quote below min
85. Rubic click-stamp provider (if not done)
86. DoorPackOnlyHint Kraken/stragglers
87. Two same-venue doors → face warn
88. Hyperlane POLITE_DEBUG cache age
89. Coast kill_if only — no CST invent
90. Bridge direction flip clears lastOnChainFee
91. OmniBridge planning token from Fee Map decimals
92. ProveX shelf promote line stays honest
93. ChangeNOW limits age title
94. Rubic outbound Pulse→ETH stay hidden note
95. Entry door packs unique hopIds
96. PulseSwap delivery=explorer note
97. Bridge getFee in/out labels
98. Liberty USDC smoke title
99. Onramp manual pack validate amount &gt;0 warn
100. TokensExpress stays down (assert)

## 101–120 · Hardware / Suite / Lab

101. Suite Bridge last-ok clock parity
102. Override address never claims Trezor chip
103. Connect cancel → preview all paths
104. LabRpcChainWarn on Omni/ProveX when Lab HD
105. Anvil paste hint title = script path
106. Suite Reprobe wait seconds
107. plainConnectError popup-closed wording
108. HARDWARE-HONEST ↔ CONTRIBUTING pointer
109. smoke-suite-boot Bridge soft OK
110. No Anvil spawn in scripts (grep)
111. Wallet derivation truncated middle
112. Suite site≠up demote regression
113. Bridge :21325 plain error
114. Lab chainId≠369 warn on quotes
115. Export address shows source chip
116. Warm Connect doesn’t flip shelf live falsely
117. Device busy / cancel errors covered
118. trezorsuite:// deep-link still on unreachable
119. Perch address-only (no fake rpc query)
120. Lab HD topbar chip tooltip software test

## 121–140 · UX / shelf / canvas

121. Shelf/canvas column sync regression (`--shelf-col`)
122. Shelf j/k focus ring visible
123. Blank rename Enter/Esc
124. fitView+select + shelf scroll if on-map
125. Desk… fold Save if still outside
126. BootError Reload intact
127. Minimap fee/route-opt contrast
128. Corridor labels zoom threshold note
129. Reality key default collapsed first visit
130. No full-text shelf search (BACKLOG park)
131. Shelf Collapse closes all trees
132. on-map chip count accurate
133. Wide shelf denser cards not taller
134. Topbar don’t wrap onto canvas
135. Canvas pane left == shelf right (no overlap)
136. Drop module on canvas selects it
137. Delete node keyboard Backspace confirm? skip if RF default OK
138. Multi-select edge label clutter — hide when &gt;1 selected
139. Shelf filter “live” shows only live grade
140. Workspace grid minmax(0,1fr) keeps RF from overflow

## 141–160 · Persist / smoke / hygiene

141. stripHugeLastQuote 8KB fixture script
142. Import chainId message includes 369
143. Reset confirm wording wipe canvas
144. Save flash Ctrl/Cmd+S if bound
145. smoke OmniBridge getFee soft
146. smoke ProveX protocolFee soft
147. refresh smoke-last.json
148. hygiene giants under thresholds
149. CONTRIBUTING WAVE-500
150. Document cascade deleted in HYGIENE
151. Persist strip venueId keep
152. Import version field optional warn
153. Export desk omits huge compareProviders arrays
154. smoke polite reject print
155. lint no-floating-promises on quote panels thin
156. typecheck in pre-commit doc only (no hook invent unless exists)
157. FeeMap allowlist remove when &lt;500
158. Watcher allowlist remove when &lt;500
159. scripts/finalize-styles dead refs gone
160. `npm run check` = typecheck+lint green

## 161–180 · Reality / Reach / Network / RPC

161. Reach overlay vs static diff count
162. GasStrip click-copy rpc host
163. Network last-good while recheck
164. RpcNode probing copy == LabRpcChainWarn
165. publishOnChainReality bumps shelf
166. Portfolio door vs local spot-check
167. NFT no fake counts
168. FeeStripHint empty amount CTA
169. Clear overlays button
170. TokensExpress MODULE_REALITY down assert
171. Reach host-budget wait copy
172. GasStrip POLITE_DEBUG age
173. Network politeStats DEV line
174. Desk Reach Reprobe force vs cool
175. Reality badge title eth_call reason
176. Bridge HTTP alone never live
177. ProveX live only after protocolFee ok
178. Overlay clear resets shelf grades to static
179. rpcPing sequential probing faces
180. Coins proto clear on RPC fail

## 181–200 · Protocol / stretch / docs (skip OK)

181. Liquid Loans MCP note only
182. PhiAT door note only
183. Validator skip
184. Omnibridge deposit watch skip
185. INC subgraph skip
186. Coast CST pin skip
187. TokensExpress stay down
188. SimpleSwap/RampNow/Coinbase stay door
189. nineMm no chain rewrite
190. no second polite engine
191. PLAYBOOK one-liner shelf-col sync
192. WAVE-400 results backfill if empty stubs
193. WAVE-500 results tables per bot
194. lab/HARDWARE-HONEST Piteas+LP rules present
195. Prefers existing viem/Connect — no invent wallet
196. Vite stays 127.0.0.1
197. no Origin backup offer
198. no mainnet try-it nag in UI copy
199. Desk ship carve-out still in .cursor/rules
200. File WAVE-500 day-close counts when bots return

## Bot slice map (10 × 20)

| Bot | Items | Owns |
|-----|-------|------|
| A | 1–20 | stabilize + giants — **no App unless #7 needs 3 lines** |
| B | 21–40 | Fee Map / Route Opt |
| C | 41–60 | Watcher / Coins / Explorer |
| D | 61–80 | Trade / DEX / LP |
| E | 81–100 | Entries / bridges |
| F | 101–120 | Hardware / Suite / Lab |
| G | 121–140 | UX / shelf — **App alone** |
| H | 141–160 | Persist / smoke / hygiene |
| I | 161–180 | Reality / Reach / Network |
| J | 181–200 | Protocol / docs (skip freely) |

## Results stub

**Counts:** done 16 · skip 4 · blocked 0 _(Bot J only — slices A–I pending other bots)_

| Slice | Status |
|-------|--------|
| A 1–20 | done 18 · skip 2 · blocked 0 · Bot A |
| B 21–40 | done 19 · skip 1 · blocked 0 · Bot B |
| C 41–60 | done 20 · skip 0 · blocked 0 · Bot C |
| D 61–80 | done 14 · skip 6 · blocked 0 · Bot D |
| E 81–100 | done 19 · skip 1 · blocked 0 · Bot E |
| F 101–120 | done 19 · skip 1 · blocked 0 · Bot F |
| G 121–140 | done 15 · skip 5 · blocked 0 · Bot G |
| H 141–160 | Bot H · 2026-11-28 |
| I 161–180 | done 1 · skip 19 · blocked 0 · Bot I |
| J 181–200 | done 16 · skip 4 · blocked 0 |

### Bot A · Finish races / giants 1–20 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 1 | done | Bot A extracts wired · `FeeMapHopList` · import scrub on LP/PulseX · `npm run typecheck` green |
| 2 | done | `FeeMapInboundList.tsx` + `inboundQuoteCompare.ts` — stale >10m filter · null-safe empty copy |
| 3 | done | `WalletWatchPanel.tsx` **462** · `WalletWatchControls` + `WalletWatchStatus` |
| 4 | done | `FeeMapPanel.tsx` **435** · `FeeMapCorridorChrome` + `FeeMapInboundList` |
| 5 | skip | `PiteasQuotePanel.tsx` **343** · `PiteasQuoteFace` already extracted |
| 6 | skip | `PulseXLpPanel.tsx` **421** after `PulseXLpTokenSelect.tsx` · still >400 but <500 hygiene |
| 7 | done | `App.tsx` — `shelfDeskFocusId` wired to shelf focus (verified; not edited this bot) |
| 8 | done | `RubicQuotePanel.tsx` — compare row → `stampCompareRow` / feeHop |
| 9 | done | `PulseXTradePanel.tsx` — `useDeskTradeLastQuote` → `PulseXTradeQuoteFace.lastQuoteAge` |
| 10 | skip | `TrezorSuiteNode.tsx` — Bridge last-ok + Reprobe wait (Bot F); smoke not re-run |
| 11 | done | `DeskReachPanel.tsx` — overlay Δ count + clear overlays |
| 12 | done | `FeeMapPanel.tsx` — import JSON confirm + `corridorImportFailureMessage` |
| 13 | done | `FeeMapPanel.tsx` — amountIn draft debounce 450ms · persist on blur |
| 14 | done | hygiene — FeeMap **435** · WalletWatch **462** · `hygiene-check: ok` |
| 15 | done | `CONTRIBUTING.md` → **WAVE-500** |
| 16 | skip | Bot A verifies **`npm run typecheck` green**; full `npm run check` = lint gate |
| 17 | done | cascade refs — retired script stubs · no dead imports |
| 18 | done | `RouteOptPanel.tsx` — `route-opt-alt-venue-label` in `fees.css` |
| 19 | done | `livePull.ts` — foreign `venueId` in dex pull detail → pull notes |
| 20 | done | `stampsAppliedHint` — pack-only pull → **nothing live on desk** |

| 1–20 | done 18 · skip 2 · blocked 0 | Bot A · minimal `App.tsx` touch · typecheck green |

### Bot F · Hardware / Suite / Lab 101–120 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 101 | done | `TrezorSuiteNode.tsx` — Bridge last ok · `formatProbeClock` parity with Suite |
| 102 | done | `WalletWatchControls.tsx` — override chip · not Connect / not Trezor |
| 103 | done | PulseX / Piteas / LP — `isConnectUserAbort` clears preview on cancel |
| 104 | done | `BridgeOnChainFeePanel` / `ProveXOnChainFeePanel` — `LabRpcChainWarn` |
| 105 | done | `NetworkNode.tsx` — Anvil hint · `title` = `LAB_ANVIL_SCRIPT` path |
| 106 | done | `TrezorSuiteNode.tsx` — Reprobe button `wait Ns` |
| 107 | done | `plainConnectError.ts` — popup closed + device busy / cancel |
| 108 | done | `HARDWARE-HONEST.md` ↔ `CONTRIBUTING.md` cross-pointer |
| 109 | done | `scripts/smoke-suite-boot.mjs` — bridge down soft OK (smoke run) |
| 110 | skip | grep: only `scripts/lab-fork-swap.ps1` spawns Anvil (opt-in lab) |
| 111 | done | `TrezorWalletNode.tsx` — `truncateMid` on derivation path |
| 112 | done | `trezorProbes.ts` `suiteCardFace` — site ≠ full up demote |
| 113 | done | `plainProbeFailNote` — Bridge `:21325` plain errors |
| 114 | done | `LabRpcChainWarn.tsx` on quote faces + chainId ≠ 369 |
| 115 | done | `TrezorWalletNode.tsx` — Lab / Connect source chips on export |
| 116 | done | `TrezorSuiteNode.tsx` hint — Init Connect never shelf-live |
| 117 | done | `plainConnectError.ts` — cancel + device busy covered |
| 118 | done | `TrezorWalletNode.tsx` — `trezorsuite://` on unreachable banner |
| 119 | done | `PerchNode.tsx` / `modules/perch.ts` — `?address=` only · no `?rpc=` |
| 120 | done | `DeskStrip.tsx` lab chip title · software test · not hardware |

| 101–120 | done 19 · skip 1 · blocked 0 | Bot F · no `App.tsx`; Bot F files typecheck clean |

### Bot G · UX / shelf / canvas 121–140 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 121 | done | `base.2.css` — `--shelf-col` + `.module-shelf` max-width sync regression |
| 122 | done | `shelf.css` `.kbd-focus` ring (verified; WAVE-400 #62) |
| 123 | skip | `BlankNode.tsx` Enter/Esc already wired |
| 124 | done | `ModuleShelf.tsx` — shelf tree scroll on `deskFocusModuleId` (no on-map filter gate) |
| 125 | skip | `App.tsx` Save inside **Desk…** (WAVE-400 #65) |
| 126 | skip | `BootError.tsx` Reload intact |
| 127 | skip | `minimapReality.ts` fee/route-opt `#52a878` contrast |
| 128 | done | `App.tsx` comment + zoom ≥ 0.55 threshold |
| 129 | skip | `ModuleShelf.tsx` reality key closed unless session opened |
| 130 | skip | BACKLOG park — label/id filter only; notes removed from query |
| 131 | done | `ModuleShelf.tsx` Collapse → `openGroup`/`openSub` null |
| 132 | done | `ModuleShelf.tsx` on-map chip counts `SHELF_MODULES` ∩ `onMap` |
| 133 | done | `shelf.css` wide `minmax` grids (verified) |
| 134 | done | `base.3.css` topbar `nowrap` + horizontal scroll |
| 135 | done | `base.2.css` / `base.4.css` grid column + canvas `min-width: 0` |
| 136 | done | `scheduleFitNew.ts` + `App.tsx` select after shelf add |
| 137 | skip | React Flow Backspace default — locked nodes `ensureLocked` |
| 138 | done | `App.tsx` corridor labels off when `selectedNodeCount > 1` |
| 139 | done | `ModuleShelf.tsx` `realityForModule` on live filter |
| 140 | done | `base.2.css` `minmax(0, 1fr)` workspace (verified) |

| 121–140 | done 15 · skip 5 · blocked 0 | Bot G · `npm run typecheck` — no errors in G files (other slices dirty) |

### Bot H · persist / smoke / hygiene 141–160 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 141 | done | `scripts/smoke-strip-last-quote.mjs` · 8KB + compare strip assert · wired in `hygiene-check.mjs` |
| 142 | done | `deskPersist.ts` · `importChainIdRejectReason` cites Pulse **369** |
| 143 | done | `App.tsx` reset confirm → canvas wipe wording |
| 144 | done | `App.tsx` Ctrl/Cmd+S → `saveDesk` · `DeskStrip` save flash |
| 145 | done | `smoke-live-apis.mjs` · `bridge-getFee` soft eth_call |
| 146 | done | `smoke-live-apis.mjs` · `provex-protocolFee` soft eth_call |
| 147 | skip | `lab/smoke-last.json` refreshes on `npm run smoke` (network; not run in Bot H) |
| 148 | done | FeeMap **435** · WalletWatch **462** · hygiene >500 warn clean |
| 149 | done | `CONTRIBUTING.md` → **WAVE-500** backlog pointer |
| 150 | done | `lab/HYGIENE.md` — cascade folder deleted · no restore |
| 151 | done | `deskPersist.ts` · `LAST_QUOTE_KEEP_KEYS` includes **venueId** |
| 152 | done | `deskPersist.ts` · `importDeskVersionNotice` · missing `v` → `console.warn` |
| 153 | done | `deskPersist.ts` · `stripPersistLastQuote` drops **compareProviders** on export/persist |
| 154 | done | `smoke-live-apis.mjs` prints polite **429** reject count |
| 155 | done | quote panels · `onClick={() => void run…}` convention (typed-eslint rule needs project — not added) |
| 156 | done | `CONTRIBUTING.md` — typecheck local gate; no pre-commit hook invent |
| 157 | done | FeeMap **435** lines — no panel allowlist; generic >500 warn only |
| 158 | done | WalletWatch **462** lines — no panel allowlist |
| 159 | done | `split-styles.mjs` / `finalize-styles.mjs` retired stubs · docs scrubbed |
| 160 | done | `npm run check` green after Bot H |

| 141–160 | done 19 · skip 1 · blocked 0 | Bot H · `deskPersist` + docs + 1-line App confirm |

### Bot I · Reality / Reach / Network / RPC 161–180 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 161 | skip | `DeskReachPanel.tsx` — `Δ` pill + `overlay≠static` in status (WAVE-400 #81) |
| 162 | skip | `GasStrip.tsx` — click copies rpc host |
| 163 | skip | `NetworkNode.tsx` — last-good face while reprobing |
| 164 | skip | `RpcNode.tsx` · `LabRpcChainWarn.tsx` — `probing rpc…` + shared slot title |
| 165 | skip | `publishOnChainReality` + `ModuleShelf` `subscribeReality` |
| 166 | skip | `PortfolioNode.tsx` — door vs local + `deskPls` spot-check on **ours** |
| 167 | skip | `NftNode.tsx` — door · no fake counts on face |
| 168 | skip | `FeeStripHint.tsx` — empty amount CTA |
| 169 | skip | `DeskReachPanel` + `reality.ts` `clearReachOverlays` |
| 170 | skip | `reality.ts` + `smoke-live-apis.mjs` — `entry-tokensexpress` **down** |
| 171 | skip | `DeskReachPanel` — host-budget wait vs cool-down on Reprobe |
| 172 | skip | `GasStrip.tsx` — `POLITE_DEBUG` cache age on face |
| 173 | skip | `NetworkNode.tsx` — `politeStats().hint` in DEV |
| 174 | skip | `DeskReachPanel` — `?force=1` vs polite boot probe |
| 175 | skip | `reality.ts` `realityBadgeTitle` + shelf row title |
| 176 | skip | `BridgeNode.tsx` — HTTP alone never promotes live |
| 177 | skip | `ProveXOnChainFeePanel.tsx` + `ProveXNode` shelf grade |
| 178 | skip | `clearReachOverlays` — shelf back to static (on-chain promote kept) |
| 179 | skip | `rpcPing.ts` sequential chainId+block · Network/Rpc probing faces |
| 180 | done | `CoinsNode.tsx` — proto line cleared on rpc fail · retry chip + title |

| 161–180 | done 1 · skip 19 · blocked 0 | Bot I · CoinsNode typecheck clean · repo may have TS in other slices |

### Bot J · protocol / stretch / docs 181–200 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 181 | done | `lab/LIQUID-LOANS.md` — MCP RO only · no `src/` shelf module |
| 182 | done | `lab/PHIAT.md` — door deep-link · no desk protocol invent |
| 183 | skip | Validator oracle — not pinned |
| 184 | skip | Omnibridge deposit watch — too heavy |
| 185 | skip | INC subgraph — none on desk |
| 186 | skip | Coast CST — contract not pinned (`BACKLOG-PRUNE`) |
| 187 | done | `MODULE_REALITY.entry-tokensexpress` = **down** · smoke assert in `smoke-live-apis.mjs` |
| 188 | done | `reality.ts` + `onramp.ts` — SimpleSwap / RampNow / Coinbase stay **door** |
| 189 | done | `lab/BACKLOG-PRUNE.md` — nineMm quoter path · no chain rewrite in `src/` |
| 190 | done | single `src/lib/polite.ts` — no second rate-limit engine |
| 191 | done | `ui/PLAYBOOK.md` — one-liner `--shelf-col` ↔ workspace grid sync |
| 192 | done | `lab/WAVE-400.md` results stub already backfilled (slice rows filed) |
| 193 | done | Bot J table + stub row in this doc |
| 194 | done | `lab/HARDWARE-HONEST.md` — Piteas + PulseX LP preview rules present |
| 195 | done | `@trezor/connect-web` + `viem` in `package.json` · no homemade wallet engine |
| 196 | done | `vite.config.ts` `server.host: "127.0.0.1"` · `CONTRIBUTING.md` + `HYGIENE.md` |
| 197 | done | `BACKLOG-PRUNE` Origin parked · no backup offer in desk docs |
| 198 | done | audit — no “try a live tx” UI nag · `HARDWARE-HONEST` + `desk-ship.mdc` |
| 199 | done | `pulse-sandbox/.cursor/rules/desk-ship.mdc` carve-out present |
| 200 | done | day-close counts in results stub (this section) |

| 181–200 | done 16 · skip 4 · blocked 0 | Bot J · docs only · no `App.tsx` · no TS touched |

### Bot E · Entries / bridges / doors 81–100 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 81 | done | `BridgeOnChainFeePanel.tsx` · `fees.2.css` — 2-line face (Wave 400 #41) |
| 82 | done | `ProveXOnChainFeePanel.tsx` — Recheck `…` / `wait Ns` |
| 83 | done | audit — `liberty.ts` USDC-only; no WETH preset |
| 84 | done | `ChangeNowQuotePanel.tsx` — Quote disabled when out-of-band |
| 85 | done | `RubicQuotePanel.tsx` — compare row stamps feeHop |
| 86 | done | `KrakenNode.tsx` + `DoorPackOnlyHint` stragglers |
| 87 | done | `EntryDoorNode.tsx` — duplicate `venueId` face warn |
| 88 | done | `HyperlaneIgpPanel.tsx` — POLITE_DEBUG cache age |
| 89 | skip | `CoastNode.tsx` · `COAST_CST_KILL_IF` — no CST invent |
| 90 | done | `BridgeFeePanel.tsx` — flip clears `lastOnChainFee` |
| 91 | done | `feeMapPlanningTokenFromNodes` → `BridgeOnChainFeePanel` stamps |
| 92 | done | `ProveXOnChainFeePanel` + `ProveXNode` — promote only after eth_call |
| 93 | done | `ChangeNowQuotePanel.tsx` — limits age in `title` (cached + quote-out) |
| 94 | done | `RubicQuotePanel.tsx` — Pulse→ETH hidden hint |
| 95 | done | `entries.ts` — `assertUniqueEntryHopIds` at module load |
| 96 | done | `EntryDoorNode.tsx` — `delivery=explorer` on PulseSwap meta |
| 97 | done | `BridgeOnChainFeePanel` — getFee in/out face + detail title |
| 98 | done | `LibertyNode.tsx` meta title · `smoke-live-apis.mjs` USDC smoke label |
| 99 | done | `OnrampFeePanel.tsx` — Fee Map amount > 0 warn for manual pack |
| 100 | done | `reality.ts` down · `smoke-live-apis.mjs` assert |

| 81–100 | done 19 · skip 1 · blocked 0 | Bot E · touched files clean; repo typecheck dirty on parallel slices |

### Bot C · Watcher / Coins / Explorer 41–60 · 2026-11-28

| # | Status | Where |
|---|--------|--------|
| 41 | done (prior) | `WalletWatchTshareStrip.tsx` · main strip one-liner |
| 42 | done (prior) | `WalletWatchBalances.tsx` · PLS `addressScanUrl` |
| 43 | done (prior) | `walletWatchCsv.ts` · `# source chip:` Lab\|Trezor\|override |
| 44 | done (prior) | `useWatchRefreshGate.ts` · Refresh wait label |
| 45 | done (prior) | `CoinsNode.tsx` · proto fail retry chip |
| 46 | done (prior) | `explorerRecentBlocks.ts` · N=3 |
| 47 | done (prior) | `ExplorerNode` · stale pulse once · `flow-nodes.4.css` |
| 48 | done (prior) | `walletWatchHideZero.ts` · sessionStorage |
| 49 | done (verify) | `WalletWatchPanel` · `document.hidden` pauses USD enrich |
| 50 | done (prior) | `truncateMid.ts` · USDC bridged proto face |
| 51 | done | `WalletWatchControls.tsx` · override **clear** |
| 52 | done (verify) | `walletWatchCsv.ts` · stakes row only if `stakeCount > 0` |
| 53 | done (verify) | `WalletWatchTxs.tsx` · tokentx → `explorerTxUrl` |
| 54 | done | `watch.2.css` · `ww-bals` `auto-fill` minmax grid |
| 55 | done | `WalletWatchPanel.tsx` · rpc down vs scan blip vs empty |
| 56 | done | `modules/coins.ts` · `read/writeLastCoinId` · `CoinsNode.tsx` |
| 57 | done | `ExplorerNode.tsx` · copy latest block # · `flow-nodes.4.css` |
| 58 | done | `WalletWatchNode.tsx` · `ww-venue-face-chip` |
| 59 | done | `WalletWatchTshareStrip.tsx` · locked HEX from globals (no extra call) |
| 60 | done | `scripts/smoke-wallet-watch-csv.mjs` · stake omit assert |

| 41–60 | done 20 · skip 0 · blocked 0 | Bot C · Bot C files typecheck clean · no `App.tsx` |

### Bot B · Fee Map / Route Opt 21–40 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 21 | done | `fees.css` · `FeeMapInboundList.tsx` — best chip + empty class unified |
| 22 | done (prior) | `fee-map-pull-toast` 1.5s · `FeeMapRecalcFace.tsx` |
| 23 | done (prior) | `fee-map-stamp-compare` side-by-side · `FeeMapRecalcFace.tsx` |
| 24 | done (prior) | `gasHintApply.ts` — skip gas leg when `flatUsd` set |
| 25 | done | `FeeMapPanel.tsx` — confirm before Del save |
| 26 | done | `corridorStorage.ts` `renameSavedCorridor` · `FeeMapCorridorChrome.tsx` |
| 27 | skip | hop drag reorder — React Flow cost; not this slice |
| 28 | done (prior) | `RouteOptCompareStrip.tsx` — “stamp PulseX + 9mm” |
| 29 | done | `scripts/smoke-desk-quote-compare.mts` ok |
| 30 | done | `FeeMapPanel.tsx` — slippage bps total when 0 hops |
| 31 | done | `corridorStorage.ts` `corridorExportPayload` — `amountInDecimals` root |
| 32 | done | `corridorImportFailureMessage` · import alerts plain English |
| 33 | done | `RouteOptPanel.tsx` — Pull B `altVenueId` in sessionStorage |
| 34 | done | `fees.css` `route-opt-result-card--winner` · `RouteOptRankList.tsx` |
| 35 | done | `types.ts` `corridor.notes` · `FeeMapPanel.tsx` one-line field |
| 36 | done | `FeeMapHopList.tsx` — collapse `open` remembered session |
| 37 | done | `inboundQuoteCompare.ts` — hide stamps older than 10m |
| 38 | done | `RouteOptPanel.tsx` — wei ↔ human toggle @ 18 dec |
| 39 | done | `gasHintApply.ts` `PlsUsdHint` · gas face shows PLS USD source |
| 40 | done | `fees.css` `fee-map-meta-row` dense grid on wide |

| 21–40 | done 19 · skip 1 · blocked 0 | Bot B · fee/route files clean · no `App.tsx` · repo `typecheck` may fail parallel `PiteasQuotePanel` dup attr |

### Bot D · Trade / DEX / LP 61–80 · 2026-11-28

| # | Status | Files / note |
|---|--------|--------------|
| 61 | done | `useDeskTradeLastQuote` · 9mm + Piteas `last quote` face parity PulseX |
| 62 | done | `useSyncTradeLastQuote` on PulseX / Piteas / 9mm + `TradeNode` foreign stamp |
| 63 | skip | `PiteasQuoteActions` — `Wait ${n}s` on Quote (gate) |
| 64 | skip | `PulseXLpPoolStrip` — `formatAgeLabel` (Wave 400 #34) |
| 65 | skip | `ClearSignTxSummary` + `addressSource` on PulseX / Piteas / LP |
| 66 | skip | `TradeSwapInputs.tsx` — swap row + amount + slippage only |
| 67 | skip | `PulseXLpPoolStrip` — 9mm not PulseX reserves |
| 68 | skip | `FeeStripHint.tsx` — Fee Map CTAs intact |
| 69 | skip | `PulseXTradeQuoteFace` / `PiteasQuoteFace` — native vs ERC-20 |
| 70 | skip | flip handlers — slippage kept · quote cleared |
| 71 | done | `PulseXLpPanel` — refresh clears error + `poolAt` → stale warn off |
| 72 | done | `PiteasQuoteActions.tsx` · wired in `PiteasQuoteSignFace` |
| 73 | skip | `TradeNode` — in-module Recheck disabled during `quoteWaitSec` |
| 74 | done | `PulseXTradeQuoteFace` — gas via `formatAgeLabel` |
| 75 | done | `NineMmQuotePanel` — Lab HD vs Connect law line |
| 76 | done | `deskQuoteScan` `venueId` on compare · `RouteOptCompareStrip` stamp row |
| 77 | done | `PulseXLpTokenSelect.tsx` — `id` + `aria-label` |
| 78 | done | `pulsex.ts` `plainPulsexQuoteError` — no viem hex dumps |
| 79 | done | `PulseXTradeQuoteFace` — Router02 short under preview |
| 80 | done | PulseX / Piteas / LP — sign cancel → `preview` (keep calldata; supersedes F#103 intent) |

| 61–80 | done 14 · skip 6 · blocked 0 | Bot D · no `App.tsx` · typecheck clean |
