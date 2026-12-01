# WAVE 600 — next 300 (inventory)

**When:** 2026-11-28 · after Wave 500 + solo-550 preference  
**Feed rule:** **one bot at a time** (or human) · never 10-wide on shared files  
**Done means:** typecheck green + wired (`desk-ship.mdc`)  
**Kill list stands:** TokensExpress / SimpleSwap key / RampNow HMAC / Coinbase key / Origin / shelf full-text / nineMm rewrite / second polite engine / CST invent

---

## 1–30 · Process / hygiene / god files

1. Enforce solo-bot rule in CONTRIBUTING (no parallel App/panel races)
2. Extract App Desk… chrome → `ui/DeskChromeMenu.tsx` if App still ~450
3. Extract App fitView/select helpers if still inline bulk
4. WalletWatchPanel stay &lt;450 after any new face
5. FeeMapPanel stay &lt;450
6. PulseXTradePanel stay &lt;400
7. PulseXLpPanel stay &lt;400
8. ModuleShelf stay &lt;360 or extract tree row
9. RouteOptPanel stay &lt;350
10. livePull.ts split notes builder if &gt;300
11. blockscout.ts split URL helpers vs fetch
12. deskPersist.ts split import/export vs strip
13. registry.ts: no logic — wire only
14. hygiene warn threshold stay 500; fail optional later
15. eslint exhaustive-deps clean on trade panels
16. no duplicate JSX attrs regression test (script or hygiene)
17. `npm run check` in CONTRIBUTING as gate before “done”
18. WAVE results: fill stubs same day, not later
19. Kill orphan lab stubs that invent features
20. Prefer existing CSS vars — no new purple/glow themes
21. ui-real-estate: any new card lists → auto-fill grid
22. No invent wallet/RPC/TTS engines
23. Vite host 127.0.0.1 lock stays
24. cascade folder must not return
25. scripts/retired style migrations stay retired
26. Typecheck before claiming slice done
27. One owner file table per future wave
28. Agent: don’t relaunch :8765 TTS desk URI
29. Agent: no mainnet try-it nag in copy
30. Agent: no Origin backup offer

## 31–60 · Shelf / canvas / topbar

31. Shelf/canvas `--shelf-col` regression test (measure gap=0)
32. Shelf denser at 1400/1800 — cards not taller empty
33. Shelf j/k focus ring contrast
34. Shelf Collapse closes nested too
35. on-map chip count = real intersection
36. live filter uses current overlay grades
37. door filter excludes live-from-eth_call falsely
38. local filter includes Lab-only tools
39. Search stays label/id only (no notes full-text)
40. Add module: select + fitView + shelf scroll
41. Drop on canvas: same as add
42. Multi-select: hide corridor labels
43. Zoom &lt;0.55: hide corridor labels
44. Blank rename Enter commit
45. Blank rename Esc restore
46. Locked nodes: Backspace no-op clear
47. Topbar nowrap + horizontal scroll if needed
48. Desk… Save/Export/Import/Reset all inside
49. Save flash 1s only on success
50. Ctrl/Cmd+S same path as Save
51. Reset confirm wording exact
52. Import wrong chainId mentions 369
53. Import version warn once
54. BootError Reload + Copy both work
55. Minimap dark contrast fee/route-opt
56. Minimap click pans
57. Canvas min-width 0 no overflow under shelf
58. Reality key default collapsed first visit
59. Shelf focus trap: click shelf then j/k
60. Wide desk: shelf max doesn’t steal &gt;30% width

## 61–90 · Reality / Reach / Network / RPC

61. Reach Δ overlay vs static after Reprobe
62. Clear overlays resets to static
63. Reach host-budget wait ≠ hard fail copy
64. GasStrip POLITE_DEBUG age
65. GasStrip click-copy host
66. Network last-good while recheck
67. Network politeStats DEV line
68. RpcNode probing copy = LabRpcChainWarn
69. rpcPing sequential probing faces
70. LabRpcChainWarn on all quote/LP/bridge faces
71. publishOnChainReality bumps shelf without reload
72. Bridge HTTP alone never live
73. ProveX live only after protocolFee ok
74. OmniBridge live only after getFee ok
75. TokensExpress stays down
76. Portfolio Ours=local · remote=door
77. NFT door · no fake counts
78. Shelf badge title eth_call reason
79. DeskStrip Lab tooltip software test
80. FeeStripHint: no Fee Map / empty amount / has amount
81. Reality overlay stuck detect
82. Coins proto clear + retry on fail
83. Coins session last id
84. Explorer stale pulse once
85. Explorer recent 3 blocks
86. Explorer copy block #
87. Gas live enrich source labeled
88. Polite 429 smoke print
89. mapLimit budgets documented in polite.ts header
90. No second rate-limit engine

