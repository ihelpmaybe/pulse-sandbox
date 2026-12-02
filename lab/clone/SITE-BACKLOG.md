# PulseChain.com clone — full-site starter warehouse

**Not Pulse Tape.** Pulse Tape is the markets board (`tape.html`). This file is the PulseChain.com match/beat warehouse.

**Not the agent queue.** Agents pick files under `lab/starters/clone/`.  
Mint: `powershell -NoProfile -File scripts/mint-clone-starters.ps1`

**Ship surface:** unofficial board at `tape.html` (`PulseHome.tsx`) that **matches then beats** [pulsechain.com](https://pulsechain.com/).  
**GitHub:** still Pulse Sandbox — `https://github.com/ihelpmaybe/pulse-sandbox` (private). The board lives in that repo.  
**Official source:** marketing SPA is **not** on GitHub. Self-host fronts live on GitLab `pulsechaincom/*-server` (bridge, launchpad, explorer, pulsex, hex-server) — deep-link / host-later only; do not rebrand as ours.

**Rule:** one starter → one shippable slice → move file to `lab/starters/_done/` → stop (or next open if loop armed).

---

## P0 — ship / honesty blockers

- [ ] PCS01 Hero Get Started CTA always readable (dark-on-white) done = Computed style on `a.ph-go` in hero + nav is dark-on-white at 1440 and 390
- [ ] PCS02 Dead PLSX never marketed as burned total done = Copy says Dead address balance; no “burned” invent
- [ ] PCS03 Unofficial disclaimer visible above fold or foot done = Foot or stage says unofficial / not pulsechain.com
- [ ] PCS04 Spot $ / PLS quote never lies on stables done = USDC ≫ 1 PLS when quote=PLS; USD path uses DexScreener USD
- [ ] PCS05 Would-I-ship side-by-side vs official hero done = Notes + screenshots under lab/clone/golden; ship call written

## P1 — match every official surface

- [ ] PCS10 Sticky nav brand + Day/Block + Get Started parity done = 1440 and 1100: no wrap collision; Day live; Block when RPC up
- [ ] PCS11 Hero mesh / mark / typewriter match vibe without stealing assets done = Side-by-side 1440; mesh not sparse; caret readable
- [ ] PCS12 Markets stage title + range pills 1D–ATL match product intent done = All frames switch charts; active pill clear
- [ ] PCS13 Line + candle draws both work on USD featured done = Candles show real OHLC wicks; line fill smooth
- [ ] PCS14 Board / Gainers / Losers / Vol sort + filter box done = Sort reorders; filter filters symbols
- [ ] PCS15 Buy + Trade links on every tile done = Links resolve; stopPropagation on tile
- [ ] PCS16 Get started — Prepare your wallet + Add PulseChain done = Card copy + add-network button works in injected wallet when present
- [ ] PCS17 Get started — Buy PLS honest bank/bridge routes done = ProveX/Coast/Rampnow/bridge/Liberty/Gibs links live; no fake fee claims
- [ ] PCS18 Get started — Trade on PulseX + desk deep-link done = PulseX + desk CTAs work; no pretend Trezor
- [ ] PCS19 Get started — Bridge · Swap · Launch · HEX mine links done = Four official deep-links open; desk stays available copy
- [ ] PCS20 Helpful community tools grid fills width done = auto-fill grid; tools from PulseHome TOOLS list
- [ ] PCS21 Contracts list + copy + scan links done = WPLS PLSX HEX INC PRVX; Copy feedback; scan.pulsechain.com links
- [ ] PCS22 Pair search usable without breaking board done = TapePairSearch finds/opens pairs; no layout blowout
- [ ] PCS23 Mobile 390 — hero + board + start usable done = Screenshot lab/clone/phone-390.png updated; sort rail tappable
- [ ] PCS24 Mid width 720–1100 tools collapse sanely done = No triple-wrap control theater

## P1 — beat official (why we win)

- [ ] PCS30 Every liquid core coin on board (PLS featured + PLSX HEX INC PRVX WETH stables) done = Order matches product intent; PLS featured height ≥ ~360 desktop
- [ ] PCS31 ATL dashed low + Low $ within DexScreener tolerance done = Documented delta in lab/clone; no silent wrong scale
- [ ] PCS32 Range % explained as window open→close not APY done = Foot copy clear; no APY wording on deltas
- [ ] PCS33 Desk differentiator — hero/nav → ./ without breaking Vite base done = Click works from tape.html
- [ ] PCS34 Keyboard shortcuts legend + hotkeys work done = L/C/$/P/1/7/3/4/6/Y/A behave; details legend present
- [ ] PCS35 First paint — spots before charts when cache warm done = Hard reload keeps last spots; no long “—” flash
- [ ] PCS36 Gecko 429 resilience — board still works done = Sequential/stop/long-cache path; tiles usable on 429
- [ ] PCS37 Shareable URL state frame/draw/quote/sort/q done = Reload restores; documented in foot or README

## P2 — polish / submit track

- [ ] PCS40 OLED pure-black toggle persists done = localStorage tape-oled; stage #000 when on
- [ ] PCS41 Reduced-motion stops mesh / typewriter done = prefers-reduced-motion respected
- [ ] PCS42 Skeleton tiles while loading done = Layout stable; no jump
- [ ] PCS43 Touch targets ≥ 44px on pills done = Sort/range audit at 390
- [ ] PCS44 OG/twitter cards for tape.html static peek done = Meta tags honest; dark image if any
- [ ] PCS45 Lighthouse notes filed for tape.html done = lab/clone/lighthouse.md updated
- [ ] PCS46 Locale honesty — EN only or stub; no fake translated UI done = No pretend zh/ja menus
- [ ] PCS47 Submit pack — golden 1440 + 390 + get-started diff checklist green done = lab/clone/get-started.md + golden screens current
- [ ] PCS48 README / START path opens tape in &lt;5 min for a stranger done = One command path documented
- [ ] PCS49 Watchlist localStorage add/remove persists done = Symbols survive reload
- [ ] PCS50 Sparkline tooltips time+price on featured done = Optional; no new chart lib required
- [ ] PCS51 Full coin universe search/cap from DexScreener Pulse trending done = Cap + search; no unbounded spam
- [ ] PCS52 Private GitHub loop ready — scout/fixer docs + starters preferred over queue.json done = SCOUT/FIXER point at starters/tape; stop file documented

## Bans (every starter)

- No fake PLSX burn totals · Lab HD ≠ Trezor · No Origin · No mainnet try-it nag · No second app · One starter per turn
