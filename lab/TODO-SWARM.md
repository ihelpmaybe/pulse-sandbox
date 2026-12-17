# Pulse Sandbox — swarm TODO (20 explorers)

> **Agents:** do **not** pick work from this table. Queue = `lab/starters/` (see that README). This file is mint source for `scripts/mint-starters.ps1` → `lab/starters/swarm/`.

**Status:** all 20 explorers consolidated (headers cleaned).
**Parent:** TODO-LIBRARY.md · LIBRARY-SUBJECTS.md · ROI-PLAN.md

Do not merge into vault board. Upload with Sandbox GitHub later.

---

## Swarm 01 · Network & mini RPC

- [x] Align `RpcEndpoint.face` labels in `src/modules/rpc-endpoints.ts` so every HTTP row has `network` | `lite` | `both` (no silent `undefined` faces)
- [x] Document WSS-only entries in `PULSE_RPC_ENDPOINTS` as display-only in `lab/README.md` or `lab/POLITE-APIS.md` (never POST via proxy)
- [x] Add unit smoke for `networkHttpRpcs()` — Lite hosted (`face: "lite"`) must not appear in Network picker merge in `desk-chains.ts`
- [x] Add unit smoke for `rpcFailoverCandidates()` — never rotates from public into `LITE_RPC_HOSTED` or `LOCAL_RPC_URL` unless active is local
- [x] Wire `pingHttpRpcWithFailover()` into `src/ui/RpcCorner.tsx` when active endpoint is down (cap `FAILOVER_MAX` at 3)
- [x] Show failover hint in `RpcCorner` when a backup URL was auto-selected (`rpcPing.ts` `failover` flag)
- [x] `RpcCorner` paste box: validate via `rpcProxyAllowed()` client-side message before `setRpcUrl` (mirror `src/lib/rpcUrlPolicy.ts`)
- [x] Mark Anvil lab row in `RpcCorner` dropdown when `isLocalRpc(selected)` — distinct from public hosts
- [x] Hide or tag `face: "lite"` Project Pi URL in corner select (Lite node owns hosted spare)
- [x] Reconcile duplicate `makePulseRpcNode` exports in `NetworkNode.tsx` vs `RpcNode.tsx` — one canonical factory
- [x] Register or delete orphan `src/RpcNode.tsx` — not in `nodeTypes.ts` / `registryShelf.ts` today
- [x] If keeping `RpcNode`: replace `Promise.all` probe fan-out with `mapLimit` from `polite.ts` (respect host budget)
- [x] If keeping `RpcNode`: filter probe list to `networkHttpRpcs()` + ETH pack, not full `PULSE_RPC_ENDPOINTS` WSS rows
- [x] `LiteRpcPanel`: one-line link to `scripts/lab-fork-swap.ps1` + `-KeepAnvil` from `LAB_ANVIL_SCRIPT` constant
- [x] `LiteRpcPanel`: show honest “:8545 = Anvil **or** your Lite box — desk never auto-starts” when local probe fails
- [x] `LiteRpcPanel`: arm Pulse only when `pingHttpRpc` returns chainId 369 (block arm on wrong chainId)
- [x] Persist `LiteRpcNodeData.mode` through `deskPersist.ts` alongside `rpcUrl`
- [x] Shelf card `registryShelf.ts` lite-rpc: surface `mode` + last probe line on collapsed face
- [x] `tidyDeskLayout.ts`: keep Lite RPC near Network on spawn; document z-order in comment
- [x] `flow-nodes.4.css`: compact grid breakpoint when panel width &lt; 600px (two cards stack without empty strip)

**vite-rpc-proxy / portable parity**

- [x] Port full `/desk-reach` probe loop from `vite-rpc-proxy.ts` into `scripts/serve-desk.ps1` (or shared `.mjs` both call)
- [x] Remove portable stub JSON error on zip `/desk-reach` — match Vite `DESK_REACH_TARGETS` fan-out
- [x] Share `REACH_TTL_MS` / `REACH_CONCURRENCY` constants — import `POLITE.reachTtlMs` / `reachConcurrency` or single `deskReachConfig.ts`
- [x] Port `/hyperlane-igp-quote` handler to `serve-desk.ps1` (currently 501 in portable pack)
- [x] Audit `walk-audit.mjs` P0/P1 zip-missing routes after port; clear `fixer-queue.json` items for shipped routes
- [x] `scripts/desk-pack.mjs`: run `npm run desk:allow` on every pack so `rpc-allow-hosts.json` matches `emit-rpc-allow-hosts.mts`
- [x] Hygiene check: diff Vite `RPC_ALLOW_HOSTS` build vs packed `rpc-allow-hosts.json` host count (fail on drift &gt; N)
- [x] `serve-desk.ps1` `Test-RpcUrlAllowed`: document parity with `rpcUrlPolicy.ts` in file header (metadata block, https-only public http)

**rpcUrlPolicy**

- [x] Add `scripts/rpc-url-policy.test.mts` — blocked metadata hosts, credentialed URLs, LAN http allow, catalog host allow
- [x] Export `isLanOrLocal` from `rpcUrlPolicy.ts` for tests (or test via `rpcProxyAllowed` only)
- [x] Log 403 reason string from Vite `/rpc-proxy` body matches PowerShell `Invoke-RpcProxy` for same bad URL

**polite.ts / rpcCall.ts**

- [x] Route `src/lib/pulseHomeChain.ts` through `rpcCall()` + desk `rpcUrl` (remove hardcoded publicnode direct `fetch`)
- [x] Grep audit: replace stray public RPC `fetch` in chain modules with `rpcCall` / `politeFetch` (`bubbleFeed.ts`, `tapeFeed.ts` where on-chain)
- [x] `rpcCall` fallback direct `post(rpcUrl)` when proxy 404 — document when portable pack has no proxy in `lab/POLITE-APIS.md`
- [x] DEV-only `politeStats().hint` on `GasStrip` when `POLITE_DEBUG=1` (pattern from `DeskReachPanel`)
- [x] Network-adjacent: optional DEV line on `RpcCorner` after user ping (`user: true` path)
- [x] `scripts/smoke-live-apis.mjs`: assert `politeRejects` printed when host budget trips during smoke
- [x] Document inflight 4 + 10/60s host window in `CONTRIBUTING.md` one-liner pointing at `polite.ts` header

**Anvil lab**

- [x] `RpcCorner` + `LabRpcChainWarn`: when `isLocalRpc` and probe fails, link copy for `npm run smoke:anvil-clearsign` prereq
- [x] `LabRpcChainWarn`: distinguish Lite box on :8545 vs Anvil fork (same URL — copy says “start Lite compose **or** `lab-fork-swap.ps1`”)
- [x] `smoke-wallet-matrix.mjs`: document expected anvil probe when Foundry absent (skip not fail)
- [x] `anvilSimBroadcast.ts`: align error copy with `confirmCopy.ts` Anvil footer strings
- [x] `DeskSignerMenu` Anvil #0: disable when RPC not local (already partial) — unit test `canAnvilSimBroadcast` gates in `smoke-desk-spine.mts`

**Desk Reach**

- [x] Add Reach row for `DEFAULT_RPC_URL` host alias if distinct from `rpc-publicnode` id in `deskReachTargets.ts`
- [x] Map `local-rpc` Reach ok → shelf badge for Lite RPC module in `reality.ts` `DESK_REACH_PROBE_TO_MODULE`
- [x] `DeskReachPanel` portable mode: show explicit “full board needs Vite dev” when `j.error` stub from zip
- [x] Persist last Reach snapshot read path in panel footer (`lab/desk-reach-raw.json` timestamp)
- [x] `subscribeReality` overlay: when `rpc-publicnode` down, bump Network/RpcCorner degraded state (HTTP ≠ live but pipe dead is actionable)
- [x] Probe `lite-rpc-hosted` Reach row independently of user selecting hosted in Lite panel
- [x] Add `?force=1` tooltip on Reprobe matching `lab/DESK-REACH.md` polite cooldown wording

**Equal pipes / multi-chain**

- [x] `deskChainRpcHosts()` in vite proxy: verify custom `RpcCorner` https paste host gets allowlisted after viem catalog rebuild — test with obscure chain id
- [x] `EthNetworkNode` / ETH picker: same probe pattern as Pulse `RpcCorner` (shared small `useRpcHealth` hook?)
- [x] `armDeskChain.ts`: on RPC switch, invalidate `rpcCall` coalesce keys for old host (document or `bypassCache` burst)
- [x] `modules/ethereum-rpc-endpoints.ts`: keep `RPC_ALLOW_HOSTS` merge in sync with `rpc-endpoints.ts` comment contract

**Smoke / CI**

- [x] `smoke-desk-spine.mts`: add `rpcProxyAllowed` negative case URL in comment block for manual curl
- [x] `montecarlo-footguns.mts`: add case public RPC + `canAnvilSimBroadcast` false (already partial — assert message string)
- [x] `walk-audit.mjs`: flag if `RpcNode.tsx` probes all endpoints on mount without `allowNow` gate
- [x] Add `npm run smoke:rpc-pack` script: `emit-rpc-allow-hosts` + curl local Vite `/rpc-proxy` POST smoke (optional Foundry skip)

_Explorer: [64d8f844](64d8f844-b1f8-4f17-9c4c-f2eab525d561)_

---

## Swarm 02 · Keys & clear-sign

- [x] `TrezorWalletNode.tsx` + `DeskSignerMenu.tsx` — `exportAddressFromGesture(0)` hardcoded; no account index / alternate `m/44'/60'/0'/0/n` picker
- [x] `suiteConnect.ts` — `ethAddressPath` exists but nothing in UI passes non-zero `accountIndex` into `signAndBroadcastLegacy`
- [x] `TrezorWalletNode.tsx` — `Get address` disabled when `need-suite` banner even though `warmSuiteModule` could fall through to Suite Web popup
- [x] `TrezorHopNode.tsx` `TrezorFromFace` — requires `isSuiteConnectInited()` only; unlike wallet node does not call `warmSuiteModule` before export
- [x] `TrezorHopNode.tsx` `TrezorFromFace` — no Lab/Browser source chips when desk `addressSource` is `lab` or `injected`
- [x] `TrezorWalletNode.tsx` — device chrome shows `TREZOR_WALLET.law` (“keys stay on device”) while `lab-chip` can be on same screen; clarify when desk signer is Practice money
- [x] `DeskSignerMenu.tsx` — connected state is disconnect-only; no `ReceiveQrFace` for phone→CEX→desk receive (only `TrezorWalletNode` has QR)
- [x] `ReceiveQrFace.tsx` — mounted only from `TrezorWalletNode`; `walk-audit.mjs` still wants signer-bar receive path
- [x] `TrezorHopNode.tsx` `ReceiveAddressFace` — paste address + kind probe; no `splitAddrForVerify` middle row and no QR for receive-card address
- [x] `ReceiveQrFace.tsx` — QR payload is checksum address only (no `ethereum:` / chainId); wrong-network phone send risk called out in copy but not encoded
- [x] `ReceiveQrFace.tsx` — `onCopy` no-ops when `splitAddrForVerify` returns null; no error when checksum invalid
- [x] `base.4.css` `.trezor-receive-qr img` — white QR tile (`background: #fff`); audit against `no-white-screens` on wide trezor panel
- [x] `suiteConnect.ts` — `probeSuiteDesktop` WS timeout 800ms; may false-flag `need-suite` on slow Suite boot
- [x] `TrezorSuiteNode.tsx` — polite `reachMinClientMs` gate on reprobe; `TrezorWalletNode` `Recheck` bypasses same gate (inconsistent health story)
- [x] `suiteConnect.ts` — `resetSuiteConnect` / `TrezorConnect.dispose` never called from `DeskSignerMenu` disconnect or Suite module teardown
- [x] `plainConnectError.ts` — `isConnectUserAbort` exported but unused; signing cancel should clear preview via abort detector
- [x] `signEthereumTx.ts` — legacy tx only (`gasPrice` + `ethereumSignTransaction`); no EIP-1559 path when node returns base fee market
- [x] `signEthereumTx.ts` — `gatherFees` applies +20% gas limit buffer; `anvilSimBroadcast.ts` sends with `gasPrice: undefined` (lab vs device fee behavior diverges)
- [x] `signDeskTx.ts` — router is three-way (trezor / injected / lab); no shared metric/logging for which path broadcast
- [x] `anvilSimBroadcast.ts` — gated to `ANVIL_ACCOUNT_0` only; pasted Lab HD addresses always preview-only even on `:8545`
- [x] `confirmCopy.ts` vs `lab/HARDWARE-HONEST.md` — Lab footer wording drift (“preview only · no broadcast” doc vs `clearSignFooter` Pulse/Anvil split)
- [x] `ClearSignTxSummary.tsx` — panels using only `addressSource` miss `deskBroadcastHint` Anvil sim line that `footer={flow.hint}` panels get (`WalletActionsPanel`, `WalletSendNode`, etc.)
- [x] `PulseXTradeQuoteFace.tsx` / `NineMmSwapFace.tsx` / `PiteasQuoteSignFace.tsx` — `ClearSignTxSummary` without `footer={flow.hint}` or `deskBroadcastHint`
- [x] `HexStakePanel.tsx` — custom preview/sign loop + `deskBroadcastHint`; not `useClearSignFlow` (duplicate phase/error handling vs kit)
- [x] `chain/actions/walletBasics.ts` `prepareApproveErc20` — step has no `payTo: spender`; spender invisible on clear-sign face
- [x] `WalletActionsPanel.tsx` approve mode — spender input has no `splitAddrForVerify` / poison hints (send mode has them)
- [x] `ClearSignTxSummary.tsx` — ERC-20 transfer labels `to` as “Contract”; relies on `payTo` for human recipient (OK for send, not for approve)
- [x] `ClearSignTxSummary.tsx` — shows selector + byte length only; no decoded approve amount/spender for standard `approve` calldata
- [x] `clearSignFlow.ts` — multi-step `confirm` pushes partial `txHashes` on mid-loop failure; UI shows truncated hashes without which step failed
- [x] `clearSignFlow.ts` — `rememberTrustedDest` on `payTo`/plain send only; approve paths without `payTo` never remember spender
- [x] `WalletSendNode.tsx` — `useClearSignFlow` signs desk `address`; `TxRiskStrip` / meta use `fromBag.address` from hop node without equality guard
- [x] `WalletSendNode.tsx` — confirm enabled when desk has signer even if hop “from” address empty or mismatched
- [x] `TrezorHopNode.tsx` — `useEffect` copies desk trezor address into hop data; hop manual state can desync from desk after reconnect
- [x] `signInjected.ts` — account mismatch check vs desk `from`; no pre-flight that injected chain matches `tx.chainId` beyond `ensureInjectedChain`
- [x] `DeskContext.tsx` — `setAddress(addr, derivationPath)` sets `trezor` for any non-lab/injected string; typos in path still mark Connect source
- [x] `useDeskCanvasPersistEffects.ts` — reload restores `lab`/`injected`/`trezor` but not rebound EIP-6963 provider (walk-audit P1 injected persistence)
- [x] `WalletActionsPanel.tsx` — Wrap tab gated `isPulseHome`; no cue when Ethereum home user expects WPLS unwrap
- [x] `WalletWatchPanel.tsx` embeds `WalletActionsPanel` — watch context has send/approve clear-sign but no receive QR for watched address
- [x] `exportAddressFromGesture` — `showOnTrezor: false` documented in comment only; no desk toggle for on-device address verify
- [x] `scripts/smoke-wallet-matrix.mjs` — static string checks only; no live `signAndBroadcastLegacy` / Connect integration smoke
- [x] `TrezorWalletNode.tsx` receive copy — Lab source still offers QR with “Prefer Trezor Get address”; tighten Lab HD honesty on receive UX
- [x] `suiteConnect.ts` — `ensureSuiteConnect` manifest `email: pulse-sandbox@localhost` fixed; document Suite allowlist expectation for operators
- [x] `ValidatorDepositFold.tsx` + other `footer={flow.hint}` panels — audit that `canBroadcast` disabled state shows `flow.hint` not just `clearSignFooter` when Lab on Anvil
- [x] `modules/hardware.ts` — `TREZOR_WALLET.signingSpine` string not surfaced on clear-sign footer (only `confirmCopy` trezor line)
- [x] Mobile ~390px (`lab/TODO-LIBRARY.md` G7) — no responsive rules on `.trezor-receive-qr` / `.clear-sign-preview` in `flow-nodes.3.css` for narrow node width
- [x] `PulseXLpAddPlsSection.tsx` / `PulseXLpRemoveSection.tsx` — use `addressSource` on summary; confirm `deskCanBroadcast` gate matches LP law in `HARDWARE-HONEST.md`
- [x] `WalletSendNode.tsx` — vault/contract receive blocked (`receiveNeedsExtraContext`) but clear-sign preview can still arm for EOA; document deposit-path gap on module law line