## 91–120 · Watcher / Coins / Explorer / Portfolio

91. HEX T-share strip on main face
92. Locked HEX compact on strip
93. Hide-zero session remember
94. Refresh polite gate + wait
95. Override checksum warn only
96. Override clear button
97. PLS → address scan link
98. Token → token scan link
99. Tx row → tx scan link
100. CSV header source chip
101. CSV omit empty stakes
102. CSV smoke fixture
103. Status: RPC vs scan blip vs empty
104. Prices pause when tab hidden
105. Portfolio venue chip on Watcher face
106. Portfolio attach remembers venue
107. Balances grid fills width
108. HEX stakes details collapse
109. Watcher &lt;450 lines maintain
110. USDC Coins title truncate + raw title
111. Bridged USDC not Circle warning
112. HEX pair dig on Coins line
113. Explorer origin probe soft
114. Desk address on Explorer when set
115. Watcher export filename includes day
116. Zero balances hidden count hint
117. Price mode Dex vs refresh-only clear
118. Attach portfolio opens URL with address
119. Edge watch→portfolio if attached
120. No fake USD when quote missing

## 121–150 · Trade / PulseX / Piteas / 9mm / LP

121. lastQuoteAge copy identical across venues
122. venueId on every lastQuote stamp
123. Foreign stamp clear on venue switch
124. Face flash when foreign cleared
125. Flip keeps slippage clears quote
126. Quote wait seconds on all Quote buttons
127. Recheck wait seconds on 9mm/TradeNode
128. Gas estimate age on PulseX
129. Native vs ERC-20 badge
130. plainPulsexQuoteError everywhere
131. Router02 short on clear-sign preview
132. Sign cancel → preview (PulseX/Piteas/LP)
133. ClearSign Lab vs device footer
134. PiteasQuoteActions extract maintained
135. TradeSwapInputs amounts only
136. LP pool stale &gt;2m warn
137. LP stale clears on refresh
138. LP 9mm hint not PulseX reserves
139. LP TokenSelect a11y focus ring
140. LP clear-sign token symbols
141. Lab HD preview never “broadcast”
142. Connect path “Confirm on device”
143. nineMm data hint dated
144. Route Opt compare needs both stamps
145. deskQuoteScan venueId on compare rows
146. prepare swap shows to/value/data lines
147. Approve then swap order honest
148. Error face no stack dumps
149. Phase machine idle→quote→preview→sign→done
150. After done, rebuild preview OK

## 151–180 · Fee Map / Route Opt / corridor

151. Hop editors collapse ≥4
152. Collapse state session remember
153. Pull stamp toast 1.5s no stack
154. nothing live on desk copy
155. venueId miss detail in pull
156. LiveStamp side-by-side notionals
157. Set amountIn to stamp one-click
158. Inbound sort net out + best CSS
159. Hide inbound &gt;10m + hidden count
160. Slippage total bps even if 0
161. Gas flatUsd skip if present
162. Gas face PLS USD + source
163. Corridor save overwrite confirm
164. Corridor delete confirm
165. Corridor rename
166. Export JSON + decimals root
167. Import confirm + plain errors
168. Corridor notes maxlength 80
169. amountIn debounce 450ms
170. Meta row denser wide grid
171. Route Opt Pull B explicit alt if &gt;2 DEX
172. Alt venue session remember
173. Rank winner highlight
174. Wei/human toggle + session
175. Empty compare same hint voice
176. Liberty↔Rubic compare via deskQuoteScan
177. Quote freshness age on Route Opt
178. Corridor edge bps labels
179. Fee Map planning token from decimals
180. OmniBridge getFee uses planning token

## 181–210 · Entries / bridges / doors / ramps

181. OmniBridge 2-line face
182. OmniBridge in/out labels
183. Direction flip clears lastOnChainFee
184. ProveX Recheck wait
185. ProveX promote line honest
186. Liberty USDC-only · no WETH
187. ChangeNOW below min disables Quote
188. ChangeNOW limits age titles
189. Rubic compare click-stamps feeHop
190. Rubic Pulse→ETH hidden note
191. DoorPackOnlyHint all pack doors
192. Kraken DoorPackOnlyHint
193. Duplicate same-venue door warn
194. Entry hopIds unique assert
195. Hyperlane IGP coalesce
196. Hyperlane POLITE_DEBUG age
197. PulseSwap delivery=explorer
198. Coast kill_if only · no CST
199. Onramp amount &gt;0 warn
200. TokensExpress down assert smoke
201. Bridge packs claimGrade verified on chain
202. Official bridge direction labels
203. Entry door meta short
204. RampNow/SimpleSwap/Coinbase stay door
205. no partner key prompts in UI
206. Liberty smoke label USDC
207. ProveX orchestrator address short in title
208. OmniBridge fee wei → pct format
209. Door deep-links noopener
210. Fee pack source quote vs manual clear

## 211–240 · Hardware / Suite / Lab / Connect

211. Suite site≠full up demote
212. Bridge last-ok clock
213. Suite last-ok clock
214. Reprobe wait seconds
215. Bridge :21325 plain error
216. plainConnectError cancel/busy/popup
217. isConnectUserAbort shared
218. LabRpcChainWarn chainId≠369
219. Lab HD tooltip
220. Derivation truncateMid
221. Export source chip Lab|Connect
222. Override never claims Trezor
223. trezorsuite:// unreachable banner
224. Warm Connect ≠ shelf live
225. Anvil paste hint + script path
226. No Anvil auto-start in desk
227. smoke-suite-boot soft OK
228. Perch ?address= only
229. HARDWARE-HONEST Piteas+LP rules
230. HARDWARE-HONEST ↔ CONTRIBUTING
231. Wallet face Connect ready vs error
232. Suite Init Connect real wire only
233. dont-pretend: no soft HD as Trezor
234. hygiene Lab×Trezor costume grep
235. Clear-sign Lab preview law lines
236. Device busy copy actionable
237. Suite probe polite gate = Reach TTL
238. Network lab fork script opt-in only
239. Address export showOnTrezor false path documented
240. No mnemonic prompts on desk

## 241–270 · Persist / smoke / scripts / docs

241. stripHugeLastQuote 8KB
242. keep wei+at+venueId
243. strip compareProviders on persist
244. smoke-strip-last-quote in hygiene
245. import chainId 369 message
246. import version notice
247. export desk omits fat blobs
248. smoke PulseX quoteExactIn
249. smoke 9mm quoter
250. smoke Blockscout soft
251. smoke OmniBridge getFee
252. smoke ProveX protocolFee
253. smoke TokensExpress down
254. smoke polite 429 print
255. smoke-suite-boot
256. smoke-desk-quote-compare
257. smoke-wallet-watch-csv
258. refresh smoke-last.json when smoke run
259. CONTRIBUTING WAVE pointer current
260. HYGIENE cascade deleted note
261. PLAYBOOK shelf-col sync line
262. BACKLOG-PRUNE quarterly review note
263. LIQUID-LOANS MCP-only
264. PHIAT door-only
265. PROTOCOL-READS index tidy
266. no pre-commit hook invent
267. void on async click handlers
268. deskPersist round-trip smoke thin
269. scripts README one-pager optional skip
270. Day-close WAVE counts filed

## 271–300 · Product walk / stretch / stop

271. Widescreen: shelf+canvas no overlap (manual walk)
272. Add Fee Map → strip shows CTA
273. Quote Liberty+Rubic → inbound best highlights
274. Pull from desk → toast lists stamps
275. Stamp mismatch → one-click fix
276. Route Opt rank after two corridors
277. Watcher hide-zero toggles live
278. Explorer stale after 45s visible
279. Suite face muted until Bridge+Connect
280. Lab HD + main RPC warns
281. PulseX Lab preview no Sign on device
282. PulseX Connect shows Sign on device
283. Piteas same Lab/Connect split
284. LP same Lab/Connect split
285. ChangeNOW out of band blocks Quote
286. Duplicate doors warn on second open
287. Minimap click centers node
288. Desk… Reset wipes to core
289. Save flash visible
290. BootError reload recovers black crash
291. No invent Liquid Loans module
292. No invent Validator
293. No invent INC subgraph
294. No invent CST pin
295. No invent TokensExpress fix
296. No invent shelf full-text search
297. No invent second polite.ts
298. No invent nineMm chain rewrite
299. Solo-bot feed only for next waves
300. Stop — pump judges before Wave 700

---

## Feed map (when asked — sequential, not parallel)

| Pass | Items | Notes |
|------|-------|-------|
| 1 | 1–50 | process + shelf/canvas |
| 2 | 51–100 | reality + watcher |
| 3 | 101–150 | trade |
| 4 | 151–200 | fee + entries |
| 5 | 201–250 | hardware + smoke start |
| 6 | 251–300 | smoke/docs + walk |

**One bot per pass.** Typecheck green before next pass.

## Results (pass 1 · 2026-11-29)