_Explorer: [ebd7670a](ebd7670a-2884-434a-bb45-1ba1847221e8)_

---

## Swarm 03 · Trade DEX LP

- [x] Walk PulseXTradePanel exact-in: quote → preview → sign; `usePulseXTradeSign.ts` calldata matches `prepareExactInSwap`
- [x] Walk PulseX exact-out toggle (`TradeSwapInputs`); clear-sign sells the quoted in-amount (`pulsexExactOut.ts`)
- [x] Fee-on-transfer checkbox routes `swapExactTokensForTokensSupportingFeeOnTransferTokens` (`prepareExactInSwap`)
- [x] Slippage face shows coin loss at bps, not percent alone (`PulseXTradeQuoteFace.tsx`)
- [x] Stale quote gate: amount/coin change clears quote; sign blocked via `useQuoteGate("pulsex")`
- [x] Failed quote lines: no route / no liquidity / RPC (`quoteExactIn` errors surfaced in panel)
- [x] Minimum received on sign equals last quote or forces re-quote (`README` sittings 42)
- [x] PulseX V2 only on desk; no V1 router label bleed (`pulsexRouterAbi` / face copy)
- [x] `registerDeskQuote` + `lastQuote.venueId: "pulsex"` stamps Fee Map row only for PulseX
- [x] Quotes blocked when desk chain ≠ 369 (`LabRpcChainWarn` / gate before quote)
- [x] Extract slice from `PulseXTradePanel.tsx` (~357 lines) before walk-audit god-file band
- [x] NineMm V2 vs V3 label on face matches signed route (`NineMmSwapFace.tsx` router label)
- [ ] NineMm exact-out V2 quote path mirrors PulseX direction rule (`NineMmQuotePanel.tsx`)
- [x] V3 swap clear-sign uses `NINE_MM_V3_SWAP_ROUTER` when preview says V3
- [x] V3 LP fold: mint/increase/decrease/collect plans from `NineMmV3LpFold.tsx` (NPM ticks honest)
- [x] V3 positions read lists NFT tokenIds for paste into LP fold (`NineMmV3PositionsFold.tsx`)
- [x] 9mm LP limits stay external door; face says “LP external” (`NineMmDeskExtras.tsx`)
- [x] `lastQuote.venueId: "9mm"` does not stamp PulseX/Piteas Fee Map rows
- [x] Piteas `protocols` joined into `routeHint` — one-hop vs multi-hop visually distinct (`PiteasQuoteFace.tsx`)
- [x] Piteas remembers `prepared.router` until next quote (`PiteasQuotePanel.tsx` sitting 3)
- [x] Piteas clear-sign min-out matches quoted `amountOut`; stale quote age on sign (`PiteasQuoteSignFace.tsx`)
- [x] Piteas timeout / no-route / bad-pair are separate error strings (`raceMs` 15s quote)
- [x] Rubic preset ETH/Base USDC → Pulse USDC live via `/rubic-quote` (`chain/rubic.ts` + vite + `serve-desk.ps1`)
- [x] Rubic compare rows stamp provider onto fee hop (click/`Enter`) (`RubicQuotePanel.tsx`)
- [x] No Pulse→ETH Rubic preset until API returns routes (`RUBIC-BREAK.md` — keep hidden)
- [x] Rubic card stays quote-only; no broadcast button; site open for execution
- [x] Exported desk drops Rubic compare rows; re-fetch on open (`deskPersist.ts`)
- [x] PulseXLp add PLS pair: ratio quote + addLiquidityETH clear-sign (`usePulseXLpAddPls.ts`)
- [x] PulseXLp token–token add uses `preparePulsexAddPairPlan` + approve when needed
- [x] PulseXLp remove: LP amount → min token/PLS on clear-sign (`PulseXLpRemoveSection.tsx`)
- [x] Pool strip stale >2m warns and refresh ↻ works (`PulseXLpPoolStrip.tsx` + `usePulseXLpPoolRead`)
- [x] Factory `getPair` + reserves smoke: `scripts/smoke-lp-read.mts` green on default RPC
- [x] LP arrow money rule: LP token between wallet and pair (sitting 16 — canvas `nodeMoneyAddress`)
- [x] `PulseXFarmPanel` reads MasterChef catalog (`pulsexFarmRead.ts`); pick row fills pid + lpToken
- [x] Farm deposit / harvest / withdraw / emergency each own clear-sign (`pulsexFarm.ts`)
- [x] Farm section wired from LP panel with `defaultLpToken` from active pool (`PulseXLpFarmSection.tsx`)
- [x] Grid bot law on face: plan-only, no sign (`modules/grid-bot.ts` + `GridBotNode.tsx`)
- [x] Grid mid from `loadTapeSpot` — audit vs README sitting 7 “PulseX live price” (tape vs on-chain)
- [x] Grid rungs from `planGrid` math: spacing %, levels, budget USD (`chain/gridPlan.ts`)
- [x] Grid pair select limited to tape pairs pls/hex/plsx/inc/weth (`GridBotPanel.tsx`)
- [x] Hoodi swap only when `chainId === HOODI_CHAIN_ID` (`hoodiSwap.ts` constants)
- [x] Hoodi flow: wrap ETH → WETH → vault approve → deposit shares stepwise (`HoodiSwapPanel.tsx`)
- [x] Hoodi gas estimate fallback when `readHoodiGasPrice` fails (`HOODI_GAS_FALLBACK_WEI`)
- [x] Hoodi clear-sign labels match wrap vs deposit vs approve (`ClearSignTxSummary`)
- [x] `localAgg.ts` ranks only stamped PulseX / 9mm / Piteas nodes; missing venues listed
- [x] Route optimizer / Fee Map ignores foreign venue stamps (sitting 48 — `deskQuoteBus.ts`)
- [x] Trade shelf ids in tidy layout cluster: `trade-pulsex`, `trade-9mm`, `trade-piteas`, `trade-pulsex-lp`, `trade-grid`, `trade-hoodi`, `entry-rubic` (`tidyDeskLayout.ts`)
- [x] `reality.ts` badges: trade modules `live`, grid `local`/plan, Rubic `live` only after quote
- [x] `npm run typecheck` after any Trade DEX LP slice; `trade.3.css` grid layout on wide panel (`styles/trade.3.css`)
- [x] `npm run walk:audit` — no new P0 on `/rubic-quote` zip path or PulseXTradePanel god-file regression

_Explorer: [f80c7a9c](f80c7a9c-e6d4-4707-a07c-9f4c764f1f45)_

---

## Swarm 04 · HEX stack

- [x] `HexStakePanel` — show `truncated` when `stakeCount > FACE_LIMIT` (12); mirror `WalletWatchHex` “+N more on-chain”
- [x] `hexStakes.ts` — surface `stakeShares` + `isAutoStake` on `HexStakeRow`; show compact on stake cards
- [x] `HexStakePanel` — stake row grid `repeat(auto-fill, minmax(…))` when many stakes (not tall single-column list)
- [x] `HexFrontPanel` / `HexStakePanel` — labeled **estimate** payout / interest per stake (globals + shares; not implied exact)
- [x] `hexGlobal.ts` — optional face fields from `globals()` (e.g. `stakeSharesTotal`, `claimStats`) behind “Details”
- [x] Extract `useHexDeskData(rpcUrl, address)` — dedupe refresh in `HexFrontPanel` + `PortfolioHexStakes`
- [x] `PortfolioHexStakes` — pass / show `stakes.truncated` in bar meta
- [x] `HexStakePanel` — “Use bag max” / validate amount ≤ on-chain balance before `prepareStakeStart`
- [x] `HexStakePanel` — show `lockedDay` + days-to-mature on each row (uses `currentDay`)
- [x] `HexStakePanel` — stakeEnd preview: explicit early-end penalty copy when not `mature`
- [x] Unify GA paths — `prepareStakeGoodAccounting` vs `prepareHexGoodAccountingPlan`; one ClearSign story
- [x] `HexGoodAccountingFold` — “Fill from my stakes” picker when `stakes` prop has GA-open rows
- [x] `HexFrontPanel` — single refresh coalesces globals + stakes + balance (no double-RPC on Portfolio + HEX node)
- [x] Add `npm run smoke:hex` — live RPC `fetchHexGlobalFace` + `fetchHexStakeSummary` + encode `prepareStakeStart`/`prepareStakeEnd`
- [x] Wire `smoke:hex` into default `npm run smoke` (or document gap vs `smoke:hedron`) — opt-in like `smoke:hedron`, not in default `smoke`
- [x] `smoke-hedron-catalog.mts` — shelf assert `MAXIMUS_MODULE` + `makeMaximusNode` in `registryShelf.ts`
- [x] `smoke-hedron-catalog.mts` — extend encode loop for Hedron mint/claim/loan planners (not only HSIM + Icosa)
- [x] `smoke-anvil-clearsign.mts` — cover `prepareStakeGoodAccounting` + portfolio HEX stake face reads
- [x] `ecosystemCatalogShelf.ts` — earn door for `stake-maximus` with `moduleId` (like `earn-hedron` / `earn-icosa`)
- [x] `HedronPanel` — `TxRiskStrip` / token hints on HDRN burn + loan ops (parity with `HexStakePanel`)
- [x] `IcosaFold` / `MaximusFold` — `TxRiskStrip` for IERC20 approves + stake amounts
- [x] `HedronPanel` — compact op picker grid on wide node (`cs-fold-grid` width law)
- [x] `HedronPanel` — field visibility audit: `mintNative`/`claimNative` vs `HSI_OPS` checklist alignment
- [x] `hedronReads.ts` — optional in-desk face (HSI count / HDRN day) without external bookmarks
- [x] `IcosaFold` — stake index/id fields if contract needs them beyond amount-only start/add/end
- [x] `MaximusFold` — show error when `digMaximusTeamFace` fails (not silent `writeHint` skip)
- [x] `MaximusFold` — on-chain TEAM/pool position read fold (stake ids) before blind `endStake` inputs
- [x] `maximus.ts` chain — smoke encode all pool ops in `smoke-hedron` or dedicated `smoke:maximus`
- [x] `hexChartFeed.ts` — document / script to refresh `public/hexchart/HEX-*-1D.json` from CoinTrader UDF
- [x] `hexChartFeed.ts` — non-`1D` resolutions: clearer error when live fails (no snapshot fallback today)
- [x] `HexChartPanel` — stale snapshot badge + last bar date in meta strip
- [x] `HexChartCanvas` — resize observer / re-fit when HEX node width changes (`tidyDeskLayout` 520px)
- [x] Tape / markets — align HEX USD label with `fetchHexChartTicker` or cite DexScreener vs hexchart divergence
- [x] `HexChartPanel` — lazy-load Lightweight Charts when chart collapsed (`defaultOpen` false paths)
- [x] Verify `vite preview` + `scripts/serve-desk.ps1` both proxy `/hexchart-api` (parity with `vite.config.ts`)
- [x] `smoke-wallet-matrix.mjs` — assert hexchart proxy + snapshot `GET ./hexchart/HEX-USD-1D.json`
- [x] `hex-chart.css` — toolbar uses width on widescreen HEX node (pairs + res on one row)
- [x] `flow-nodes.2.css` — portfolio + hex node stake sections share truncated banner styles
- [x] `WalletWatchHex` — link “open HEX desk” / shelf promote `pulse-hex` when stakes truncated
- [x] `modules/hex.ts` — `HEX_MODULE.law` reality badge matches `reality.ts` `pulse-hex: live`
- [x] `fees/corridorEdges.ts` `CORRIDOR_HEX_ID` — fee strip on HEX stake broadcast path
- [x] `walk-audit.mjs` / `walk:novice` — include HEX stack nodes in desk walk checklist
- [x] `montecarlo-footguns.mts` — add GA open / invalid stakeId / days boundary cases for HEX
- [x] `HsiDeskChecklist` — icosa vs hedron lane copy review (`IcosaNode` + `HedronNode`)
- [x] `registryShelf.ts` earn group — sort HEX adjacent doors (hex → hedron → icosa → maximus)
- [x] `HexNode` default position vs `tidyDeskLayout` — HEX + chart visible above fold on restore
- [x] `clearSignFlow` — Hedron/Icosa/Maximus multi-step plans show step progress (HDRN approve + stake)
- [x] `chain/hexStakeTx.ts` — `HEX_STAKE_WRITE_ABI` single export consumed by action kit + panel (no drift)
- [x] Document `pulse-sandbox/lab/TODO-LIBRARY.md` B7 items ↔ shipped files (stake/chart/hedron split)

_Explorer: [7291bbbb](7291bbbb-c4c0-4311-a91b-05fbcfa2385d)_

---

## Swarm 05 · Earn CDP lend

- [x] `nodeMoneyAddress.ts`: map `lend-liquidloans` → `LL_CONTRACTS.borrowerOperations` for money arrows
- [x] `nodeMoneyAddress.ts`: map `lend-phiat` → `PHIAT_LENDING_POOL` (or WETH gateway if deposits route there)
- [x] `nodeMoneyAddress.ts`: map `lend-powercity` → active EARN/FLEX `borrowerOperations` (side-aware later)
- [x] `nodeMoneyAddress.ts`: map `phux-vault` → `PHUX_VAULT` `0x7F51…473c`
- [x] `nodeMoneyAddress.ts`: map `perp-phame` → `PHAME_POSITION_ROUTER` `0x8B5c…7a2D`
- [x] `fees/corridorEdges.ts` — shelf earn/perp: `e-watch-*` · `e-coins-*` · `e-*-feemap` when wallet-watch / pulse-coins / fee-map co-locate (like `e-watch-hex`)
- [x] Walk hours-001: Trezor + each earn card auto-edge; Blockscout tokentx sets `flow` symbol; hand-dragged edges untouched
- [x] Walk hours-064: Liquid Loans arrow follows collateral token (PLS/WPLS), not USDL-only rows
- [x] Walk hours-057: open preview shows resulting ICR/ratio on card face, not only on clear-sign summary
- [x] Walk hours-058–061: audit each LL op has distinct `lend.liquidloans.*` title/label (add/draw/repay/close ≠ open)
- [x] Walk hours-060: detect full repay (amount ≥ trove debt) → clear-sign labeled **full**
- [x] Walk hours-062: trove collateral + debt + live ICR on `LiquidLoansPanel` via `readEntireDebtColl` + price feed
- [x] Walk hours-063: single liquidation price line (collateral ref + debt cited); RPC fail → explicit failed read
- [x] `lab/PROTOCOL-READS.md` #74: upgrade from **skip UI** to desk RPC reads (hints exist; face still empty)
- [x] Walk hours-065: Phiat desk address position strip (supplied/borrowed/health) before Preview — eth_call, not MCP-only
- [x] Walk hours-066: any Phiat action without `preparePhiat*` → labeled **door** chrome, not Preview/Confirm
- [x] `PhiatPanel`: oracle-incident warning stays visible; no fake APY/health when read fails
- [x] Walk hours-076: Powercity EARN vs FLEX trove balances as two rows (zero allowed); never one summed number
- [x] Walk hours-077–078: SP deposit/withdraw clear-signs name product + token + amount; withdraw UI ≠ deposit reuse
- [x] `PowercityNode`: site links to `doorEarn` / `doorFlex` like PHUX/PHAME title-row anchors
- [x] Walk hours-073: guided PHUX join clear-sign lists pool name + USDC/WPLS amounts (`usePhuxVaultGuided`)
- [x] Walk hours-074: PHUX exit raw/guided has own plan id/title; join calldata not reused for exit
- [x] Close sovereign gap `dex.phux` **toolGap: swap userData** — guided one-click swap or honest paste-only banner
- [x] `PhuxVaultFold`: `PHUX_SWAP_USERDATA_GAP` copy on face when op=swap (no silent dead Preview)
- [x] Walk hours-075: PHAME open positions on face before increase/decrease (router/storage reads or “none”)
- [x] `PhamePerpFold`: paste path/prices from phame.io — no invented market catalog
- [x] `ecosystemCatalogShelf` + atlas: add **Liquid Loans**, **Phiat**, **POWERCITY**, **PHAME** rows (`wired: live`, `moduleId` shelf ids)
- [x] Atlas Add on live earn nodes promotes shelf card, not duplicate eco-door only
- [x] Vault doors `earn-vault369`, `earn-incprinter`, `earn-impls`: `inApp: door` · `status: reported` — confirm feeNote/status honest
- [x] `earn-vouch` door vs Network node LST (`stake.vouch` live): atlas copy says LST lives on desk, door is fallback
- [x] `earn-actuator` door: no clear-sign on shelf; stays door until ABI slice owned
- [x] `plstart-app-liquidliberty-io` + `plstart-app-2phux-io`: catalog status/unverified label — not live module cosplay
- [x] `registryShelf`: PHUX/PHAME shelf subgroup — earn vs trade/perp honest (PHUX grouped dex in backlog)
- [x] `smoke-anvil-clearsign.mts`: add cases for LL add/draw/repay/close, Phiat deposit/borrow, PC trove open, `dex.phux.join`, `perp.phame.increase`
- [x] `sovereignBacklog.ts`: earn rows stay **live**; vault doors stay **door** — quarterly verify against shelf
- [x] `lab/PREFERRED-DESK-APIS.md` Liquid Loans row: update **skip in UI** — panel + hints are live; MCP optional
- [x] `lab/PHIAT.md` + `lab/LIQUID-LOANS.md`: document desk read hooks + MCP as supplement
- [x] `lab/ABI-FIRST.md`: contract pin audit for LL / Phiat pool / PHUX vault / PHAME router / Powercity EARN+FLEX
- [x] Earn cards: collateral/receipt token on clear-sign matches `prepare*` labels (Powercity PLSX vs pHEX, LL PLS vs USDL)
- [x] LL Stability + Redeem folds: SP deposit/withdraw/claim + redeem hint failures surface on face, not console-only
- [x] Powercity `liquidate` / `liquidateBatch` fold: borrower address on sign; permissionless copy matches TM address
- [x] Phiat `PhiatCollateralFold`: enable/disable collateral is its own `lend.phiat.collateral` sign, not buried as generic Preview
- [x] Eco atlas filter **Earn / lend**: live modules + vault doors visible; dead plstart rows stay **dead/unverified**
- [x] `fixer-queue.json` hours-057–078: walk audit each sitting against current `LiquidLoansPanel` / `PhiatPanel` / `PowercityCdpPanel` / `PhuxVaultFold` / `PhamePerpFold` (2026-12-01 · 22× done in queue)
- [ ] `TODO-LIBRARY.md` B8: tick Liquid Loans full clear-sign set, Phiat signs-only, Powercity earn/flex separate when hours pass
- [ ] Desk persist/export: earn `lastQuote`/armed plan ids round-trip for LL/Phiat/PC/PHUX/PHAME nodes (`localStorage` bag law)
- [x] Reach/badge: earn live modules show **live** in atlas status chip; vault doors show **door** not **live**
- [ ] Typecheck green after any earn-face reads — `coalesce` + polite RPC on new trove/position polls