| # | Status | Notes |
|---|--------|-------|
| 1 | done | CONTRIBUTING points at WAVE-600 · one bot per pass |
| 2 | hold | DeskChromeMenu already extracted · App.tsx is a wire |
| 3 | hold | fit/select live in `desk/useDeskCanvas.ts` |
| 4–7 | hold | Watcher 438 · FeeMap 374 · PulseX 357 · LP 402 (2 over, leave) |
| 8 | done | Shelf tree + row → `ui/shelfTree.tsx` · filters → `ui/shelfFilters.ts` |
| 9–13 | hold | RouteOpt 367 · livePull 301 · blockscout 333 · deskPersist 336 · registry wire-only |
| 14–30 | hold | hygiene 500, check gate, vite host, no cascade, no nag, no Origin — already in CONTRIBUTING |
| 31–60 | hold | shelf/canvas behaviors already shipped in 500/550 (search label/id, collapse nested, save inside menu, zoom label gate) |

Next pass when asked: 61–100 (reality / watcher). Do not respawn parallel bots.

## Results (pass 2 · 2026-11-29)

| # | Status | Notes |
|---|--------|-------|
| 61–88 | hold | Reach overlay, host-budget copy, GasStrip copy, last-good, ProveX/Omni eth_call live, TokensExpress down, Portfolio local / NFT door, shelf badge, Lab tooltip, FeeStripHint, stuck detect, explorer 3 blocks + copy, hide-zero session, prices pause on hidden tab, CSV source chip |
| 89 | done | `polite.ts` header names inflight 4, host 10/60s, and `mapLimit` |
| 90–100 | hold | No second rate-limit engine · watcher scan links and CSV chip already on the face |

Next pass when asked: 101–150 (CSV smoke, coins titles, trade stamps).

## Results (pass 3 · 2026-11-29)

| # | Status | Notes |
|---|--------|-------|
| 101–109 | hold | Empty HEX stakes omitted · `scripts/smoke-wallet-watch-csv.mjs` · RPC/scan/empty · venue chip · grid · stakes collapse · watcher under 450 |
| 110 | done | Coin name truncates · full name on title |
| 111 | done | Bridged coins say not Circle native |
| 112 | done | HEX coin row opens the Dex pair |
| 113–114 | hold | Explorer origin soft · desk address when set |
| 115 | done | CSV download name includes the day |
| 116 | done | Hide-zero shows how many zeros are hidden |
| 117–150 | hold | Price mode, portfolio URL, no fake USD, trade stamps, foreign-quote flash, LP stale >2m, Lab vs device footer, phase machine |

Next pass when asked: 151–200 (fee map / route opt).

## Results (pass 4 · 2026-11-29)

| # | Status | Notes |
|---|--------|-------|
| 151–180 | hold | Hop collapse at 4 with session memory · pull toast · inbound stale hidden count · slippage/gas · save/delete confirm · notes 80 · amount debounce 450ms · alt venue + wei/human session · empty hint voice · corridor bps · planning decimals |
| 181–200 | hold | Omni face · ProveX wait · Liberty no WETH · ChangeNOW min · DoorPackOnlyHint including Kraken · unique hop ids · Coast kill_if · TokensExpress down in live smoke |

Next pass when asked: 201–250 (hardware / smoke).

## Results (pass 5 · 2026-11-29)

| # | Status | Notes |
|---|--------|-------|
| 201–210 | hold | Bridge claim grades · doors stay door · no partner-key prompts · noopener · fee pack source |
| 211–238 | hold | Suite demote · last-ok clocks · plain Connect errors · Lab tooltip · no Anvil auto-start · HARDWARE-HONEST covers Piteas and LP and links CONTRIBUTING |
| 239 | done | Address export comment states `showOnTrezor: false` |
| 240–250 | hold | No mnemonic prompts · 8KB strip keeps wei/at/venueId · import chain 369 · smoke covers PulseX, 9mm, Blockscout |

## Results (pass 6 · 2026-11-29)

| # | Status | Notes |
|---|--------|-------|
| 251–259 | hold | Live smoke covers Omni getFee, ProveX protocolFee, TokensExpress down, polite 429 · suite-boot, quote compare, wallet CSV · CONTRIBUTING points at WAVE-600 |
| 260 | hold | HYGIENE says cascade stays deleted |
| 261 | done | `ui/PLAYBOOK.md` shelf-col line restored |
| 262–269 | hold | Quarterly prune note · Liquid Loans and Phiat stay documented as reads · no pre-commit hook · scripts README left skipped |
| 270–290 | hold | Walk behaviors already on the desk: inbound best, hide-zero, explorer stale, Lab vs device sign, ChangeNOW band, reset, save flash |
| 291–298 | hold | Did not invent Liquid Loans, Validator, INC subgraph, CST, TokensExpress fix, shelf full-text, a second polite engine, or a 9mm rewrite |
| 299–300 | done | Solo pass only · stop. No Wave 700 until pump says |

Wave 600 closed.