_Explorer: [4505e1fd](4505e1fd-5e4e-4d51-b88b-cc8475e8aadd)_

---

## Swarm 06 · Bridge & buy doors

- [x] `BridgeOnChainFeePanel` · WAVE-600 #180 · `getFee` uses Fee Map planning token not always `0x0` (`src/ui/BridgeOnChainFeePanel.tsx` · `src/chain/omnibridgeFees.ts`)
- [x] Direction flip on `pulse-bridge` clears stale `lastOnChainFee` (WAVE #183 · `src/ui/BridgeFeePanel.tsx`)
- [x] Inbound/outbound direction pills labeled on bridge face (WAVE #181–182 · `src/BridgeNode.tsx`)
- [x] `formatFeePct` / wei→% matches on-chain read on Fee Map pull (WAVE #208 · `src/fees/fromDesk.ts`)
- [x] HTTP `bridge-probe` alone must not promote shelf live (WAVE #72 · `src/modules/reality.ts` · `src/BridgeNode.tsx`)
- [x] `smoke-live-apis.mjs` row `bridge-getFee` stays green on polite RPC (`lab/WAVE-600.md` #251)
- [x] `probe-omnibridge-fee.mts` documents default vs USDC vs HEX token slots (`scripts/probe-omnibridge-fee.mts`)
- [x] Omni claim corridor: `fetching-sigs` phase honest when helper down (`src/ui/useOmniClaimCorridor.ts` · `scripts/walk-audit.mjs` omni-getSignatures)
- [x] `OmniBridgeClearSignPanel` gates ETH→Pulse when desk `chainId !== 1` (walk-audit `evm-omni-eth-arm-cue-missing`)
- [x] `OmniBridgeClaimClearSignSection` names bridged asset (eUSDC) on claim preview (`src/ui/OmniBridgeClaimClearSignSection.tsx` · `omnibridgeTx.ts` title)
- [x] Official bridge gas legs in `bridgePacks.ts` match `lab/fees/bridges.md` claim grades (`src/fees/bridgePacks.ts`)
- [x] `BridgeFeePanel` reset per direction does not drop sibling pack (`src/ui/BridgeFeePanel.tsx`)
- [x] `eth-to-pulse` face hint says buy ETH on CEX not PLS (value-walk #5 · `src/BridgeNode.tsx`)
- [ ] Zip `serve-desk.ps1` serves any bridge-related vite routes desk uses (`scripts/walk-audit.mjs` zip-missing scan)
- [x] ProveX shelf `live` only after `protocolFee()` eth_call ok (WAVE #73 · `src/ui/ProveXOnChainFeePanel.tsx`)
- [x] `ProveXNode` Recheck respects quote wait gate (WAVE #184 · `src/ProveXNode.tsx` · `useQuoteGate`)
- [x] Active rail required before Fee Map strip scores ProveX path (`src/desk/deskFeeTallyHelpers.ts` `provexNeedsRailPick` · `fromDesk.ts`)
- [x] All rails in `provexRails.ts` exposed in `ProveXRailsPanel` with one active chip (README #110 · `src/ui/ProveXRailsPanel.tsx`)
- [x] Fee face shows `ProveX · {rail}` on tally strip (deskFeeTallyHelpers #18–19)
- [x] `PROVEX_PRECLICK` checklist visible on card face (`src/ProveXNode.tsx`)
- [x] `entry-peer` door face states ≠ ProveX (`lab/walks/2026-11-28-provex-p2p-todos.md` · `src/modules/entries.ts`)
- [x] Remove or fix bogus edge `e-onramp-provex` (Coinbase→ProveX) (`src/fees/corridorEdges.ts`)
- [x] `smoke-live-apis.mjs` `provex-protocolFee` soft row stays green (WAVE #252)
- [x] Coinbase door: no fake quote · `DoorPackOnlyHint` + pack-only (`src/OnrampNode.tsx` · WAVE #204)
- [x] `RouteWalkPoster` grid readable at min card width (`src/styles/route-walk.css` · ui-real-estate)
- [x] `ROUTE_WALK_STEPS` chip kinds match corridor reality (withdraw before ETH RPC) (`src/modules/route-walk.ts`)
- [x] `stampCexWalk` arm cue on `network-ethereum` after Coinbase path (`src/desk/useDeskCanvas.ts`)
- [x] Receive QR story linked from Coinbase law line (`src/ui/ReceiveQrFace.tsx` · `src/OnrampNode.tsx`)
- [x] Kraken module id `entry-kraken` consistent — drop stale `onramp-kraken` in tidy layout (`src/desk/tidyDeskLayout.ts` vs `src/modules/kraken.ts`)
- [x] Kraken gets `DoorPackOnlyHint` like Coinbase (WAVE #192 · `src/KrakenNode.tsx`)
- [x] Kraken ticker via `/kraken-ticker` planning-only; does not fake fee stamp (`src/ui/KrakenFeePanel.tsx` · `vite-rpc-proxy.ts`)
- [x] `CEX_EVM_ENTRY_IDS` wires Kraken → ETH → bridge same as Coinbase (`src/modules/entries.ts` · `corridorEdges.ts`)
- [x] PLS native Kraken withdraw unverified — pack documents ETH-only path (`lab/entries/KRAKEN-BREAK.md` Still real)
- [x] Coast `corridor: pulse-native` skips bridge-in on round-trip score (`src/desk/roundTripHops.ts` · `userRoundTrip.ts`)
- [x] `CoastFeePanel` shows kill_if without inventing CST quote (WAVE #198 · `src/ui/CoastFeePanel.tsx`)
- [x] `scoreCoastRoundTrip` vs Coinbase default visible on empty desk Suggest (`src/desk/userRoundTrip.ts`)
- [x] Mixed Coast + Coinbase strip says drop extras (`src/desk/deskFeeTally.ts`)
- [x] `onramp.ts` fee hop note mentions OmniBridge after withdraw (`src/modules/onramp.ts`)
- [x] `RubicQuotePanel` onramp spread stamp does not overwrite bridge legs (`src/ui/RubicQuotePanel.tsx`)
- [x] `ecosystemCatalogDeep` Coinbase/Kraken/Coast/ProveX `moduleId` matches registry shelf ids (`ecosystemCatalogDeep.ts` · `registryShelfBuy.ts`)
- [x] `ecosystemCatalogEntry.ts` capital doors statuses align `entries.ts` fee notes (`spreadBps` / `withdrawalUsd`)
- [x] `ecoById` smoke passes for bridge-buy module ids (`scripts/smoke-entry-catalog.mts` · `smoke-hedron-catalog.mts`)
- [x] `ModuleShelf` live vs door legend matches reality grades on ProveX/Omni (`src/ModuleShelf.tsx`)
- [x] Capital Suggest apply filters dead/reported entries only (`lab/TODO-LIBRARY.md` B4 · `capitalApplyModuleIds`)
- [x] Path-type corridor arrows for ProveX/Coinbase/Coast never flip to live from chain read (README #15 · `corridorEdgeLabels.ts`)
- [x] Fee Map pull finds Kraken `type: kraken` hops (`src/fees/fromDesk.ts` · KRAKEN-BREAK #2)
- [x] Explorer block/tx deep-links usable after bridge stamp (desk address set) (`src/ExplorerNode.tsx` · `explorerAddressUrl`)
- [x] `EthNetworkNode` arm switches injected wallet before Omni (`src/EthNetworkNode.tsx` · walk-audit evm-eth-arm)
- [x] Old Glory entry stays `reported` / no fake NxtGen quote (`src/modules/entries.ts` ENTRY_OLD_GLORY)
- [x] `e-onramp-provex` removed or gated — ProveX is not a child of Coinbase on-ramp (`src/fees/corridorEdges.ts`)

_Explorer: [8ad91745](8ad91745-0f76-453a-a7a1-ece868943c91)_

---

## Swarm 07 · Markets tape charts

- [ ] Drain `toolbar-density` — one dense `ph-tools` row on wide; mid-width sort collapse without double-row (`queue.json` · `pulse-home.css`)
- [ ] Drain `first-paint-speed` — last-known Dex spots before charts; skeleton tiles while Gecko/subgraph load (`TapeBoard` · `tapeFeed` sessionStorage charts-only today)
- [ ] Drain `atl-low-vs-dex` — featured/tile `Low` line after `preferGeckoOhlc` cool-down; not close-only subgraph lows (`tapeFeed.ts` · `TapeTile`)
- [ ] Drain `candle-wick-clarity` — candle body/wick readable on featured + tiles after real OHLC (`TapeChart.tsx`)
- [ ] Drain `mobile-sort-rail` — Board/Gainers/Losers/Vol reachable; remove `nth-child(4) { display: none }` pattern or overflow menu (`pulse-home.css` @720)
- [ ] Drain `mobile-nav-desk` — Desk/Bubbles/Stats when `ph-links { display: none }` (@720) via compact menu or keep Desk CTA (`PulseHome.tsx`)
- [x] Drain `atl-flat-alt-pairs` — PRVX (and peers) hide `atl` % until OHLC span &gt; 0 (`tapeFeed` · `TapeTile` delta)
- [ ] Drain `hero-polish-nits` — mesh/typewriter rhythm vs official (`PulseNetBg` · `PulseType` · `ph-hero`)
- [ ] BACKLOG B01 — audit `TAPE_PAIRS` (9) vs official liquid set; add missing cores only with DexScreener pool proof (`tapePairs.ts`)
- [x] BACKLOG B02 — verify range `%` uses `rangeChangePct` first-open→last-close for every frame (`tapeFeed.chartSpec` · `TapeBoard`)
- [x] BACKLOG B03 — PLS quote: stable USD÷PLS always; never wrong `priceNative` on USDC/USDT/DAI (`TapeBoard.displayPrice` · `wplsQuoted` pairs)
- [ ] BACKLOG B04 — featured PLS chart ≥360px desktop intent (today 380px desktop / 220px @720 / 168px @390 — document ladder)
- [x] BACKLOG B05 — candles on ATL/long frames use Gecko OHLC not `closesToBars` subgraph fakes (`fetchTapeCharts` branch)
- [ ] BACKLOG B06 — ATL dashed `markAtl` line aligns with `seriesLow` from upgraded bars (`TapeChart` · frame `atl`)
- [x] BACKLOG B07 — sort Gainers/Losers/Vol uses window `%` when bars exist else 24h Dex fallback (`TapeBoard` useMemo)
- [x] BACKLOG B08 — every tile Buy + Trade links; `stopPropagation` on pills (`TapeTile` · `BUY_HREF` · `dexScreenerPairUrl`)
- [x] BACKLOG B09 — PLSX burn copy stays “Dead {balance}” from `loadPulseHomeChain` dead-address call — no marketing burn totals (`pulseHomeChain.ts`)
- [x] BACKLOG B10 — featured PLS fine print: vol/liq on featured tile when not showing Dead (`TapeTile` featured branch)
- [x] BACKLOG B11 — active coin without expanding homepage (`expand={false}`); keyboard focus on tiles (`PulseHome` · `TapeBoard`)
- [ ] BACKLOG B12 — optional sparkline tooltip time+price on featured SVG chart (no new lib)
- [ ] BACKLOG C01/C04 — 390px + 720–1100px screenshot pass: hero, tools scroll strip, board above fold (`pulse-home.css` breakpoints)
- [ ] BACKLOG C05 — featured height ladder phone/tablet/desktop single source of truth (de-dupe `tape.css` vs `pulse-home.css`)
- [ ] BACKLOG C06 — sort/range/draw pills ≥44px touch targets audit (@390)
- [x] BACKLOG D01 — persist last Dex spot batch to sessionStorage (mirror `peekTapeCharts` for prices)
- [ ] BACKLOG D02 — chart cache TTL keyed by frame; invalidate when OHLC upgrade path changes (`CHART_MS` · `chartKey`)
- [ ] BACKLOG D03 — Gecko 429: sequential `preferGeckoOhlc` + backoff; board still shows subgraph closes (`tapeFeed.ts`)
- [ ] BACKLOG D04 — skeleton/shimmer tiles while `cells` missing spot+chart
- [ ] BACKLOG D05 — idle prefetch PLS `hour` frame chart after first paint
- [ ] BACKLOG D06 — Vite bundle split `tapeMain` / `bubblesMain` vs heavy desk `App` entry (`tape.html` · `vite.config`)
- [x] BACKLOG E01/E02 — foot disclaimer + “range % ≠ APY” copy visible (`PulseHome` stage foot)
- [x] BACKLOG E03 — hotkey legend in UI (l/c/$/p/1/7/3/4/6/y/a) — keys wired, legend missing
- [x] BACKLOG E04 — README START-HERE path for `tape.html` @5179
- [x] BACKLOG E05 — contract address copy buttons + feedback (`PulseHome` `CONTRACTS` · `copyAddr`)
- [x] BACKLOG F01 — nav `./` desk link works with `base: "./"` zip paths
- [ ] BACKLOG F03 — optional `?coin=hex&frame=atl` URL state restore on `tape.html`
- [ ] BACKLOG G01 — ATL window cap 1000 days; label “≈N days” if subgraph/Gecko truncated
- [ ] BACKLOG G03 — prove `barsMatch` auto-flip base/quote for DAI quote-side + HEX `chartPair` pool (`tapePairs` hex row)
- [ ] BACKLOG G04 — desk `TapeNode` frames: today only 1H/1D — expose full `TapeFrame` set like PulseHome (`TapeNode.tsx`)
- [ ] BACKLOG G05 — spot-check HEX featured tape USD vs DexScreener pair `0x19BB45…` / chart pool `0xf1f4ee…`
- [ ] `hours-033` fixer — HEX desk card price = tape Dex spot (CoinTrader `hexChartFeed` vs `loadTapeSpot` for HEX pair) (`fixer-queue.json`)
- [ ] B10 Markets — tile → desk deep-link (query or shelf preset) from tape symbol (`TODO-LIBRARY` B10)
- [ ] Bubbles — `bubbles.html` nav parity with tape (Desk link); PCS Top 50 via `/tape-gecko` gate (`bubbleFeed.ts` · `BubblesPage`)
- [ ] Bubbles desk tile — `BubblesNode` widescreen: fill width not tall empty column (`ui-real-estate` · `bubbles.css`)
- [ ] Bubbles — deprecate `BubblesWindow` / `BubblesSizeMode` in old saves or map to `BubblesMetric` (`modules/bubbles.ts`)
- [ ] HexChart — Lightweight Charts 5.0.9: log toggle + resolution tabs + UDF proxy `/hexchart-api` smoke (`HexChartPanel` · `HexChartCanvas`)
- [ ] HexChart — keep Apache-2.0 attribution in UI (`public/hexchart/SOURCE.md` · canvas comment)
- [ ] HexChart — no default TradingView widget; embed only behind flag (BACKLOG G06 · `TODO-LIBRARY` B11)
- [ ] Serve prod — `scripts/serve-desk.ps1` tape-dex/gecko/hexchart proxies match Vite dev (`serve-desk.ps1`)
- [x] `GridBotPanel` — tape pair list stays in sync when `TAPE_PAIRS` changes (`GridBotPanel.tsx` import)
- [ ] Typecheck gate after markets slice — `npm run typecheck` in `pulse-sandbox` (Fixer rule)
- [ ] Mark queue item done + update `tickNote` when shipping clone fixes (`lab/clone/queue.json`)

_Explorer: [5dd4ead6](5dd4ead6-d031-417c-b50d-7b8be4524442)_

---

## Swarm 08 · Bag watch revoke

- [ ] Close **hours-014**: after Refresh, core amounts on `PortfolioBagPanel` match `WalletWatchPanel` for same desk address (`WATCH_COINS` vs `buildDegradedBagSnapshot` CORE)
- [ ] Close **hours-014**: `walletWatchSourceChip` + override chip visible when Watch override active; bag face states it still follows desk signer only
- [ ] Add labeled **portfolio override** on `PortfolioNode` / `PortfolioBagPanel` (parity with `WalletWatchControls` override) or document bag = desk-only in face copy
- [ ] Walk: Watch override + bag desk address — confirm allowances fold uses override owner, not desk (`WalletAllowancesFold` → `RevokePanel owner`)
- [ ] **hours-086**: verify Watch override persists across `updateNodeData` refresh + `useVisibleInterval` tick; add regression if gap
- [x] **hours-083**: assert `formatUsd(snap.pricedUsd)` ≈ sum of priced row `usd` in `PortfolioBagPanel` (deep + degraded)
- [x] **hours-085**: default bag grid hides unpriced/dust; “Show N unpriced” only path for junk (`showDust` / `faceRows`)
- [x] **hours-082**: bag cards show `unpriced` not `$0`; Watch `WalletWatchBalances` shows `—` not zero USD when quote missing
- [x] **bag-ours-3131** novice item: plain face copy for scanner down (`PortfolioNode` status + `PortfolioBagPanel` optional scanner hint)
- [x] `portfolio-probe` + `portfolio-bag` routes in zip `serve-desk.ps1` stay aligned with `vite-rpc-proxy.ts` (`walk-audit.mjs` critical list)
- [x] Bag refresh: `oursUp` → `/portfolio-bag`; else `buildDegradedBagSnapshot` — smoke both paths in `smoke-wallet-matrix.mjs`
- [x] `readBagSnapshot` / `writeBagSnapshot` keyed per address; switching desk address does not show stale other-wallet cache
- [x] Non–Pulse home: `armPulseForBag` + warn on `PortfolioBagPanel` when `!isPulseHome`
- [x] `PortfolioHexStakes` loads for same `address` as bag; stake face does not block bag grid
- [x] Bag grid uses `repeat(auto-fill…)` in `flow-nodes.2.css` — no tall single column on wide desk (`ui-real-estate`)
- [x] `WalletWatchPanel.tsx` (~438 LOC): extract one more slice before `walk-audit` god-file warn at 500
- [ ] **hours-014** manual walk: Load bag then Watch Refresh — compare PLS + core ERC-20 amounts
- [x] Watch **hide zero** persists via `walletWatchHideZero.ts` session + node `hideZeroBalances`
- [x] `pricesOnRefreshOnly`: poll tick updates balances/scan; USD stays stale until manual Refresh (verify hint strings)
- [x] `document.hidden` / tab pause: USD enrich paused; status `USD · paused` (`WalletWatchPanel` refresh)
- [x] Status strip: distinguish `rpc down`, `scan blip`, `empty bag` (`statusRef` branches)
- [x] `WalletWatchTxs`: tokentx links use `explorerTxUrl`; dust rows tagged `dust` + poison copy
- [x] Tokentx page-2 “more” only when `scout.tokenTransferHasMore`
- [x] CSV export: `scripts/smoke-wallet-watch-csv.mjs` + `downloadWalletWatchCsv` include `sourceChip` column
- [x] `ensurePortfolioOnDesk` spawns `pulse-portfolio` + animated edge `e-watch-portfolio` without duplicate nodes
- [x] Attached venue picker writes `portfolioVenueId` + syncs `PortfolioNode.data.venueId`
- [x] **Close hours-012**: extend `DESK_KNOWN_SPENDERS` in `walletApprovals.ts` with bridge mediator + HEX stake/router spenders (HOURS promise)
- [x] Revoke scan tokens: `SCAN_TOKENS` from `PULSE_COINS` (excl. PLS native) — confirm HEX/WPLS/bridge tokens in matrix
- [x] Empty scan copy: Pulse “PulseX or 9mm for core tokens” vs testnet `testnetRevokeWatch` message
- [x] `amountFace`: `unlimited` when `>= 2**255`; exact amounts truncated with title full `allowanceLabel`
- [x] Batch revoke: `prepareBatchRevokePlan` → `ClearSignTxSummary` shows each `Revoke SYM → SpenderLabel` step
- [x] **hours-019**: clear-sign preview names spender + unlimited vs exact (audit `ClearSignTxSummary` lines for approve(0))
- [ ] Post-broadcast: re-scan allowances or drop revoked rows from grid
- [x] Shelf `RevokeNode` override field vs Watch fold: same `RevokePanel` behavior (`RevokeNode.tsx` `overrideAddress`)
- [x] External `revoke.cash` / `pulserevoke` links stay secondary (“full history”) — primary path is desk scan + sign (`modules/revoke.ts`)
- [x] Testnet: `testnetRevokeWatch` supplies deployed test router + tokens; mainnet unchanged
- [x] `ww-allow-grid` in `watch.2.css`: multi-column on wide panel, compact card face
- [x] `CoinsNode`: live bal from `fetchCoinBalance` matches Watch row for selected core coin + desk address
- [x] **hours-081 area**: Coins list hidden or empty when desk not Pulse (`registryShelf` / desk chain gate) — verify or wire
- [x] `TxHistoryNode`: resolve override → Trezor from → desk signer (`resolveWatchAddress`); refresh polite `allowNow` 8s
- [x] Tx history notes: `getTxDeskNote` / `setTxDeskNote` local only; explorer link per row
- [ ] Dedupe story: Watch embeds recent txs/xfers; Tx History card adds desk notes — cross-link or scope copy
- [ ] Multi-address watch (B9): second `wallet-watch` node with different override — equal handles, no shared global state bleed
- [x] Allowances fold hidden when `!isWatchAddr(watchAddr)`; invalid override shows checksum warn only
- [x] `WalletActionsPanel` fold (send/approve) refresh triggers `refresh(true)` on done — does not clear override
- [ ] Registry shelf blurbs: portfolio · wallet-watch · revoke · tx-history · coins match shipped behavior (`registryShelf.ts` notes)
- [ ] Append swarm section to `lab/TODO-SWARM.md` §08 (parent map B9) without touching vault `tts/out` todos

_Explorer: [84c595d6](84c595d6-a730-494b-90dc-b828dfcd6bb4)_

---

## Swarm 09 · Fees routes gas

- [x] `FeeMapPanel.tsx` (403 ln) — peel planning/pull block before walk-audit godfile band (`scripts/walk-audit.mjs`)
- [x] `RouteOptPanel.tsx` (395 ln) — peel rank/pull session slice per `lab/HYGIENE.md` (target &lt;350)
- [ ] `livePull.ts` (327 ln) — split note builders when next touched (`lab/WAVE-600.md` #10)
- [x] `FeeMapLegRow.tsx` — gas legs: optional `flatWei`/`flatUsd` inputs (note-only → `computeLegs` “gas missing flatWei / flatUsd”)
- [x] `FeeMapPanel.tsx` — Gas hint: one-line PLS + USD + `source` on face after `applyGasHintToCorridor` (`lab/WAVE-600.md` #162)
- [x] `gasHintApply.ts` — skip patching gas legs that already have `flatUsd` (`lab/WAVE-600.md` #161)
- [x] `feeFace.ts` — gas face shows wei/USD when present, not only `+gas`
- [x] `livePull.ts` — 9mm: persist `data.lastQuote` on stamp so Route Opt B / Fee Map pull aren’t pack-only (`lab/fees/LIVE-PULL.md` blocker)
- [x] `livePull.ts` — Rubic human `amountIn`: wei stamp path or honest pull banner on Fee Map face
- [x] `livePull.ts` — ChangeNOW: keep rate note leg; document no implied bps in pull notes UI
- [x] `fromDesk.ts` — dedupe same venue: surface which hop won in pull notes (matches `EntryDoorNode` tooltip)
- [x] `FeeMapPanel.tsx` — venueId mismatch detail in pull toast when stamp venue ≠ node (`WAVE-600` #155)
- [x] `liveStampCheck.ts` — “Set amountIn to stamp” when rank notional ≠ `hop.liveStamp.amountInWei`
- [x] `RouteOptPanel.tsx` — rank banner when `usedLiveStamp` false but desk has fresh quotes
- [x] `RouteOptCompareStrip.tsx` — Liberty↔Rubic advisory when both `lastQuote` (`deskQuoteScan`)
- [x] `RouteOptPanel.tsx` — quote freshness age on face (`scanDeskQuoteFreshness`)
- [x] `modules/route-opt.ts` — Pull B explicit alt DEX when `listDeskDexVenues().length > 2`
- [x] `corridorEdges.ts` — regression test: `e-provex-feemap` when `bridge-provex` + `fee-map` on desk
- [x] `corridorEdges.ts` — CEX+ETH: confirm no `e-*-bridge` fallback edges when Ethereum present
- [ ] `useCorridorFlowEdges.ts` + `corridorEdgeLabels.ts` — edge bps labels sane at zoom ≥0.55, hidden multi-select
- [x] `mergeCorridorEdges` — hand-dragged rule edges keep custom `source`/`target` after module drop
- [x] `GasStrip.tsx` — POLITE_DEBUG cache age already wired; add title when not in debug
- [x] `GasStrip.tsx` — heavy-send warning contrast in `watch.css` on wide strip
- [x] `deskFeeTally.ts` — expose `totalBps` or drop dead field in `DeskFeeTally`
- [ ] `deskFeeTallyHelpers.ts` — ProveX selected rail on strip face when ProveX wins entry (`lab/walks/2026-11-28-provex-p2p-todos.md` P0)
- [ ] `userRoundTrip.ts` + `provexFeeHopFromData` — rail label in scored hops, not only node meta
- [ ] `deskFeeTallyHelpers.ts` — Suggest priority: Stamp-all before Add ProveX+DEX when quotes empty (`cex-coast` walk P1)
- [ ] `deskFeeTallyHelpers.ts` — exit cue after partial DEX stamp (don’t block on full agg only) (`value-exit-roundtrip.md` #6)
- [ ] `deskFeeTally.ts` / `userRoundTrip.ts` — strip face shows outbound segment when bridge direction Pulse→ETH
- [ ] `deskFeeTallyHelpers.ts` — capital-set: confirm Umbra in `capitalWant` vs atlas filter (`atlas-capital` P1)
- [ ] `DeskStrip.tsx` — Stamp-all per-venue fail/timeout on fee-face, not only panel Quoting (`cex-coast` P1)
- [ ] `deskStripCue.ts` — Add Fee Map on desk → CTA in strip when tally empty (`WAVE-600` #272 hold)
- [x] `FeeStripHint.tsx` — remove dead topbar stub or wire WAVE #80 hints via `feeMapNodeRead`
- [ ] `ProveXNode.tsx` — portal/raise Open ProveX above overlapping Fee Map (`lab/entries/PROVEX-BREAK.md` #3)
- [ ] `ProveXFeePanel.tsx` — door fee strip (not `pulsex-trade` class); collapse packNote (`PROVEX-BREAK` #4)
- [x] `EntryDoorNode.tsx` / `ecosystemCatalog.ts` — Peer face explicit ≠ ProveX (`provex-p2p` P1)
- [ ] `OmniBridge` fee hop — planning token from Fee Map decimals (`WAVE-600` #179–180)
- [ ] `inboundQuoteCompare.ts` — hide stale inbound rows &gt;10m + show hidden count (`WAVE-600` #159)
- [ ] `FeeMapCorridorChrome.tsx` — corridor rename UX distinct from overwrite save confirm
- [ ] `corridorStorage.ts` — import failure strings match `corridorImportFailureMessage` in UI tests
- [ ] `scripts/smoke-feemap.mts` — extend beyond single onramp hop (gas leg + `computeCorridor` warnings)
- [ ] `scripts/montecarlo-footguns.mts` — FeeMapPanel in godWatch band — track line count in CI note
- [ ] `lab/fees/gas-and-lp.md` — sync PLS wei presets with `hopPresets.ts` after next gas measure pass
- [ ] `lab/fees/LIVE-PULL.md` — cross-asset rank caveat copied into Route Opt empty-rank hint
- [ ] `modules/ecosystemCatalog.ts` — `capitalApplyModuleIds` vs Suggest Apply list audit (ChangeNOW/Rubic/ProveX/Umbra)
- [ ] Round-trip walk — “cashing out” preset: reorder `nextHopCue` for sell→bridge out→CEX (`value-exit-roundtrip.md` #2–3)
- [ ] `CoinTradeSuggest.tsx` — Apply titles echo `deskFeeTally` next-hop (“pick rail · Stamp”) not generic Stamp DEX

_Explorer: [2b80ed99](2b80ed99-4e88-4308-a815-c1d8aabcaf69)_

---

## Swarm 10 · Desk chrome arrows

- [ ] Split `src/desk/deskPersist.ts` (~409 LOC) — import/export vs `stripPersistLastQuote` / `normalizePersistedNodes` (`lab/WAVE-600.md` #12)
- [ ] Add desk persist round-trip smoke (export → `validatePersist` → load) — only `scripts/smoke-strip-last-quote.mjs` today (`lab/WAVE-600.md` #268)
- [x] Document `v: 1` bump path in `validatePersist` when edge/node schema changes (`deskPersist.ts` header comment)
- [ ] Audit `takeBlankStart` + `BLANK_START_KEY` — first-visit wipe vs novice empty-desk notes (`walks/2026-11-28-crypto-user-stuck-todos.md`)
- [ ] Confirm `ensureStarterDesk` / Reset copy matches behavior (network-only reset vs Starter adds PulseX + Trezor)
- [ ] One-time `dropCannedExtraTrades` — verify saved desks with Piteas+9mm prune once (`PRUNE_EXTRA_TRADES_KEY`)
- [ ] `importDeskVersionNotice` — missing `v` warns; decide if `alert` spam should be menu toast only
- [x] `importChainIdRejectReason` — ETH desk imports; confirm message cites Pulse **369**
- [x] Import/load: `TOPBAR_FEE_TYPES` strips legacy `fee-map` / `route-opt` nodes — export UX note if user had them on map
- [x] Autosave snapshot: confirm `buildSnapshot` runs `normalizePersistedNodes` so `compareProviders` never lands in `localStorage`
- [x] `tidyDesk` — `setEdges` inside `setNodes` updater; check stale `edges` when rapid Tidy + add (`useDeskCanvas.ts` ~296)
- [ ] After Tidy, `scheduleFitNewNodes` 40ms timeout — verify fitView when corridor taller than viewport
- [x] `tidyDeskNodes` drops `tx-history` + `route-walk` — History still reachable via `DeskChromeMenu` / `TxHistoryBar`
- [x] `LANE_ORDER` lane 5 still lists retired `rpc-pulsechain` — align with `migrateLegacyRpc` (`tidyDeskLayout.ts`)
- [x] `laneFor`: `node.type === "entry"` vs shelf `entry-door` type — spot orphan lane-5 drops
- [x] New entry modules (`entries.ts`) — add to `ENTRY_IDS` / `LANE_ORDER[0]` or accept lane-5 pile
- [ ] `stackGap` for tall cards (trade 520, atlas 360) — regression when new DEX/LP faces ship
- [ ] Monte Carlo god-file watch: `tidyDeskLayout.ts` in `scripts/montecarlo-footguns.mts` — keep under warn LOC
- [x] `tidyAndWireDesk` + `mergeCorridorEdges` — corridor ids preserved; user `data.hand` on corridor rules kept (`corridorEdges.ts` ~315)
- [x] Tidy must not delete `money-*` edges (ids outside `CORRIDOR_EDGE_RULES`)
- [x] Unit tests for `latestMoneyMove` (dust skip, direction in/out, empty symbol) — `src/desk/moneyArrow.ts`, none today
- [x] Unit tests for `missingSignerProtocolEdges` — `SIGNER_PREF` pick + skip when no address
- [ ] `onConnect` — hand-drawn edges lack `data.hand`; only `onReconnect` sets `hand: true` (`useDeskCanvas.ts` ~135 vs ~142)
- [ ] Mark manual new connections `hand: true` so Blockscout does not overwrite user arrows
- [x] `useMoneyArrows` — dedupe `edgeFlow` helper; use `edgeFlowSymbol` from `moneyArrow.ts`
- [ ] Auto money edge `data: { money: true }` — label in UI? (`useCorridorFlowEdges` only shows `flow` string)
- [ ] Persist/export: strip或 retain `money` flag + `flow` on edges (import round-trip)
- [ ] `nodeMoneyAddress` — extend `CONTRACT_BY_ID` beyond PulseX/9mm/HEX/bridge (e.g. `trade-piteas`, doors with router)
- [ ] `isProtocolContractId` false for most shelf modules — document “story arrows only” vs contract-backed
- [ ] Signer set includes `tx-history` but card usually off-map — money auto-wire may ignore expected signer
- [ ] Blockscout fetch errors silent in `useMoneyArrows` — surface stale-arrow hint on RPC fail
- [ ] Limit parallel `fetchBlockscoutTokenTransfers` (cache per `query` exists; cap jobs when many edges)
- [ ] `address` null (no signer) — `useMoneyArrows` no-ops; shelf add Trezor/Watch copy should say arrows need address
- [ ] `DeskAppShell` `defaultEdgeOptions` gold `arrowclosed` vs corridor animated toggles — visual QA at minZoom 0.12
- [ ] `shelfOpen` default `true` — not persisted; optional `sessionStorage` for wide desk (`with-shelf` layout)
- [ ] `DeskChromeMenu` Tidy vs shelf Modules toggle — discoverability walk (novice lane U0)
- [ ] `DeskStrip` + `saveFlash` — autosave feedback when money edges mutate graph
- [x] `ModuleShelf.tsx` (~339 LOC) — extract tree body to `ui/shelfTree.tsx` before 360 (`WAVE-600.md` #8)
- [ ] Shelf search: `buildShelfTree` filter only — BACKLOG full-text stays killed; document substring behavior
- [ ] j/k nav requires open group+sub — expand shortcut or hint when subtree closed
- [ ] `deskFocusModuleId` scroll — only when on-map filter interactions; verify #64 with shelf closed
- [ ] Premier grid vs `PREMIER_IDS` — new “start here” modules need explicit list update
- [ ] `onMapCount` chip — locked network double-count rule matches user expectation
- [ ] `deskNodeTypes` — drift check: every `ModuleDef.make` `type` has entry in `src/desk/nodeTypes.ts`
- [ ] New node component — register in `nodeTypes` + `withFacingHandles` handles (`desk/withFacingHandles.tsx`)
- [x] `useCorridorFlowEdges` — money `flow` label vs `corridorEdgeBpsLabel`; no duplicate `e.label`
- [ ] Zoom &lt; 0.55 hides edge labels — money token symbol invisible until zoom in; accept or floor
- [ ] Multi-select &gt;1 hides labels (`selectedNodeCount`) — money flow hidden during lasso; document
- [ ] `App.tsx` wire-only — any new desk chrome state stays in `useDeskCanvas` + `DeskAppShell`, not App

_Explorer: [29da1ac1](29da1ac1-c338-460f-863a-50a400cdeba9)_

---

## Swarm 11 · Atlas ecosystem

- [ ] Wire `capitalApplyModuleIds()` into a real Suggest/Apply path — exported in `ecosystemCatalog.ts`, zero call sites in `src/`
- [ ] Restore or replace `deskFeeTallySuggest` — lab walk references it; only stub `CoinTradeSuggest.tsx` remains
- [ ] Connect `useDeskCanvas` `onStripAddModules` / `onStripRemoveModules` / `onStripFocusModules` to UI — handlers exist, no consumer in `DeskAppShell` / strip
- [ ] Implement **Add atlas** Suggest using `MODULE_REGISTRY` row `ecosystem-atlas` in `registryShelfExtras.ts`
- [ ] Implement **Add capital set** Apply via `capitalApplyModuleIds()` + `applyDeskModules.ts` (tidy + corridor wire)
- [ ] Audit capital set vs Phase-2 entry doors (Gibs, Peer, PulseLN, Umbra) — align with `ecosystemCatalogEntry.ts` + `deskFeeTallyHelpers.unscoredCapitalLabels`
- [ ] Confirm Umbra `capital: true` + `status: reported` belongs in capital Apply (chip currently requires **confirmed** only)
- [ ] Confirm Pulse Gate `capital: false` + `unverified` stays out of Apply — `entry-pulsegate` in `ecosystemCatalogEntry.ts`
- [ ] Replace hardcoded `unscoredCapitalLabels` id list with catalog `capital` flag scan — `deskFeeTallyHelpers.ts`
- [ ] Add `plstart` summary split in atlas header — 108 `ECOSYSTEM_CATALOG_PLSTART` rows dominate counts (~216 total vs walk’s 83)
- [ ] Atlas filter **Hide plstart / directory** — plstart rows are unverified-by-design (`ecosystemCatalogPlstart.ts` header)
- [ ] **Reported capital** chip (Umbra, Actuator, etc.) — `Confirmed capital` excludes `status: reported` in `EcosystemAtlasPanel.tsx`
- [ ] Persist `filterGroup` / `filterStatus` on node data — typed in `ecoDoor.defaultAtlasNodeData`, panel uses local state only
- [ ] Guard `EcosystemAtlasNode.onAddItem` for `unverified` — panel disables button; node handler only blocks `dead`
- [ ] Block duplicate **Ecosystem atlas** from `ecosystem-atlas-self` row — `wired: deep` + `moduleId: ecosystem-atlas` in `ecosystemCatalogAtlas.ts`
- [ ] Resolve `earn-icosa` / `earn-hedron` — catalog `moduleId` `hex-icosa` / `hex-hedron` vs shelf `eco-${catalogId}` in `shelfProductDoors.ts`
- [ ] Align `plan-lpranger` — `status: unverified` in `ecosystemCatalogShelf.ts` but droppable from shelf via `SHELF_PRODUCT_DOORS`
- [ ] Shelf drop should respect catalog `status` for eco-doors — `registryShelfExtras` ignores status
- [ ] Add `MODULE_REALITY` (or `inferStaticReality`) rows for `eco-*` shelf doors — minimap shows `unknown` (`minimapReality.ts`)
- [ ] Add `MODULE_REALITY` for Phase-2 entries if needed beyond `entry-*` → `door` infer — `reality.ts` has no explicit Gibs/Peer/Umbra rows
- [ ] Use or delete `atlasOnlyItems()` — dead export in `ecosystemCatalog.ts`
- [ ] Script: unique `id` across all `ecosystemCatalog*.ts` shards — no CI guard today (only partial `smoke-hedron-catalog.mts`)
- [ ] Script: every `SHELF_PRODUCT_DOORS.catalogId` resolves via `ecoById` + `moduleId` matches registry id `eco-${id}` or deep id
- [ ] Script: `capitalApplyModuleIds()` ⊆ `MODULE_REGISTRY` ids
- [ ] Wire `feeHopFromEcoItem` into fee map / RT scoring when `eco-*` on desk — hops live on node data only (`ecoDoor.ts`)
- [ ] Auto-wire `eco-door` nodes in `corridorEdges` / `mergeCorridorEdges` — no `eco-door` references in `fees/`
- [ ] Atlas node width: inline `style.width: 400` vs CSS `min-width: min(560px)` — `EcosystemAtlasNode.tsx` vs `base.4.css`
- [ ] Re-tune `.eco-atlas` / grid `max-height` (48vh/36vh) with 200+ cards — scroll tax after plstart merge
- [ ] Tidy lane pitch for atlas (`stackGap` 360) when capital doors + atlas coexist — `tidyDeskLayout.ts`
- [ ] `resetDesk` clears `ecosystem-atlas` + `eco-*` — confirm copy matches behavior (`useDeskCanvas.resetDesk`)
- [ ] Persist atlas-added `eco-*` / capital doors in desk snapshot restore — `deskPersist.ts` + load path
- [ ] ProveX rail atlas rows (7× `provex-rail-*` in `ecosystemCatalogDeep.ts`) — document **Select rail** vs new `bridge-provex` spawn
- [ ] Liberty atlas legs share `entry-liberty` **On map** — expected; add chip→`preferredSrcChain` parity note in atlas card tooltips
- [ ] Dead atlas rows (MEXC + 5× `group: dead` in `ecosystemCatalogAtlas.ts`) — group filter **dead** vs status **dead** UX
- [ ] `dex-9inch` `moduleId: eco-dex-9inch` + `status: reported` — shelf reality badge vs catalog status
- [ ] `watch-hsi` atlas row has no `moduleId`; shelf uses `eco-watch-hsi` — atlas **Add door** vs shelf drop parity
- [ ] `ECOSYSTEM_CATALOG_SHELF` earn tools use `moduleId: eco-*` pattern — verify all 17 `eco-*` ids exist in `MODULE_REGISTRY_EXTRAS`
- [ ] `ecosystem-atlas-self` should not appear in capital or default filters — meta row noise
- [x] Atlas **P2P · ProveX/Peer** shortcut — confirm group `p2p` includes all ProveX rails + Peer catalog rows
- [ ] Document capital vs atlas-only DEX (9inch, PHUX, …) — `wired: atlas` without shelf pin (`ecosystemCatalogAtlas.ts`)
- [ ] Desk Reach probes: map new entry doors (Gibs, Peer, PulseLN, Umbra) in `DESK_REACH_PROBE_TO_MODULE` if HTTP probe exists — `reality.ts` gap
- [ ] `filterSafeApplyIds` mentioned in lab — implement or rename to `capitalApplyModuleIds` only
- [ ] Typecheck test: importing `ecosystemCatalog` does not pull full `registry` cycle — `EcosystemAtlasNode` dynamic `import("./modules/registry")`
- [ ] Atlas summary counts: optional **droppable** vs **map-only** (plstart + unverified) in `EcosystemAtlasPanel` summary strip
- [ ] `hex-icosa` / `hex-hedron` deep modules: catalog feeNote points at shelf ids — keep atlas card copy in sync with `registryShelf.ts`

_Explorer: [41c80ffb](41c80ffb-8d9d-4518-b654-ee9af65f496d)_

---

## Swarm 12 · ABI & easy chain reads

- [x] `fetchContractFace` — wrap `getabi` in `coalesce` + `POLITE.blockscoutTtlMs` (match `lib/blockscout.ts`)
- [x] `fetchContractFace` — `getsourcecode` (or v2) to fill `contractName` (today always `null` in `faceFromAbi`)
- [ ] `abiFace.ts` — detect EIP-1967 proxy + fetch implementation ABI when proxy shell is useless (`ABI-FIRST.md`)
- [x] `AbiFacePanel` — explorer link `scan.pulsechain.com/address/{addr}` beside contract field
- [x] `AbiFacePanel` — show `views` list (expand/collapse), not only write count
- [x] `AbiFacePanel` — pick view → args → `eth_call` via desk `rpcUrl` + viem decode
- [x] `AbiFacePanel` — one-line result + revert/plain error (`fail soft` per `TODO-LIBRARY` I1)
- [x] `AbiFacePanel` — Enter submits dig; trim/normalize checksum address
- [ ] `AbiFacePanel` — optional “send to Clear-Sign backlog” hook from selected write name
- [x] `src/styles/reach.css` — grid styles for `.abi-face` / `.abi-write-list` (Desk Reach widescreen)
- [ ] `scripts/abi-face.mjs` — import shared logic from `abiFace.ts` (or shared `.mjs` split) — no duplicated parser
- [ ] `scripts/abi-face.mjs` — 429 backoff / polite parity with `politeFetch`
- [x] `abi-face.mjs` + desk — document in `ABI-FIRST.md` table row (CLI exit codes)
- [x] Shared `ethReadView(rpcUrl, address, abi, fn, args)` helper — viem encode/decode + `rpcCall` only
- [x] `rpcCall.ts` — add `eth_getBlockByNumber` / `eth_getBlockByHash` to `READ_METHODS` (Explorer polls, TTL coalesce)
- [x] `rpcCall.ts` — document `opts.user` vs default host budget in module scaffold (`TODO-LIBRARY` I3)
- [ ] `CoinsNode.tsx` — wire `fetchBridgedUsdcTotalSupply` when `usdc-bridged` selected (`PROTOCOL-READS` #76)
- [ ] `CoinsNode.tsx` — wire `digTopCoreWplsPair` line when HEX/PLSX selected (`PROTOCOL-READS` #72 · `WAVE-200` #92)
- [ ] `PROTOCOL-READS.md` — fix Coins-face claims vs current `CoinsNode.tsx` (HEX globals live on `HexFrontPanel` / Watcher)
- [ ] `hexGlobal.ts` pattern — extract mini template for “two eth_calls + panel line” (`TODO-LIBRARY` I3 example)
- [ ] `hexStakes.ts` — desk preset “read stakes for connected address” from ABI face / Explorer address
- [ ] `pulsexPoolRead.ts` — expose read-only “paste pair address → reserves” face (factory path already in lib)
- [ ] `liquidLoans.ts` / folds — optional pinned `eth_call` reads only where MCP is door (`PROTOCOL-READS` #74)
- [ ] `phiat.ts` — keep door-only; link MCP note on panel (`PROTOCOL-READS` #75)
- [ ] `omnibridgeFees.ts` — keep light; no full deposit watch poll (`PROTOCOL-READS` #78)
- [ ] `provexEscrow.ts` — honest “unverified · npm `@provex/abis`” path in ABI face error copy when scan fails
- [ ] `PhuxVaultFold` / `MaximusFold` — “open in ABI face” passes pinned vault/team address into Desk Reach dig
- [ ] `mintra.ts` / `phame.ts` — same dig shortcut from module folds (already call `fetchContractFace` server-side)
- [ ] `ExplorerNode.tsx` — “Dig ABI” deep-link or prefill into Desk Reach `AbiFacePanel` for pasted/ desk address
- [ ] `ExplorerNode` contract token pages — token contract → one-click ABI dig (reuse `explorerTokenUrl`)
- [x] Desk Reach — Blockscout `getabi` row on `/desk-reach` probe board (live ≠ HTTP 200)
- [ ] `serve-desk.ps1` portable stub — note ABI dig needs Vite dev (like full desk-reach)
- [ ] `vite-rpc-proxy.ts` — ensure `getabi` host not double-counted vs RPC host budget (scan API vs `rpcCall`)
- [x] `polite.ts` — `POLITE_DEBUG=1` logs for abi fetch coalesce hits (mirror `rpc` / `maybeLogPoliteStats`)
- [ ] Ban audit — grep `src/chain` for raw `fetch(` eth JSON-RPC; route through `rpcCall`
- [ ] Ban audit — grep chain modules for Blockscout URL without `politeFetch` / coalesce
- [x] `TODO-LIBRARY` I2 — recent/favorite contract addresses localStorage on Desk Reach
- [ ] `TODO-LIBRARY` I4 — export `fetchContractFace` shape for future MCP `abi_face` (JSON-stable)
- [ ] `TODO-LIBRARY` I4 — future MCP `contract_read` maps to shared `ethReadView` + desk RPC URL
- [ ] `SOVEREIGN-KIT.md` — cross-link `PROTOCOL-READS` table IDs to `src/chain/*.ts` files
- [ ] `CONTRIBUTING` snippet — “ABI-first module” checklist: dig → writes → `encodeFunctionData` → panel
- [x] Typecheck smoke — `AbiFacePanel` + new read helper after `ethReadView` extract
- [ ] `walk-audit.mjs` — include Blockscout getabi probe or document skip when offline
- [ ] Multicall — **defer** until a second consumer needs batch reads (document “not invented yet” in I1)
- [ ] INC dailyData on-chain range — **stay skip** unless subgraph lands (`PROTOCOL-READS` #73)
- [ ] Validator oracle read — **stay skip** until pinned contract in lab (`PROTOCOL-READS` #77)
- [ ] `registryShelf` — tag Desk Reach module description mentions ABI face under reprobe grid
- [ ] `reality.ts` desk-reach grade — verify Blockscout/API failures don’t false **live** on abi dig alone

_Explorer: [0adbd81f](0adbd81f-d6aa-4480-adf9-49162c332846)_

---

## Swarm 13 · Safety & assurance

- [x] Close **hours-020**: hard-block “copy counterparty as To” on dust rows in `WalletWatchTxs.tsx` (not title-only)
- [x] Close **hours-020**: if tokentx rows get a “use as To” action, refuse when `dustSuspect` (`blockscout.ts` / `moneyArrow.ts`)
- [x] Close **hours-021**: replace checkbox ack in `LookalikeAckGate.tsx` with typed middle-digit confirm per walk/README
- [ ] Or document checkbox ack as intentional and rewrite README/HOURS/fixer-queue **hours-021** to match code
- [x] Unit tests for `findLookalike`, `normalizeAddr`, `readTrustedDests` in `addressDefense.ts`
- [x] Unit tests for `isDustLikeInbound` thresholds in `blockscout.ts` (&lt;0.01 token, zero inbound)
- [ ] Wire `walk-audit.mjs` checks for `DEFENSE.md` shipped vs open (lookalike, dust hide, poison tip)
- [ ] `walk-audit.mjs`: flag panels with `confirmBroadcastLabel` but missing `clearSignFooter` / `ClearSignTxSummary`
- [ ] Close **DEFENSE.md** open item: ETH-home / non-Pulse send path same `TxRiskStrip` + middle verify as Pulse send
- [ ] Close **DEFENSE.md** open item: optional manual ENS / known-label book (no auto-trust)
- [ ] Extend `LookalikeAckGate` to any send/approve face that accepts a raw EOA (not only `WalletSendNode` + `WalletActionsPanel`)
- [ ] Add `TxRiskStrip` on write faces missing it (bridge claim, Liquid Loans, Powercity, Phiat, Omni, etc.)
- [ ] Audit every `canSign` panel: `ClearSignTxSummary` always stamps **Network · chainId** + explorer link
- [ ] Audit every `canSign` panel: `payTo` middle split (`splitAddrForVerify`) when human recipient ≠ contract `to`
- [ ] `rememberTrustedDest` after successful broadcast only — verify all paths in `clearSignFlow.ts` (no preview-only writes)
- [ ] Cap / surface trusted-dest book size (48) in UI so users know lookalike baseline is local
- [ ] Close **hours-085**: spam list / known-junk filter on bag — not only `!h.priced` in `PortfolioBagPanel.tsx`
- [ ] Bag toggle copy: distinguish **unpriced** vs **spam catalog** (walk says “dust and known junk”)
- [ ] Persist “show dust/spam” preference across refresh (session or localStorage)
- [ ] `TxHistoryNode.tsx`: tokentx dust tagging or link to Watch xfer list with same dust rules
- [ ] Tx history: never offer paste-from-row for inbound dust counterparties
- [ ] `ReceiveQrFace.tsx`: assert middle-verify visible at ~390px (walk G7 tape/QR claim)
- [ ] `ClearSignTxSummary.tsx`: full contract `to` with middle emphasis when no `payTo` (not only `shortAddr`)
- [ ] `confirmCopy.ts`: sweep inject vs Trezor vs Lab strings — no “Sign on device” for MetaMask (`HARDWARE-HONEST.md`)
- [ ] `signerLabel.ts` + desk chips: “Practice” / “software test · not hardware” on every trade/LP face (`TrezorWalletNode`, `WalletWatchControls`)
- [ ] Lab HD paths: grep for “Trezor” / “hardware” on non-`trezor` `addressSource` — fix stragglers
- [ ] Piteas / PulseX LP / 9mm: confirm Lab = preview-only footers on all sign faces (`HARDWARE-HONEST.md` rules)
- [ ] `RevokePanel.tsx`: unlimited allowance visibly labeled on clear-sign (B13 / hours-019 parity)
- [ ] `txRiskHints.ts`: document yellow strip as heuristic — matches `TxRiskStrip` “not a safety guarantee”
- [ ] `asyncTxRiskHints` failure modes: no silent empty strip when catalog/Dex fetch fails
- [ ] `SandboxBadge.sol` / `BADGE_CREATION`: user-facing label in Test Loop that badge deploy is lab-only, not product safety
- [ ] `embed-loop-bytecode.py` + `sandboxBadge.ts`: regen doc when bytecode changes (no drift)
- [ ] Shelf **safety** subgroup (`registryShelf.ts` / `shelfProductDoors.ts`): modules link to DEFENSE + poison tips
- [ ] Reality badges (`reality.ts`): safety modules don’t show `live` when path is door-only
- [ ] Desk Reach (`desk-reach`): HTTP probe ≠ on-chain — badge copy on safety shelf(B13)
- [ ] `no-silent-updates` / service worker: confirm desk has optional reload only (B13 todo)
- [ ] Agent/MCP: no broadcast without human — cross-check clear-sign still shown if assist is added later (TODO-LIBRARY G8)
- [ ] `fixer-queue.json`: mark **hours-020/021/085** done only when code + walk text agree
- [ ] `novice-walk.mjs` / route walk: add Swarm 13 assertions (lookalike gate, dust tag, bag hide default)
- [ ] `CONTRIBUTING.md`: pointer from safety PR checklist to `lab/DEFENSE.md` + `lab/HARDWARE-HONEST.md`
- [ ] Mobile send face: `WalletActionsPanel` poison hint + middle verify not below fold on wide layout (`ui-real-estate`)

_Explorer: [9176fc98](9176fc98-a64b-4f33-bf36-750c054e332c)_

---

## Swarm 14 · AI MCP OpenBB reports

- [x] Add `worker/` package skeleton: health, version, `list_commands` JSON (C1 · no desk import of Python)
- [x] Define `WorkerHealth` + `WorkerTable` types in `src/lib/workerContract.ts` matching lab C1 spine
- [x] Thin client `src/lib/workerClient.ts` — `fetch` localhost only via `rpcUrlPolicy`-style host allowlist
- [ ] Shelf module **Research rail** (`plan` / reference): badge **local** vs **live** from worker health (C1 · subject 15)
- [x] `START-HERE.md` + `INSTALL.md`: optional `uv pip install` worker; desk runs without it (G1)
- [ ] Scrape **AI offline** banner when worker missing — hide research extras only (G1)
- [ ] Package `openbb-pulsechain` provider (entry points, pin versions, Apache-2.0) (C2)
- [ ] Provider: Pulse token/pair OHLCV from public feeds + polite RPC (align `tapeFeed` / `hexChartFeed` shapes)
- [ ] Provider: HEX global + stakes-for-address reads aligned with `src/modules/hex.ts` / stake panels
- [ ] Register `obb.pulse` (or equivalent) namespace + smoke script in `worker/`
- [ ] Research panel: symbol/pair picker → table + handoff to Tape / HEX chart modules (C3)
- [ ] Dual-source row when worker OHLCV ≠ desk `tapeFeed` / snapshot (C3 doctrine)
- [ ] Worker-down path: Tape + `/hexchart/` snapshots unchanged (C3 fail-soft)
- [x] `lab/openbb/README.md`: publish a compatible second tiny pack (C4)
- [ ] Pack trust doc: hash + provenance; no unsigned remote code default (C4 · G2)
- [x] `schemas/` catalog: versioned JSON Schema per report slice (E3 · build order E5 first)
- [x] Schema: **desk snapshot** — strip secrets from `DeskPersistV1` + module ids + `deskQuoteBus` stamp summary
- [ ] Schema: **portfolio bag** — wallet-watch balances + `walletWatchCsv` columns
- [ ] Schema: **fee corridor** — reuse `FEE_SCHEMA_VERSION` / `FeeMapPanel` export shape
- [ ] Schema: **HEX stakes** — globals + address stakes from hex module reads
- [ ] Schema: **walk pack** — extend `route-walk.ts` kinds toward TODO-LIBRARY D (`kind` + module id + params)
- [x] Schema: **provenance block** — chain id, rpc host, sources[], pack hash, generator version (E2)
- [x] `reports/` allowlisted dir + desk setting; refuse writes elsewhere (E4 · G2)
- [ ] Desk **Export report bundle**: selected nodes → JSON + CSV + MD summary (E2)
- [ ] MD templates: portfolio, HEX stakes, vault/loan health, fee corridor, walk audit (E2)
- [ ] Template disclaimer footer from G9 — tools & data, not advice (G9)
- [ ] PNG/SVG optional export from HEX chart / Tape canvases for decks (E2)
- [ ] MCP on worker: `list_modules`, `read_table`, `get_ohlcv`, `get_positions` (E3)
- [ ] MCP: `write_report_md` → `reports/` with template id + provenance injection (E3 · G9)
- [ ] MCP: `list_reports` / `read_report` for revise loops (E3)
- [ ] MCP: `run_audit` on share pack spot-check vs desk RPC (E3 · D3)
- [ ] MCP: `audit_module` / `abi_face` — wrap same contract as `src/chain/abiFace.ts` + Desk Reach (I4 · H3b)
- [ ] MCP read tools use desk-selected RPC from persisted strip / corner (J4 · `deskPersist` `rpcUrl`)
- [ ] MCP cap: rate limits + log volume (G4 · polite defaults from `src/lib/polite.ts`)
- [ ] MCP tool allowlist manifest; **no** `sendTx` / broadcast (G11)
- [x] `lab/CONNECT-MY-AI.md`: localhost worker URL, schema catalog path, iron-box policy (E3 · G11)
- [ ] Read-only **desk AI snapshot** endpoint or export hook — structured open modules, no keys (E3)
- [ ] Worker MCP bridges OpenBB tables → same JSON schemas as desk export (C + E spine)
- [ ] Document dual rail: vault PulseChain MCP for deep RO research; desk/worker for equal-install locals (`lab/LIQUID-LOANS.md`, `WalletWatchStatus` MCP-only note)
- [x] Smoke: `scripts/smoke-worker-health.mjs` + typecheck gate in CI
- [ ] Smoke: agent tool list assertion — no sign/broadcast tools registered (G11)
- [ ] Wire `localAgg` + stamped quotes into fee report template (E1 fees/routes)
- [ ] Ecosystem atlas counts → reference section in MD export (`EcosystemAtlasPanel` statuses)
- [ ] `clearSignFlow` / canSign modules — report lists write-capable modules without calldata secrets (G8)
- [ ] Generalize **save desk as walk** from current layout + `RouteWalkPoster` story (D1 · `route-walk-cex`)
- [ ] Attach OHLCV/bag snapshots to walk export using provenance + content hash (D2 · E1 shared packs)
- [ ] Research reads for bridge/DEX quotes read-only in OpenBB provider (C2 optional)
- [x] `vite.config.ts` dev proxy stub for worker port (localhost only) alongside existing RPC/hexchart proxies
- [ ] CONTRIBUTING: module authors declare `schemaId` + read helpers for H3b audit diff (I3)
- [ ] Quarterly prune checklist entry: worker/OpenBB deps pinned, no silent float (G10 · `no-silent-updates`)

_Explorer: [f2e4ca49](f2e4ca49-fc45-437b-a35b-29a4ccf3a190)_

---

## Swarm 15 · Share walks & data packs

- [x] Add `src/modules/walkPack.ts` — `WalkPackV1` envelope (`v`, `walk`, `data?`, `provenance`) separate from `DeskPersistV1` in `deskPersist.ts`
- [x] Extend `RouteWalkKind` in `route-walk.ts` with `stake` · `lend` · `chart` · `data` per `lab/TODO-LIBRARY.md` D1
- [x] Walk step shape: `id` · `kind` · `label` · `detail` · optional `moduleId` · `params` hints (no forced calldata)
- [x] Export `WALK_KIND_ALLOWLIST` + `rejectUnknownWalkKinds()` — mirror G2 pack allowlist in `lab/TODO-LIBRARY.md`
- [ ] Seed built-in walk `route-walk-cex` from `ROUTE_WALK_STEPS` + map each step to `stampCexWalk` module ids (`useDeskCanvas.ts` L326–331)
- [ ] Second built-in walk **exit roundtrip** — steps derived from `userRoundTrip.ts` / `roundTripHops.ts` outbound cues (`deskFeeTallyHelpers.ts` `exitLegNextHop`)
- [ ] Built-in **capital set** walk — ordered `capitalApplyModuleIds()` from `ecosystemCatalog.ts` (confirmed/reported only; skip dead/unverified)
- [x] `src/ui/WalkPackPoster.tsx` — generic checklist grid; reuse `route-walk.css` chip layout from `RouteWalkPoster.tsx`
- [x] Refactor `RouteWalkPoster.tsx` to render from `WalkPackV1.walk.steps` when passed; default = `ROUTE_WALK_STEPS`
- [ ] Optional walk poster on shelf row / atlas card — collapsed Details, not a map node (keep `tidyDeskLayout.ts` ROUTE_WALK_ID filter as retired-map guard)
- [ ] Wire `stampCexWalk` to `DeskStrip` — **Coinbase path** button beside empty-desk copy (`deskFeeTally.ts` “Coinbase path” / `DeskStampButton` pattern)
- [ ] Wire **Find path** strip affordance → shelf focus or capital-walk picker (today text-only in `deskFeeTallyHelpers.ts` L160; API `stampCexWalk` unused in `DeskAppShell.tsx`)
- [ ] Expose `onStripAddModules` + `ensureLocked` on `DeskAppShell` for **Apply capital walk** batches (`applyDeskModules.ts` + `placeNearFlow.ts`)
- [ ] **Save desk as walk** in `DeskChromeMenu.tsx` — derive ordered steps from on-map module ids + lane sort in `tidyDeskLayout.ts` (positions not required in walk file)
- [ ] Walk export via existing `downloadJson()` in `deskPersist.ts` — filename `pulse-walk-*.json`
- [ ] Walk import file input (accept `.json`) — validate pack → `applyDeskModules` + `mergeCorridorEdges` (`useDeskCanvasStripHandlers.ts`); never call clear-sign / Connect
- [ ] Pack import: strip private fields — desk `address` · `derivationPath` · lab mnemonics from `DeskPersistStrip` if user embeds desk by mistake
- [x] Envelope type guard: reject raw `DeskPersistV1` passed as walk without `walk` object (`validatePersist` stays desk-only)
- [x] Bump path: `WalkPackV1` `v: 1` + `importWalkVersionNotice()` parallel to `importDeskVersionNotice()` in `deskPersist.ts`
- [x] Chain gate on pack: `provenance.chainId` must match `EXPECT_DESK_CHAIN_ID` (369) — same spirit as `importChainIdRejectReason()`
- [x] Attach optional **data pack**: embed `DeskBagSnapshot` shape from `portfolioBagCache.ts` (v1 holdings + `source` + `at`)
- [ ] Attach optional **corridor** blob — reuse `corridorExportPayload()` from `fees/corridorStorage.ts` (FEE_SCHEMA_VERSION)
- [x] Provenance block on every export: `generatedAt` · `generator` (`pulse-sandbox` version) · `chainId` · `sources[]` · content `sha256`
- [x] `src/lib/packHash.ts` — stable JSON stringify + SHA-256; show hash on poster summary + import confirm
- [ ] Desk export menu item **Export walk + data** — toggles bag snapshot + corridor when Fee Map / Portfolio nodes on map
- [ ] Import UX: show pass/warn/fail **audit badge** before Apply when `audit` block present (D3)
- [x] `src/lib/walkPackAudit.ts` — spot-check N rows: bag totals vs live `buildDegradedBagSnapshot` / watch RPC (`PortfolioBagPanel.tsx` path)
- [ ] Audit spot-check: last stamped quote `at` + `amountOutWei` on DEX nodes vs fresh `deskQuoteBus` read (warn if stale > threshold)
- [ ] Audit spot-check: sample `eth_call` via `rpcCall.ts` for declared contract reads in pack provenance (polite slot)
- [ ] On audit **fail** — offer “use pack for view only” vs “refresh live pulls”; never treat pack as signing authority (D3 · G2)
- [ ] On audit **pass** — chart/table modules may bind pack tables without re-fetch (document in walk step `kind: "data"`)
- [x] `lab/walks/fixtures/walk-pack-cex-v1.json` — golden file round-trip with built-in CEX steps
- [x] `lab/walks/fixtures/walk-pack-malicious-kinds.json` — import must reject unknown `kind` (G2 test case)
- [x] `scripts/smoke-walk-pack.mjs` — parse fixtures + hash stable + allowlist rejects bad kinds (parallel `smoke-strip-last-quote.mjs`)
- [ ] `scripts/walk-audit.mjs` — flag when `deskFeeTally` advertises “Find path” / “Coinbase path” but no strip button wired
- [ ] Document share flow in `lab/TODO-LIBRARY.md` D4 — file export/import first; desk menu paths match corridor Export/Import (`FeeMapPanel.tsx` + `DeskChromeMenu.tsx`)
- [ ] Short **share code** phase-2: base64url compress `WalkPackV1` JSON in clipboard paste field (D4 optional; file path ships first)
- [x] Walk gallery stub in `lab/walks/` — index featured/kill tags for CEX · exit · capital packs (G6 curation hook)
- [ ] Capital walk Apply respects `capitalApplyModuleIds()` filter — ProveX/Umbra unverified stay atlas-only until catalog status fixed (`lab/walks/2026-11-28-atlas-capital-todos.md`)
- [ ] Align walk story with off-desk bank steps — poster copy cites `DEFAULT_ONRAMP_FEES` / door law from `onramp.ts` (G3 fiat honesty)
- [ ] Import walk + desk merge policy: import walk **replaces** corridor modules listed in steps or prompts “Replace map?” (`parseImportFile` alert style)
- [ ] Persist last opened pack hash in localStorage for “same pack” audit skip within session (optional RPC relief per G4)
- [ ] Typecheck: `walkPack.ts` consumed by poster + import only — no circular import from `deskPersist.ts` body
- [ ] CONTRIBUTING note: walk authors must not embed `canSign` auto-apply or treasury addresses — human still confirms (G11 · dont-pretend)

_Explorer: [55c78d24](55c78d24-4954-4531-9696-aa131837631c)_

---

## Swarm 16 · Third-party protocol modules

- [ ] Add `trustTier: "first-party" | "community"` (default first-party) to `ModuleDef` in `src/modules/registryTypes.ts`
- [ ] Add optional `manifest?: ModuleManifest` on `ModuleDef` (protocol, contracts, abiHashes, permissions, version, kill_if)
- [ ] Extend `ModuleKind` union only when `src/desk/nodeTypes.ts` gains a matching `deskNodeTypes` key
- [ ] Document author seam: `src/modules/<id>.ts` constants + `*Node.tsx` + `src/ui/*Panel.tsx` + optional `src/chain/*`
- [ ] CONTRIBUTING: “Add your protocol” section wired to `npm run check` gate (typecheck + hygiene)
- [ ] `npm run scaffold:module` stub — panel, chain read file, registry row template, reality row stub
- [ ] CI/hygiene script: duplicate `MODULE_REGISTRY` ids fail `npm run lint`
- [ ] Hygiene script: every `ModuleKind` in registry has `deskNodeTypes[kind]` and reverse orphan kinds warn
- [ ] Hygiene script: optional modules missing `group`/`subgroup` fail (locked `network-pulsechain` exempt)
- [ ] Split `registryShelf.ts` (~469 LOC) before next third-party row — extract trade/earn block or script-enforced cap
- [ ] Keep buy rows in `registryShelfBuy.ts` and tail doors in `registryShelfExtras.ts` — no fourth monolith
- [ ] Community rows live in `src/modules/community/` + `registryShelfCommunity.ts` merged last in `MODULE_REGISTRY`
- [ ] `ModuleShelf.tsx`: collapsible **Community** tree (separate from `SHELF_GROUP_ORDER` job trees)
- [ ] `ShelfRow` / premier grid: badge **C** (community) beside reality L/D/· marks
- [ ] Filter pill `community-only` in `src/ui/shelfFilters.ts` alongside live/door/local
- [ ] Community modules default `trustTier: "community"` + `notes` prefix `community · unreviewed`
- [ ] `capitalApplyModuleIds()` in `ecosystemCatalog.ts`: exclude any `trustTier === "community"` until audited pass
- [ ] Atlas Suggest Apply: block `EcoStatus === "unverified"` **and** shelf module `trustTier === "community"` without audit
- [ ] `canSign: true` community modules: shelf add shows one-line “unaudited writes” confirm
- [ ] Example read-only community module (single `eth_call` via `rpcCall` / polite helpers)
- [ ] Example write community module (one `ClearSignPlan` in `src/lab/clearSignFlow.ts` pattern, Hoodi-style)
- [ ] Point examples at `grid-bot.ts` (plan, `canSign: false`) and `hoodi-swap.ts` / `test-market.ts` (lab writes)
- [ ] `entries.ts` pattern doc: third-party **doors** stay `entry-door` + `MODULE_REALITY` door — not fake live
- [ ] `shelfProductDoors.ts` / `eco-${catalogId}` pattern doc for catalog-backed community doors
- [ ] `reality.ts`: require `MODULE_REALITY[id]` or `inferStaticReality` for every community id (no permanent `?`)
- [ ] New community ids register Desk Reach target when they claim `live` (`lib/deskReachTargets.ts` row)
- [ ] `useDeskCanvas.ts` `requires[]` documented for community bundles (Trezor suite pattern)
- [ ] `deskPersist.ts` restore: unknown module id on saved desk → strip row + toast (no ghost nodes)
- [ ] `nodeMoneyAddress.ts` / fee map: community modules opt-in to corridor tally, not auto-wired
- [ ] `src/chain/abiFace.ts` wrapper `auditContractManifest(addr, expectedAbiHash)` → pass/warn/fail
- [ ] H3b runner: re-run manifest `eth_calls` on desk RPC (or mini RPC when `lite-rpc` attached per J3)
- [ ] H3b: compare clear-sign `to`/`data` encoders to manifest spender/router list (grep `ClearSignPlan` steps)
- [ ] H3b: reality claim probe — Desk Reach pattern for door vs live (`/desk-reach` vite proxy parity in zip)
- [ ] H3b: permissions — `canSign: false` modules must not import `signAndBroadcastDesk` / arm plans in panel
- [ ] H3b: manifest external URLs allowlist; flag teleports not in manifest
- [ ] `src/ui/ModuleAuditPanel.tsx` (or shelf row Details): one-click report pass/warn/fail + copy MD
- [ ] Persist last audit snapshot per module id (version + hash) for diff view on re-audit
- [ ] Desk chrome button **Audit all community on map** — batch H3b, write `lab/module-audit-last.json` (gitignored)
- [ ] Fail/warn audit → keep `trustTier: "community"`; pass → `reviewedAt` + optional promote to `first-party` (human gate)
- [ ] `walk-audit.mjs`: finding when `registryShelf.ts` crosses 500 lines or community file missing from hygiene
- [ ] `smoke-hedron-catalog.mts` pattern: smoke asserting community example `moduleId` ↔ catalog row if linked
- [ ] Vite `/module-audit?moduleId=` JSON endpoint for agents (read-only, no broadcast)
- [ ] Pulse home `Helpful community tools` (`PulseHome.tsx`) links only **audited-pass** community modules, not raw URLs
- [ ] `.env.example`: community module API keys optional — shelf appearance never gated on secrets (H3)
- [ ] Non-goal enforced in lint: no dynamic `import()` of remote module URLs in `src/modules/*`
- [ ] `lab/PROTOCOL-READS.md` cross-link: declared reads list is H3b input surface for authors
- [ ] `lab/TODO-LIBRARY.md` H1–H5 IDs in todo titles (`H3b-…`) for swarm merge back into library file
- [ ] Dead community module path: `shelfHide: true` + atlas `dead` status without deleting persisted desks
- [ ] Document `ModuleKind` “blank” escape hatch for experimental community faces before new node type ships

_Explorer: [d83d825f](d83d825f-a91e-46c6-8085-fb3ae9ce07e0)_

---

## Swarm 17 · Lab & testnet

- [ ] Document Foundry requirement in `lab/README.md` (link `lab/ANVIL.md` + `lab/EXIT-BREAK.md` for fork gotchas)
- [ ] Add `lab/README.md` section: Pulse testnet (943) vs Hoodi (560048) vs Anvil (369 fork) — three different lab chains
- [ ] Network RPC picker: paste/copy path for `LAB_ANVIL_SCRIPT` (`scripts/lab-fork-swap.ps1`) when Anvil probe is down
- [ ] Surface `-KeepAnvil` in desk hint when Reach row `Local :8545` is down (desk does not auto-start Anvil per `lab/ANVIL.md`)
- [ ] Desk Reach: document that `:8545` row expects chainId 369 (Lite vs Anvil share port — `deskReachTargets.ts`)
- [ ] Run `npm run smoke:anvil-clearsign` in FIXER smoke block when Anvil is up (`lab/walks/FIXER.md`)
- [ ] Run `npm run smoke:anvil-clearsign -- --broadcast` on fork and record hash in `lab/smoke-last.json`
- [ ] Wire `npm run lab:blast` into lab smoke notes (native + WPLS wrap via `anvilSimBroadcast`)
- [ ] `scripts/lab-fork-swap.ps1`: fail loudly if `cast send` swap fails; document HEX `balanceOf` skip when `eth_call` breaks
- [ ] `montecarlo:footguns` — keep `anvilSim.gateRejectsForeign` green (`lab/montecarlo-last.json`)
- [ ] `signDeskTx.ts`: Lab preview on Pulse 369 refuses broadcast unless RPC is `127.0.0.1:8545` + Anvil #0
- [ ] PulseX / Piteas / 9mm faces: “Broadcast on Anvil (sim)” only when `canAnvilSimBroadcast` — label matches `lab/HARDWARE-HONEST.md`
- [ ] `confirmCopy.ts` Lab footer matches Anvil path (“Network → Anvil :8545 + Practice money”)
- [ ] `LabRpcChainWarn`: practice-money RPC chainId mismatch warn stays visible on wrong fork
- [ ] Lab HD never routes through Connect / Trezor (`dont-pretend` — ENTRY-BREAK)
- [x] ENTRY-BREAK: first-run strip after Wallet + PulseX — Suite → Init Connect → Get address → re-Quote → Swap (Trezor)
- [ ] ENTRY-BREAK: disabled Swap copy names blocker (no address vs Suite vs quoting) via `TrezorWalletNode` status
- [ ] ENTRY-BREAK: spawn/focus Suite offset when Wallet added (Init Connect not buried under overlaps)
- [ ] ENTRY-BREAK: optional nudge to re-Quote after Trezor address lands (gas empty if quoted early)
- [ ] Catalog: **Test market** (`trade-test-market`) law matches `test-market.ts` — deploy · pool · buy · sell on 943
- [ ] `TestMarketPanel`: wrong-chain gate + **Use Pulse testnet** arms chainId 943 (`PULSE_TEST_CHAIN_ID`)
- [ ] `TestMarketPanel`: replace “Connect the Trezor first” with `missingSignerHint()` (injected OK on 943)
- [ ] `TestMarketPanel`: persist `TEST_MARKET_STORE` per owner — resume `need-pool` / `need-buy` / `need-sell` after refresh
- [ ] `TestMarketPanel`: gas-short hint when `bag.pls < reserve` before deploy/LP steps
- [ ] `TestLoopPanel`: only mounts after SAND token exists — gate copy explains prerequisite round trip
- [ ] `testLoop.ts`: `EXACT_VALUE_CAP` (0.05 PLS) blocks bad exact-out quotes — surface error in UI not silent skip
- [x] `TestLoopPanel`: all revoke steps (`revoke-sand/tax/wpls/lp`) reach `shipped` and show “Loop finished…” copy
- [ ] `deskStripCue` / `testSessionFace`: strip shows “test market in progress” / “test loop finished” on 943
- [ ] `RevokePanel` + `testnetRevokeWatch.ts`: scan TEST_ROUTER + deployed SAND/tax from localStorage on 943 only
- [ ] Network “Show testnets”: 943 visible; warn that mainnet DEX cards wait (`deskStripCue` MAINNET_WAIT)
- [x] Hoodi shelf `trade-hoodi` — law: wrap ETH → WETH → vault shares (`hoodiSwap.ts` addresses pinned)
- [ ] `HoodiSwapPanel`: wrong-chain message — no arm button (add **Switch to Hoodi** like test market?)
- [ ] `HoodiSwapPanel`: step machine wrap → approve → deposit; gas-short blocks wrap when ETH low
- [ ] `hoodiSwap.ts`: document `rpc.hoodi.ethpandaops.io` + no Uniswap ETH pool on 560048 in module notes
- [x] Hoodi uses Connect/injected clear-sign — not Lab Anvil sim (`HOODI_CHAIN_ID` ≠ 369)
- [ ] `smoke:anvil-clearsign` case list stays in sync when new `prepare*` plans ship (PulseX, LL, Omni, farm, Phux, …)
- [ ] Expand `smoke-anvil-clearsign.mts` sim pass: log simOk/simFail ratio; fail CI only on encode errors not fork state warns
- [ ] `B20 · Lab & testnet` in `lab/TODO-LIBRARY.md`: split Hoodi / test market / test loop / Anvil into checkable sub-rows
- [ ] `LIBRARY-SUBJECTS.md` § lab: “practice money labeled” — reality badge `live` on hoodi + test-market (`reality.ts`)
- [ ] Novice queue: Anvil tutorial card done — verify desk copy still says “practice money · never your seed”
- [ ] `lab/ENTRY-BREAK.md` + `lab/EXIT-BREAK.md` linked from sovereign kit (`lab/SOVEREIGN-KIT.md`) broadcast section
- [ ] Hygiene: grep forbid Anvil #0 private key outside `anvilKeys.ts` + scripts (fork script exception documented)
- [ ] Typecheck + lint after touching TestMarket/TestLoop/Hoodi panels (`desk-ship` bar)
- [ ] `smoke-wallet-matrix.mjs` keeps `anvilSimBroadcast` probe on `:8545` (down = warn not fail)
- [ ] Document testnet faucet / fund path for 943 in lab README (operator must hold test PLS — no desk faucet)
- [ ] Test loop `planRevoke` labels appear in ClearSign summary — spender is TEST_ROUTER on each token
- [ ] After test loop `shipped`, both pools “stay open” per hint — document cleanup is human (no desk reset tx)

_Explorer: [45df54bf](45df54bf-4d1e-411d-bdbf-6110701d6dd5)_

---

## Swarm 18 · Mobile & UX

- [ ] **C01** · `pulse-home.css` @390×844: hero + markets stage screenshot; no double-scroll control theater
- [ ] **C02** · Remove `ph-tools .tape-controls:nth-child(4){display:none}` at 720px; Sort always tappable (Gainers/Losers/Vol)
- [ ] **C02** · Add compact Sort `<select>` or bottom sheet on ≤390 when pill rail overflows
- [ ] **C03** · When `ph-links{display:none}`: hamburger or icon row keeps Stats · Bubbles · Desk · Get Started
- [ ] **C03** · Sticky nav `href="./"` Desk survives Vite base + `github.io` demo path (`DeskAppShell` publicDemo)
- [ ] **C04** · `@media (720–1100)` in `pulse-home.css`: stage-head stacks title above tools without triple wrap
- [ ] **C05** · Featured chart height ladder: desktop ~360px · tablet ~260px · phone ≤168px (BACKLOG C05)
- [ ] **C06** · Sort/range/quote pills `min-height:44px` + `min-width:44px` on tape + desk topbar buttons
- [ ] **C06** · `tape.html` Buy/Trade tile actions ≥44px hit area (`tape-page .tape-actions`)
- [ ] **A05** · `ph-nav` 1440 + 1100: Day/Block strip + Get Started no collision (`ph-live` vs brand)
- [ ] **A03** · Regression: `a.ph-go` / `button.ph-go` computed color `#111` on white (already commented in CSS)
- [ ] **H04** · `PulseNetBg` + `PulseType` respect `prefers-reduced-motion` (static hero line, no mesh anim)
- [ ] **F04** · `ph-tools-row` `auto-fill` minmax tuned for 1440 so eight tools fill width (BACKLOG F04)
- [ ] **F04** · `ph-grid` get-started cards: 2–3 columns on wide, 1 col only below 720
- [ ] **F04** · `ph-contracts` grid: stop 340px min forcing single column on mid-width tablets
- [ ] **I05** · Golden screenshots folder `lab/clone/shots/` 1440×900 + 390×844 tape + desk
- [ ] **J04** · Lighthouse pass on `tape.html`; file perf/a11y notes in `lab/clone/`
- [ ] **D06** · Bundle analyze: `tapeMain` vs desk `App` chunk sizes; document tape-only win
- [ ] **G7** · README one-line: v1 = desktop operator first; phone = board + deep-link, not full canvas
- [ ] **G7** · Shelf label or chip: “Best on wide screen” until desk mobile slice ships
- [ ] Desk **`base.2.css`**: `@media (max-width:900)` `with-shelf` stacks shelf above canvas (no 200px squeeze)
- [ ] Desk **`base.2.css`**: breakpoints sync `--shelf-col` with `ui/PLAYBOOK.md` workspace grid rule
- [ ] **`shelf.css`**: shelf module rows / premier buttons touch-friendly when stacked layout on
- [ ] **`topbar-primary`**: narrow viewport hides RpcCorner custom input behind summary (keep chain badge)
- [ ] **`DeskSignerMenu`**: signer + connect controls don’t overflow off-screen at 390px
- [ ] **`DeskChromeMenu`**: ⋯ menu body `max-height` + scroll; TxHistory + InstallPwa reachable on phone
- [ ] **`InstallPwa`**: optional tape.html manifest link or cross-link “Install desk” from tape nav
- [ ] **`DeskStrip`**: status row horizontal scroll or wrap at 720 without clipping fee-face
- [ ] **`flow-nodes.2.css`**: `portfolio-bag-grid` / `coin-grid` audit on 1280×720 — fill width, no void right
- [ ] **`trade.3.css`**: `nine-mm-extras-grid` uses `auto-fill` on wide trade node faces (PLAYBOOK)
- [ ] **`flow-nodes.4.css`**: fee/ramp peer grids `minmax` pass — no single 560px column on ultrawide
- [ ] **React Flow**: minimap + controls offset when shelf open on short viewports (`DeskAppShell`)
- [ ] **`TapeBoard.tsx`**: sort state in URL `?sort=gainers` for share + reload (pairs J03 slice)
- [ ] **`PulseHome.tsx`**: expose Sort on phone via dedicated row (not only desktop `ph-tools` strip)
- [ ] **`PulseHome.tsx`**: `ph-filter` full-width on ≤390; don’t compete with horizontal tool scroll
- [ ] **`tape.css`** (standalone tape node): responsive breakpoints aligned with `pulse-home.css` tokens
- [ ] **`bubbles.css`**: stage `min-height:720px` → phone ladder like BACKLOG C05 (`BubblesPage` height prop)
- [ ] **`BubblesRankRail`**: rank rail collapses under stage on ≤720 (widescreen side-by-side only)
- [ ] **`bubbles.html`**: nav link back to tape + desk with same mobile nav pattern as PulseHome
- [ ] **Hex chart panel** (`hex-chart.css` grid): 2-col on wide node, 1-col stack on narrow module width
- [ ] **Black first paint**: `index.html` + `tape.html` inline `#000` — verify no white flash on slow 3G
- [ ] **`theme-color`**: desk gold vs tape black — document intentional split in CONTRIBUTING
- [ ] **Keyboard legend** (`ph-foot`): visible on desktop; collapsed “Keys” details on phone (BACKLOG E03)
- [ ] **Hotkeys** in `PulseHome`: don’t steal focus when soft keyboard open; gate like input tag check
- [ ] **`ModuleShelf`**: search input + filter chips usable with on-screen keyboard (no canvas jump)
- [ ] **`walk-audit.mjs`**: add rule — desk CSS must declare ≥1 `@media` or flag `desk-no-responsive`
- [ ] **`lab/clone/queue.json`**: open tickets for C01–C06 IDs matching BACKLOG Domain C
- [ ] **Ship checklist** (`ui/PLAYBOOK.md`): tape stranger finds Desk CTA in 3s at 390 and 1440
- [ ] **`tidyDeskLayout`**: after tidy on narrow canvas, nodes stay in viewBox (no off-screen pile)
- [ ] **PWA standalone**: `display-mode: standalone` tape vs desk — test safe-area insets on iOS
- [ ] **Clear-sign faces**: swap quote panels readable at 390 without horizontal clip (`trade.3.css` columns stack)
- [ ] **QR / receive** (wallet modules): font size + padding pass per TODO-LIBRARY G7 ~390px
- [ ] **Community tools** copy: one-line “Open desk” secondary on each `ph-tool` card mobile
- [ ] **Reduced padding theater**: `ph-stage` margin-top on phone doesn’t bury first tape tile below fold
- [ ] **Widescreen desk empty check**: crop right 40% of shelf+canvas — no dead black except canvas margin (ui-real-estate)
- [ ] **`registryShelf` pulse-tape**: shelf card teases tape.html; mobile shelf shows same link as nav Desk
- [ ] **Contrib**: CONTRIBUTING.md “Phone night playlist” → C01→C06 order from BACKLOG
- [ ] **Typecheck gate**: any responsive CSS change ships with `npm run typecheck` green (desk-ship rule)

_Explorer: [72a455e4](72a455e4-af5d-4a89-84c7-d30c77cb807d)_

---

## Swarm 19 · Own mini RPC

- [ ] `lab/TODO-LIBRARY.md` **J1**: Desk **Start / attach mini RPC** (local) with health + chainId 369 — today only probe/arm buttons in `LiteRpcPanel.tsx`; no start/stop
- [ ] **J1**: RpcCorner one-click → `http://127.0.0.1:8545` when Lite probe OK (today corner paste only; `START-HERE.md` L26)
- [ ] **J1**: UI badges **mini RPC (yours)** vs **public** vs **Anvil lab fork** — Network entry still `Anvil lab :8545` in `rpc-endpoints.ts` L37; Desk Reach lumps `Lite or Anvil` (`deskReachTargets.ts` L168)
- [ ] **J1**: `START-HERE.md` + `INSTALL.md` — mini RPC first-class optional install (G1 L26); zip path honest about portable `serve-desk.ps1` local :8545 allowlist
- [ ] **J1**: Soft fail G1 — desk works on public when mini off; verify failover skips lite hosted (`rpcFailoverCandidates` L121–124)
- [ ] **J2**: SHORTLIST doc — DevJuyoung Lite (pinned), full node, snapshot sync, **cache-proxy** option; pick one default; honest “cache ≠ sovereign full” (`TODO-LIBRARY.md` J2 L459–463)
- [ ] **J2**: `scripts/lite-rpc-start.ps1` / `lite-rpc-stop.ps1` / `lite-rpc-health.ps1` wrapping compose — mirror `lab-fork-swap.ps1` pattern; desk never auto-starts (law in `lite-rpc.ts` L15)
- [ ] **J2**: Pin Lite compose + image digests; no silent binary auto-update (no-silent-updates)
- [ ] **J2**: Disk/sync expectations on Lite RPC card (~GB line exists L93; add sync lag / prune honesty)
- [ ] **J2**: Resolve **:8545 collision** — Anvil lab vs Lite mini on same socket (`rpc-endpoints.ts` L31–33, L70); document mutual exclusion or separate default port
- [ ] **J2**: Anvil stays **lab** — `lab/ANVIL.md`, `anvilSimBroadcast.ts` gate; mini RPC path for **real Pulse reads** only
- [ ] **J3**: Extra localhost ports in `rpcUrlPolicy.ts` + `vite-rpc-proxy.ts` + `serve-desk.ps1` allowlist if Lite moves off 8545
- [ ] **J3**: `scripts/emit-rpc-allow-hosts.mts` + portable pack regen when hosts change
- [ ] **J3**: Polite layer on local mini — `rpcCall.ts` still uses `waitRpcHostBudget` / `withRpcSlot` against own node
- [ ] **J3**: Section **I** — shared multicall helper + modules prefer desk RPC when `isLocalRpc` and chainId 369 (multicall mostly ad hoc in `nineMm.ts` today)
- [ ] **J3**: `lib/gasLive.ts` gas strip — prefer mini RPC when attached (`PREFERRED-DESK-APIS.md` L35)
- [ ] **J3**: Wallet Watcher balances — route heavy reads via mini when armed (`PREFERRED-DESK-APIS.md` L34)
- [ ] **J3**: `chain/hexStakes.ts` stake reads via mini when present (`PREFERRED-DESK-APIS.md` L20)
- [ ] **J3**: PulseX / 9mm on-chain quotes via `/rpc-proxy` — no bypass to public when mini armed
- [ ] **J3**: Pack audit **D** — option to treat mini RPC as source of truth for spot-checks
- [ ] **J3**: Module audit **H3b** — declared `eth_call` rails target mini when present (`TODO-LIBRARY.md` J3 L471)
- [ ] **J4**: MCP / PulseChain tools read desk-selected RPC URL (mini when attached); block agent remote URL without human paste
- [ ] **J4**: Doc: AI + your node = private read path (`lab/README.md` or J section cross-link)
- [ ] **J5**: Same start/health scripts in repo for zip + dev (`G1` equality)
- [ ] **J5**: **Sovereign read** badge optional — never gate core desk on mini (`TODO-LIBRARY.md` J5 L480–481)
- [ ] Detect local :8545 peer kind — fork vs Lite (e.g. `anvil_*` method probe) before enabling Anvil sim broadcast
- [ ] `LabRpcChainWarn.tsx` — warn when Lite real node but Lab HD / Anvil copy shown
- [ ] `DeskSignerMenu.tsx` — don’t treat all `:8545` as practice when Lite sovereign reads armed
- [ ] `RpcNode.tsx` — filter `face: "lite"` from legacy Pulse RPC card probes (Network uses `networkHttpRpcs`; Rpc card still maps all `PULSE_RPC_ENDPOINTS` L41)
- [ ] Lite RPC node: wire **Start attach** to health script output (block height, chainId) on panel
- [ ] Desk Reach — split rows: `local-mini` vs `anvil-lab` vs `lite-hosted` (today one local row L167–173)
- [ ] `smoke:lite-rpc` script — chainId 369 + block when compose up; parallel to `smoke-anvil-clearsign.mts`
- [ ] `scripts/smoke-wallet-matrix.mjs` — distinguish anvil probe vs lite probe labels
- [ ] `npm run smoke` / `lab/smoke-last.json` — document mini RPC lane in `PREFERRED-DESK-APIS.md`
- [ ] Optional cache-proxy SHORTLIST entry — local reverse proxy in front of upstream; label in Network picker
- [ ] `contributing` / `H` scaffold — third-party modules default to `rpcCall` not raw fetch (I1 G4)
- [ ] Custom RPC paste (`RpcCorner` `CUSTOM_KEY`) — policy still `rpcProxyAllowed` + https rule for non-LAN
- [ ] Failover UX when mini dies mid-session — toast + revert to last public without bricking panels
- [ ] `registryShelf.ts` Lite module notes — link to J install doc when written
- [ ] `lab/DESK-REACH.md` — update Anvil `:8545` row for Lite cohabitation rules
- [ ] Portable zip `serve-desk.ps1` — parity test POST `/rpc-proxy` to local mini same as Vite dev
- [ ] `anvilSimBroadcast` / montecarlo — assert Lite node does **not** unlock Test HD broadcast without Anvil fork
- [ ] `lab-fork-swap.ps1 -KeepAnvil` docs — banner “stops Lite on 8545” when both documented
- [ ] Section **G4** — Desk Reach shows bottleneck when everyone on one public URL; highlight when mini attached relieves pack
- [ ] Section **G1** checkbox — own mini path documented beside desk (TODO-LIBRARY L26)
- [ ] Section **G4** checkbox — run your own mini RPC as biggest relief move (TODO-LIBRARY L50)
- [ ] `LIBRARY-SUBJECTS.md` §1 — swarm points to shipped attach UX, not just GitLab copy buttons
- [ ] Ethereum arm reads — mini scope Pulse-first; ETH stays public pack unless ETH mini shortlist added later (G5 honest)

_Explorer: [752b2a03](752b2a03-642f-4d5f-935f-458e3173f553)_

---

## Swarm 20 · Operator ambition

- [ ] Add `src/lib/multicall3.ts` — batch `eth_call` via Pulse Multicall3; all bag/watch/heavy reads use it
- [ ] Desk Reach panel: **Multicall dashboard** — one refresh batches ERC-20 meta + balances for pasted address list
- [ ] RPC corner: backoff + queue when public endpoint returns 429; show “polite hold” line on Desk Reach
- [ ] Port `temperClient.ts` + `txSimulate.ts` from vault dig into `src/chain/`; Settings field **Temper URL** (default off)
- [ ] `lab/docker/temper/docker-compose.yml` — Enso Temper on `:8080` forked to desk RPC; START-HERE one paragraph
- [ ] Vite proxy `POST /temper/simulate` → local Temper; never ship Temper URL to a remote host without paste
- [ ] Clear-sign face: **balance delta strip** — viem Multicall3 before/after on pending tx when Temper is down
- [ ] Clear-sign face: **trace fold** — when Temper returns, show formatted trace summary (collapsed Details)
- [ ] Anvil smoke extends `smoke-anvil-clearsign.mts` — assert balance-delta strip matches `eth_call` on fork
- [ ] Walk schema v1 JSON (`kind` allowlist) in `src/modules/walkPack.ts`; reject unknown kinds on import
- [ ] Shelf action **Save desk as walk** — ordered steps from map modules + arrow path + params hints (no calldata force)
- [ ] Import walk file → place modules + arrows via tidy rules; never auto-arm Connect or broadcast
- [ ] **Walk marketplace** panel — grid of bundled walks (CEX roundtrip, exit roundtrip, HEX ladder) with featured/kill tags
- [ ] Walk card: **Expand on desk** button + provenance (author, version, sha256 of pack file)
- [ ] Data pack attachment on walk export — optional bag CSV / OHLCV snapshot + provenance block
- [ ] Walk **spot-audit** — sample N contract reads vs live RPC; pass/warn/fail badge before “trusted walk” label
- [ ] Generalize `RouteWalkPoster` steps into walk schema; Coinbase door becomes one walk instance not hard-coded only
- [ ] Mintra + hex.toys proxy entries documented in walk **NFT marketplace** lane (buy/list as walk step kind `play`)
- [ ] `npm run module:new` scaffold — panel stub + `ModuleDef` row + `live|door` badge template per `SOVEREIGN-KIT.md`
- [ ] Community shelf strip — modules tagged `community` default **unverified**; capital Suggest skips them
- [ ] **Module audit** fold on community cards — ABI hash, spender manifest, reality probe via Desk Reach pattern
- [ ] `scripts/audit-module.mjs` emits one-page MD; desk button writes to `reports/audits/`
- [ ] `CONTRIBUTING.md` — protocol kit: ABI-first, clear-sign, no invented addresses, G8 checklist
- [ ] Python worker on `127.0.0.1` — health, version, JSON table contract; shelf badge **local** when down
- [ ] Worker MCP: `list_modules`, `contract_read`, `multicall`, `audit_module` — **no** `sendTx` / `eth_sendRawTransaction`
- [ ] MCP `write_report_md` — disclaimer template + provenance injected; writes only under `reports/`
- [ ] Desk **Agent policy** JSON (`signing: human-only`, tool allowlist) served at `/agent-policy.json` for Connect-my-AI doc
- [ ] `lab/CONNECT-MY-AI.md` — localhost worker + MCP catalog + hard G11 boundaries (paste for Cursor/Claude)
- [ ] Vitest or smoke: assert MCP tool manifest cannot register broadcast helpers
- [ ] Export **report bundle** — selected modules → JSON + CSV + `summary.md` with sources and chain id
- [ ] OpenBB thin client stub in `src/lib/openbbClient.ts` — research panel table when worker up; soft-off when down
- [ ] **Mini RPC** card: Start/attach script hook + health + chain 369 match; label **yours** vs public vs Anvil lab
- [ ] `scripts/mini-rpc/` wrap one recommended Pulse read node or cache-proxy; pin binary version in README
- [ ] Pack audit jobs prefer attached mini RPC when present (config flag on desk export)
- [ ] `npm run desk:pack` CI step — build → zip → sha256 → attach artifact notes for private GitHub release (sitting 10)
- [ ] Zip smoke on clean Windows VM — `Open-Pulse-Sandbox.cmd` only, no Node; tape + one shelf add
- [ ] `serve-desk.ps1` logs version from `dist/` build stamp; mismatch vs zip name shows warn line
- [ ] Regression: `DeskUpdateChip` hidden until SW waiting; click Reload posts `SKIP_WAITING` only (`lab/UPDATES.md`)
- [ ] Forbidden paths test — no `skipWaiting` on install, no `registerType: autoUpdate`, no force `location.reload` on fetch
- [ ] Service worker bump playbook in `lab/UPDATES.md` — operator steps for shipping a new zip without nagging
- [ ] ABI face presets shelf — “Read HEX stakes”, “Read LL trove”, “Read allowances” one-click from Desk Reach
- [ ] MCP `abi_face` mirrors desk dig output — same JSON shape for AI reports
- [ ] Walk gallery mobile pass — share code opens read-only walk poster at ~390px (G7); deep-link desk URL in QR
- [ ] Malicious walk fixture in `lab/walks/fixtures/` — desk import must reject or strip forbidden step kinds (G2)

_Explorer: [c5b3d257](c5b3d257-23eb-405a-9f4d-8711e74c784c)_

---

## Count

Checkbox lines: **969** across 20/20 swarms.










