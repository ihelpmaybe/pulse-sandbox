# Pulse Sandbox — library TODO (upload later)

Single file for GitHub later. Not the desk `todos.json` (that stays tiny).  

**Product in one line:** a **human + AI universal crypto front end** — one desk for people, MCP/schemas/MD reports for agents; **Lena View** for trading charts; equal public pipes; Pulse-first, same pattern elsewhere later.  

Doctrine: one desk · equal public pipes · network calls beat siloed frontends · Python for data beside the TS desk · share walks/packs · no gated “special data” · AI reads/writes reports, never silent-signs.

**Build rule:** subjects A–E ship **through** section **G** (load-bearing gaps). A module that ignores G is not done.


**Hard split:** **Desk** (shell: RPC, clear-sign, shelf, persist, theme tokens, mini-RPC attach, MCP socket) vs **modular components** (protocol/chart/portfolio plugs). See `ROI-PLAN.md`.

**Build rule:** **Desk first (Phase D0 → D1), then modules (M0).** Never ship a module flood on a shaky shell. Subjects A–E also ship **through** section **G**. A module that ignores G or bypasses the desk contract is not done.


Companion map (prose): `LIBRARY-SUBJECTS.md`  
**20-explorer cool-shit drip:** `TODO-SWARM.md`  
**ROI / build order:** `ROI-PLAN.md`

---

## G · Load-bearing gaps (the ten + one — build through these)

Glare list that kills “universal human+AI front end” if ignored. Every library subject hangs on these.

### G1 · Setup gap (same for everyone or bust)
- [ ] One-click / zip path runs desk **without** Python
- [ ] Optional worker: single documented install (uv/pip) + health check on desk
- [ ] “AI features offline” soft mode — desk never bricks if MCP/OpenBB missing
- [ ] Windows-first smoke (this operator OS) + short START-HERE for worker
- [ ] No “works on my machine” as the equality story
- [ ] **Own mini RPC** path documented beside desk (section **J**) — optional but first-class

### G2 · Mega attack surface (share codes / modules / MCP)
- [ ] Walk/pack schema allowlist — unknown step kinds rejected
- [ ] Pack signature or hash + provenance required before “trusted”
- [ ] MCP tools allowlisted; no arbitrary shell from agent by default
- [ ] MD writes only to reports directory
- [ ] Malicious-pack test cases in lab
- [ ] Desk never executes walk steps as broadcasts
- [ ] Easy **module audit** (H3b) before community code is trusted

### G3 · Fiat / KYC honesty (can’t delete the bank)
- [ ] Buy/sell doors labeled **door** — not pretend on-desk ACH
- [ ] Copy: capital enters via third-party compliance; desk is the operator after
- [ ] Fee/story vs live never invents a bank quote
- [ ] Walks that start at Coinbase stay honest about off-desk steps

### G4 · RPC / indexer physics (packs + cache or you DDoS yourselves)
- [ ] Shared data packs (D) as first-class RPC relief
- [ ] Audit-not-full-pull default for popular packs
- [ ] Polite RPC + multicall; backoff when public endpoints choke
- [ ] Optional read cache / indexer worker (equal install) before “everyone eth_calls”
- [ ] Desk Reach / health shows when the pipe is the bottleneck
- [ ] Easy chain-read UX (section **I**) still rides polite + multicall — never a second rude client
- [ ] **Run your own mini RPC** (section **J**) — biggest relief + sovereignty move

### G5 · Universal vs Pulse-first (scope without lying)
- [ ] Product line stays **Pulse-first**; “universal” = pattern + AI rails
- [ ] Explicit non-goals: not every L2 day one
- [ ] Narrow exit (ETH arm, bridge, CEX doors) listed as enough for capital out
- [ ] Roadmap flag for multi-chain only when a subject needs it
- [ ] Marketing/docs never claim Bloomberg-complete coverage

### G6 · Curation (or the library becomes hide-and-seek)
- [ ] Atlas statuses enforced on shelf (confirmed / reported / unverified / dead)
- [ ] Capital Suggest only confirmed/reported
- [ ] Walk gallery: ranked / featured / kill — not raw dump
- [ ] Dead list visible; kill_if on eco items honored
- [ ] Module LOC / hygiene: prefer promote door→deep over infinite doors

### G7 · Mobile (or you’re a niche desktop tool)
- [ ] Decide v1: **desktop operator** honest label vs phone plan
- [ ] Tape / receive QR / clear-sign readable at ~390px where claimed
- [ ] Share code open-on-phone: at least view walk + deep-link desk later
- [ ] No fake “full desk on phone” until tidy/arrows work
- [ ] Track phone as subject — don’t pretend widescreen = universal UX

### G8 · Assurance debt (clear-sign is the product)
- [ ] Per canSign module: clear-sign checklist (spender, chain, amounts, middle addr)
- [ ] Lab walks that break if label lies (wrong router name, V1 vs V2)
- [ ] Don’t ship deep module without sign face for writes
- [ ] Reality badge never says live without chain/API proof
- [ ] Regression pack for HEX / PulseX / bridge / revoke / LL

### G9 · Legal / advice line (AI MD reports)
- [ ] Every export/MD: **tools & data, not investment advice**
- [ ] Provenance + sources required on AI-written reports
- [ ] MCP write_report_md injects disclaimer template
- [ ] No “BlackRock-ready” claim as endorsement theater
- [ ] User-facing: AI can be wrong; audit pack before relying

### G10 · Survival (who builds / who pays)
The maintainer contributes the development time and maintains Pulse Sandbox in a private repository. Tips are voluntary. If hosted infrastructure is offered later, desk users can choose whether to pay for that service.

- [x] Document who builds the desk and how optional hosting could be funded.
- [ ] Module contribution path (CONTRIBUTING) so library isn’t one human forever
- [ ] Third-party protocol modules (section **H**) — others ship their protocols on the desk
- [ ] Prefer wrap OSS (OpenBB provider, LWC) over invent — cost control
- [ ] No Pro data tier; if money ever appears, sell **ease/host optional**, not secret feeds
- [ ] Prune dead subjects quarterly (BACKLOG-PRUNE habit)

### G11 · Agent sign policy (iron box)
- [ ] MCP: read / audit / write MD / propose walk — **no sendTx**
- [ ] Desk policy object agents must see: signing = human only
- [ ] Any future “agent assist sign” is explicit opt-in + clear-sign still shown
- [ ] Tests: agent tool list cannot broadcast
- [ ] Document in Connect-my-AI: keys never leave device via MCP

---

## A · First subject list (16) — keep / track · through G

Big subjects agreed before expansion:

- [ ] **1 Network & RPC** — chains, endpoints, health, polite calls, **own mini RPC**
- [ ] **2 Keys & clear-sign** — Trezor/Connect, previews, honest hardware labels
- [ ] **3 Move money** — send, receive, QR, history
- [ ] **4 Buy / sell doors** — fiat, CEX, P2P; honest doors, no fake quotes
- [ ] **5 Bridge** — ETH↔Pulse messages, claim, fees
- [ ] **6 Trade** — DEX, aggregators, LP, farms
- [ ] **7 HEX stack** — stake, Hedron/HSI, Icosa, related
- [ ] **8 Earn / CDP / lend** — Liquid Loans, Phiat, Powercity, vaults, LST
- [ ] **9 Bag & watch** — modular local portfolio (bag, watch, positions, prices)
- [ ] **10 Markets face** — tape, bubbles, ranges, liquid coins
- [ ] **11 Charts** — public-feed charts on Lightweight Charts rail
- [ ] **12 Fees & routes** — fee map, stamped quotes, route opt
- [ ] **13 Safety** — lookalike, dust, spam, risk labels
- [ ] **14 Ecosystem atlas** — product doors → promote to live modules
- [ ] **15 Python data rail** — local workers, shared packs, research reads
- [ ] **16 Desk chrome** — shelf, arrows, save/export, tidy, reach badges

---

## B · Expanded subject list (22) — library spine

Same 16 plus six that were implied. Lanes under each stay coarse until the long drip.

### B1 · Network & RPC
- [ ] Pulse home (369) arm / disarm
- [ ] Ethereum arm (1) for bridge / exit
- [ ] RPC paste, save, health, block, chain-id match
- [ ] Public vs local http policy
- [ ] Polite rate limits / proxy lanes
- [ ] Multicall / batch reads
- [ ] Testnet / Anvil lab RPC (labeled lab)

### B2 · Keys & clear-sign
- [ ] Trezor + Suite path (real device only)
- [ ] Browser wallet Connect
- [ ] Lab HD / demo signer (never labeled Trezor)
- [ ] Clear-sign faces: send, approve, swap, stake, bridge claim, LP, revoke
- [ ] Address middle-digit / lookalike gate
- [ ] Disconnect clears address + dependent arrows

### B3 · Move money
- [ ] PLS send
- [ ] ERC-20 send (symbol, decimals, amount on sign)
- [ ] Receive + QR (chain named)
- [ ] Tx history
- [ ] Pending / failed / replaced honesty
- [ ] Dust inbound blocked as copy-as-to

### B4 · Buy / sell doors
- [ ] Fiat onramps (door or live — never fake)
- [ ] CEX doors (Coinbase, Kraken, Coast, …)
- [ ] P2P / ProveX rails (story vs live labeled)
- [ ] Instant swap-in doors (ChangeNOW, Rubic, Liberty, …)
- [ ] Capital Suggest → Apply only confirmed/reported
- [ ] Dead catalog entries stay marked dead

### B5 · Bridge
- [ ] ETH → Pulse message + fee + wrong-chain block
- [ ] Pulse → ETH opposite path
- [ ] Pending messages list
- [ ] Claim ready + clear-sign
- [ ] Bridged asset naming (eUSDC ≠ USDC)
- [ ] Claim gas estimate
- [ ] Stuck-message diagnosis

### B6 · Trade
- [ ] PulseX V2 / V1 labeled
- [ ] Exact-in / exact-out
- [ ] Fee-on-transfer path
- [ ] Slippage as coins + percent
- [ ] Stale quote kill
- [ ] 9mm V2 / V3 separate
- [ ] Aggregators (Piteas, Switch, Squirrel, …)
- [ ] LP add / remove
- [ ] Farms / gauges where on-chain
- [ ] Grid plan (plan-only)

### B7 · HEX stack
Shipped map (desk files — keep list for gaps only):
- Stake start/end/list · `HexStakePanel` + `chain/hexStakeTx.ts` + `chain/hexStakes.ts`
- Share rate + day · `useHexDeskData` / `hexGlobal`
- Payout estimate labeled · stakeEnd clear-sign copy
- Hedron · `HedronPanel` + `hex-hedron` · Icosa · `IcosaFold` · Maximus · `MaximusFold` + `smoke:maximus`
- Chart · `HexChartPanel` + `hexChartFeed` · tape cite Dex vs hexchart on `HexFrontPanel`
- HSI Watch · eco shelf + Hedron checklist
- [x] Stake start / end / list per stakeId
- [x] Share rate + day from contract
- [x] Payout estimate labeled estimate
- [x] Hedron HSI / mint / stake separate
- [x] Icosa stakes
- [x] Maximus pools
- [x] HSI Watch link or deep later
- [ ] Actuator + HEX-adjacent doors → live when ABIs owned
- [x] HEX price = same source as tape (Dex tape + hexchart cited side-by-side)

### B8 · Earn / CDP / lend
Shipped map (desk files — keep list for gaps only):
- Liquid Loans · `LiquidLoansNode` + `LiquidLoansPanel` + `chain/liquidLoans.ts` + `liquidLoansHints.ts` · `LiquidLoansStabilityFold` · `LiquidLoansRedeemFold`
- Phiat · `PhiatNode` + `PhiatPanel` + `chain/phiat.ts` · `PhiatCollateralFold` · liquidate = door chrome only
- POWERCITY · `PowercityNode` + `PowercityCdpPanel` + `chain/powercityCdp.ts` · `PowercityStabilityFold` · `PowercityLiquidateFold` + `chain/powercitySp.ts` / `powercityLiquidate.ts` · trove ICR on face = gap
- PHUX · `PhuxNode` + `PhuxVaultFold` + `chain/phux.ts` · `usePhuxVaultGuided` · `PhuxVaultRawPaste`
- PHAME · `PhameNode` + `PhamePerpFold` + `chain/phame.ts`
- LST · `VouchStakeFold` + `chain/vouch` on Network · atlas `earn-vouch` door fallback
- Vault / printer doors · `earn-vault369` · `earn-incprinter` · `earn-impls` · `earn-actuator` (door until ABI)
- Money arrows · `nodeMoneyAddress` + `fees/corridorEdges.ts` (collateral / receipt token per module)
- [x] Liquid Loans full clear-sign set
- [x] Ratio + liquidation price on face
- [x] Phiat: only-built actions as signs
- [x] Powercity earn / flex separate
- [ ] Other CDPs door → deep
- [x] LST (Vouch, …)
- [x] Yield products honest status
- [x] Arrows follow collateral / receipt token

### B9 · Bag & watch · **local portfolio (modular)**
Own portfolio — not another site. Composed modules, shared schema.

**Started:** `pulse-portfolio` / Ours venue, `PortfolioBagPanel`, Wallet Watch, HEX stakes, revoke, CSV; remote doors (BluBox/Lume/…) peers only.

- [ ] **Portfolio = composition:** bag + watch + stakes + loans/LP + prices — separate modules, one “Ours” story
- [ ] Local bag truth on desk (RPC / mini RPC) — don’t require `:3131` to see balances
- [ ] Optional local portfolio service stays a **venue**, same holdings contract as desk bag
- [ ] Shared types: holdings row, USD quote, provenance, as-of — bag, watch, packs, MD, MCP
- [ ] Position plugs: HEX, LL/Phiat/PC, PulseX LP, farms → same schema
- [ ] Price rail modular: 9mm / Dex / tape / pack — source named on every USD cell
- [ ] Multi-wallet watch as modules; bag desk-signer vs override labeled honestly
- [ ] Export portfolio pack (JSON/CSV/MD) for share + AI — auditable
- [ ] Lena optional: PnL / history chart from portfolio bars
- [ ] Remote portfolio doors stay **doors** — never fake as Ours
- [ ] Hide zero / spam; missing price blank (not $0)
- [ ] Allowances + revoke on the same wallet modules
- [ ] Soft-fail: scanner down → degraded RPC bag still works

### B10 · Markets face
- [ ] Tape board (liquid coins, ranges, sort, filter)
- [ ] Featured PLS + core set
- [ ] Bubbles / heat
- [ ] Gainers / losers / vol
- [ ] Tile → desk module deep-link
- [ ] Honesty copy (unofficial, range ≠ APY)
- [ ] Cache / polite feed strategy

### B11 · Charts · **Lena View compatible**
- [ ] **Lena View (`lena-view`)** is the modular trading-chart piece — wrap it into Sandbox, don’t grow a second chart stack
- [ ] Depend on package exports: `lena-view` / `lena-view/chart` / `lena-view/styles.css` (local path or pack)
- [ ] Desk chart module hosts `<LenaChart bars={…} />` — Sandbox owns feeds, Lena owns candles/draw/indicators
- [ ] `BarFeed` adapter: tape / Dex / hexchart / pack OHLCV → Lena bar shape (see tradingview-clone `todos/14-pulse-optional.md`)
- [ ] Migrate HEX chart off raw `lightweight-charts` panel onto Lena (or thin Lena chart-only import)
- [ ] Tape featured / tile path: sparklines stay light; full chart opens Lena face
- [ ] Share packs / walk `kind: chart` bind to Lena + pack bars (audit still applies)
- [ ] MCP/report: optional PNG from Lena canvas later; JSON bars always exportable
- [ ] Pin `lena-view` + LW Charts versions (no silent float)
- [ ] Never require Lena for desk boot — soft if package missing (G1)
- [ ] No TradingView SaaS embed as default; Lena is the TV-shaped modular

### B12 · Fees & routes
- [ ] Fee map: live vs story
- [ ] Venue isolation of stamps
- [ ] Bridge / ProveX / CEX fee lines
- [ ] Route optimizer on stamps only
- [ ] Gas strip / fair gas
- [ ] Corridor edges

### B13 · Safety
- [ ] Lookalike / middle digits
- [ ] Spam + dust policy
- [ ] Unlimited approval labeled
- [ ] Reality badges: live / door / local
- [ ] Desk Reach (HTTP ≠ live chain)
- [ ] Clear-sign never hides spender / chain
- [ ] No silent desk auto-update

### B14 · Ecosystem atlas
- [ ] Full catalog statuses
- [ ] Atlas panel
- [ ] Eco-doors on shelf
- [ ] Stats / capital paths
- [ ] Door → deep promote checklist
- [ ] Dead list visible

### B15 · Python data rail
- [ ] Local worker health on 127.0.0.1
- [ ] Shared pack contract (HTTP and/or MCP)
- [ ] Research reads not on-chain
- [ ] Equal install path for every user
- [ ] Never on default sign path
- [ ] Trusted / community pack catalog
- [ ] **OpenBB compatibility** — see section C

### B16 · Desk chrome
- [ ] Shelf tree (job taxonomy)
- [ ] Module registry + locked cores
- [ ] Money arrows sticky
- [ ] Save / export / import / tidy
- [ ] Empty new vs restore map
- [ ] Widescreen grids
- [ ] Zip / private release pack

### B16b · Theme (pretty, modular)
One look across desk + tape + bubbles + **Lena View** — tokens, not one-off hex spam.

- [ ] **Design tokens** CSS vars: bg, surface, border, text, muted, accent (Pulse gold), up/down, danger, focus
- [ ] Dark-first always — `#000` (or token) in `<head>` before paint (**no white screens**)
- [ ] Shared token package or `theme.css` imported by Sandbox + documented mapping for `lena-view` styles
- [ ] Module faces use tokens only (no random `#fff` / purple AI defaults)
- [ ] Clear-sign / live / door / local badges: consistent color language
- [ ] Chart (Lena) dock + desk chrome same accent/family
- [ ] Optional theme pack later (e.g. high-contrast) — same vars, swap sheet; default stays dark Pulse
- [ ] `prefers-reduced-motion` respected (mesh/typewriter)
- [ ] Widescreen: pretty ≠ empty single column (`ui-real-estate`)
- [ ] Smoke: no white flash on tape.html / index.html / Lena embed
- [ ] Don’t block P0/P1 rails for polish — theme tokens can land early; full pass with P2 density

### B17 · Contract / ABI face
- [ ] ABI-first panels
- [ ] Reads free / writes clear-sign gated
- [ ] Explorer / verified source link
- [ ] Custom module from ABI (no new website)

### B18 · Names, NFT, collect
- [ ] Names / identity door → live if on-chain
- [ ] NFT view for desk wallet
- [ ] No fake floor if feed missing

### B19 · Explorers & evidence
- [ ] Blockscout / scan deep links
- [ ] Tx / token / address from cards
- [ ] Optional receipt decode
- [ ] Sim sidecar later (host-later)

### B20 · Lab & testnet
- [ ] Hoodi / test market / test loop
- [ ] Anvil fork exercises
- [ ] Practice money labeled
- [ ] Same clear-sign habits as main paths

### B21 · Multi-chain exit (narrow)
- [ ] Only Pulse leave/enter needs
- [ ] No every-L2 sprawl
- [ ] Ethereum arm + bridge + exit doors honest

### B22 · Operator equality kit
- [ ] Same modules every install
- [ ] How-to-add-module docs
- [ ] No Pro tier for data
- [ ] User-supplied API keys: same UI for anyone who pastes one

---

## C · OpenBB ↔ Pulse Sandbox (smart path — do this)

**Verdict:** Yes — make OpenBB data / modulars **compatible** with Pulse Sandbox.  
**Not:** fork OpenBB into the desk or rewrite Sandbox in Python.

### C1 · Compatibility spine
- [ ] Define worker contract: health, version, list commands, JSON tables
- [ ] Sandbox thin client (`src/lib/` + one research panel) → localhost only
- [ ] Shelf badge **local** while worker down; **live** when health OK
- [ ] Document install once (pip/uv) so every user gets the same rail
- [ ] Keep sign path TS-only (OpenBB never signs)

### C2 · OpenBB side (Pulse modulars)
- [ ] `openbb-pulsechain` provider package (entry points, not a fork of core)
- [ ] Pulse token / pair / OHLCV fetchers from public Pulse feeds + RPC
- [ ] HEX global + stakes-for-address style reads (align with desk modules)
- [ ] Optional: bridge / DEX quote research reads (read-only)
- [ ] Register router namespace `obb.pulse` (or equivalent)
- [ ] Apache-2.0 / upstream-friendly packaging; pin versions (no silent float)

### C3 · Desk modules that consume OpenBB
- [ ] Research panel: pick symbol/pair → table + optional chart handoff
- [ ] Wire tape/HEX research extras through worker when richer than RPC
- [ ] Same numbers doctrine: if desk and OpenBB disagree, show both sources
- [ ] Fail soft: worker down → desk still works on RPC/DexScreener alone

### C4 · Community share
- [ ] Pack README: how to publish a compatible Python modular
- [ ] Example second pack (tiny) so OpenBB isn’t the only shape
- [ ] Allowlist / trust notes (equal field ≠ run unsigned remote code)

### C5 · Explicit non-goals
- [ ] ~~Fork OpenBB Workspace as Pulse UI~~
- [ ] ~~Embed Python runtime inside the browser signer~~
- [ ] ~~Pro-only OpenBB data behind Sandbox~~

---

## D · Share codes — walks + data packs (new subject)

### D0 · Shared view code (what you just said)
**Tell someone: type this code → see the data I’m looking at.**

- [ ] Short **view code** expands to a pack: which modules/layout + optional **frozen data** (bag, OHLCV, tables, chart bars)
- [ ] Viewers load **pack bytes first** — not N parallel eth_calls for the same snapshot
- [ ] **Audit**, don’t re-pull: spot-check vs live RPC/mini RPC; pass → trust pack for display
- [ ] Author keeps **full control** of their desk; share is optional export of state, not surrendering keys
- [ ] Recipients keep **full control** too — they can refresh live, attach their mini RPC, or stay on pack
- [ ] Broad share without a forest of websites: one desk + codes, not twenty siloed pages
- [ ] Hot packs: optional CDN/IPFS/static host of **immutable pack files** (not a shared hot RPC)
- [ ] Never: one public RPC URL inside the code that every viewer hammers
- [ ] Never: auto-sign from a shared view


**Idea:** Send someone a short code (or file). It expands into a full **walk** of steps already invented — buy here → wallet → pool → trade → stake → loan → trade back → buy these ten — plus optional **graphs / datasets**. Others **download the pack** and run a **light audit** against the chain/public feeds instead of every user hammering RPCs for the same pull.

**Fits existing rails:** static `route-walk` (CEX story) + desk export/import → generalize into shareable packs.  
**Hard rule:** a walk **never auto-signs**. It lays modules, params, and clear-sign-ready intents. Human still confirms.

### D1 · Walk pack (the step list)
- [ ] Walk schema: ordered steps with `kind` (door / wallet / bridge / dex / stake / lend / play / chart / data)
- [ ] Each step names module id + params (pool, tokens, amounts as hints, not forced)
- [ ] Expand code → place modules on desk + arrows between them
- [ ] Poster / checklist face (like today’s RouteWalkPoster, but any walk)
- [ ] Authoring: “save current desk path as walk” or step builder
- [ ] Short code encode/decode (start: file + paste JSON; then compact code)
- [ ] Version field + reject unknown dangerous step kinds

### D2 · Data pack (shared datasets / graphs)
- [ ] Attach tables / OHLCV / bag snapshots / research frames to a walk or standalone
- [ ] Provenance: source, time range, chain id, generator version
- [ ] Content hash on the pack
- [ ] Desk chart/table modules can bind to pack data (no re-fetch required to *view*)
- [ ] Upload/share path equal for everyone (same format; no Pro data)

### D3 · Audit instead of full re-pull
- [ ] Spot-check: sample N rows / last bar / contract reads vs live RPC or public feed
- [ ] Pass / warn / fail badges on the pack (not silent trust)
- [ ] If audit fails, offer full refresh; if pass, use pack to spare RPCs
- [ ] Never treat pack as signing authority

### D4 · Distribution
- [ ] Local file export/import first (GitHub-friendly, no new host required)
- [ ] Optional later: short code → fetch pack URL / IPFS / desk registry
- [ ] No “harass one guy’s RPC” as the share mechanism — pack travels with the code

### D5 · Non-goals
- [ ] ~~Auto-execute the whole walk on paste~~
- [ ] ~~Blind trust of uploaded numbers~~
- [ ] ~~Replace on-chain truth — packs are cache + teaching, audit is the check~~

---

## E · Institutional data + reports + full AI read (BlackRock-shaped need)

**Persona:** someone who needs *every* data type for reports/docs — and an AI that can connect and read it without a human babysitting screenshots.

**Doctrine fit:** same rails for everyone (no Pro Bloomberg cosplay). Depth comes from **coverage + machine schemas + MCP/OpenBB**, not gated feeds.

### E1 · Data coverage map (what “every type” means here)
- [ ] **Prices / OHLCV** — tokens, pairs, ranges (tape + charts + packs)
- [ ] **On-chain state** — balances, stakes, vaults, loans, allowances (RPC modules)
- [ ] **Flow / activity** — transfers, swaps, LP events (scan / subgraph / worker)
- [ ] **Protocol fundamentals** — HEX globals, share rate, CDP ratios, pool reserves
- [ ] **Fees / routes / gas** — stamped quotes, corridor, gas strip
- [ ] **Bridge / entry-exit** — messages, fees, doors labeled story vs live
- [ ] **Portfolio / watch** — bag snapshots, multi-address, CSV
- [ ] **Risk / safety** — allowances, lookalike flags, reality badges, audit results
- [ ] **Reference** — ABI, verified source, explorer links, catalog status
- [ ] **Research / macro (optional packs)** — OpenBB providers where public; user-pasted keys same UI for all
- [ ] **Shared packs** — walk + dataset + provenance (section D) so reports don’t re-hammer RPC

### E2 · Reports & documents (human out)
- [ ] One-click **export report bundle**: JSON + CSV + markdown summary from selected modules/pack
- [ ] Templates: portfolio, HEX stakes, vault/loan health, fee corridor, walk audit
- [ ] Charts → PNG/SVG optional in bundle (for decks)
- [ ] Provenance block on every export (sources, time, chain id, pack hash)
- [ ] Reproducible: same pack + same template → same report skeleton
- [ ] **Write `.md` reports** to a local reports folder (desk button and/or MCP tool)

### E3 · Full AI integration (machine in/out)
- [ ] **MCP on the Python worker** — tools: list modules, read table, run audit, get OHLCV, get positions
- [ ] MCP tool: **`write_report_md`** (title, body, template id, provenance) → saves `.md` under desk reports path
- [ ] MCP tool: **`list_reports` / `read_report`** so the AI can revise without losing the file
- [ ] Desk **read-only AI surface**: structured snapshot of open modules (no private keys, no sign)
- [ ] Stable JSON schemas per subject (agents don’t scrape DOM)
- [ ] “Connect my AI” doc: point agent at localhost worker + schema catalog
- [ ] Optional: agent proposes a **walk** → human confirms (never silent sign)
- [ ] Agent fills MD templates from live reads + packs (portfolio, stakes, fees, walk audit)
- [ ] Fail soft when worker/AI offline — desk still usable alone

### E4 · Hard boundaries
- [ ] AI cannot broadcast or clear-sign without the human
- [ ] MD writes only to an allowlisted local reports directory (no arbitrary filesystem)
- [ ] No secret institutional feed that retail installs lack
- [ ] User API keys (if any) stay local; never phoned home by default
- [ ] Audit shared data before an AI treats it as fact in a report

### E5 · Build order (preferred)
- [ ] Schemas + export bundle first
- [ ] Python worker MCP second (ties OpenBB section C)
- [ ] Report templates third
- [ ] Agent-authored walks last (needs D + clear-sign discipline)

---

## J · Own mini RPC (huge deal — sovereignty)

**Idea:** every operator can run a **local mini RPC** the desk points at — not beg public endpoints, not share one overloaded URL, not trust a stranger’s node for reads they care about.

**Why it matters:** equality under load · audit packs against *your* node · module authors / AI eth_call without melting public RPC · “pull the functions yourself” stays true at scale.

**Already adjacent:** Anvil lab fork on `127.0.0.1:8545`, RPC paste box, http-local policy.

### J1 · Product face
- [ ] Desk: **Start / attach mini RPC** (local only) with health + chain id 369
- [ ] One-click switch corner RPC → `http://127.0.0.1:…`
- [ ] Clear labels: **mini RPC (yours)** vs **public** vs **Anvil lab fork** (lab ≠ mainnet cosplay)
- [ ] START-HERE / INSTALL: mini RPC as a first-class optional install, not a footnote
- [ ] Soft fail: public still works if mini RPC off (G1)

### J2 · What “mini” means (wrap, don’t invent a client)
- [x] **Recommended default for independent desk reads:** run the [PulseChain mainnet node with upstream Docker Compose](https://gitlab.com/pulsechaincom/pulsechain-mainnet). Its execution and consensus clients maintain local chain state. Budget disk space and initial sync time, then attach the desk to the loopback RPC. `scripts/Test-DeskLocalRpc.ps1` checks chain ID 369 and reports the block height. Check sync progress in the clients before relying on that height.
  - A compatible snapshot can seed the full node to reduce initial sync time. Verify its source and let the clients catch up before attaching.
  - A local caching proxy suits a machine with limited disk. Repeated reads can come from cache, while misses and fresh state depend on the configured upstream.
  - A light client can track headers with less storage. Desk balance and contract reads also need an execution-data provider.
- [ ] Wrap with scripts: start, stop, health, disk warning
- [ ] Anvil fork stays **lab**; mini RPC for **real Pulse reads** is separate
- [ ] Optional local cache-proxy in front of upstream if full node too heavy (honest label: cache, not sovereign full)
- [ ] Pin versions; no silent auto-update of the node binary (no-silent-updates)

### J3 · Desk integration
- [ ] Allowlist localhost ports for mini RPC in vite proxy / rpc policy
- [ ] Polite layer still on (don’t melt even your own node with dumb loops)
- [ ] Multicall / easy reads (I) prefer mini RPC when attached
- [ ] Pack audit (D) can target mini RPC as source of truth
- [ ] Module audit (H3b) eth_calls via mini RPC when present

### J4 · AI / MCP
- [ ] MCP reads use desk-selected RPC (mini when attached)
- [ ] Agent cannot point RPC at a remote evil URL without human paste
- [ ] Document: AI + your node = private read path

### J5 · Equality / ops
- [ ] Same scripts for every install
- [ ] Disk / sync expectations stated honestly (mini ≠ magic zero-cost full history)
- [ ] Never require mini RPC to use the desk — require it only for “sovereign read” badge

---

## I · Easy chain reads (human + AI)

**Idea:** reading the network is the whole point — it has to be **easy**, not only for power users. Paste address → see state; modules share one read rail; AI/MCP uses the same rail.

**Already started:** `lab/ABI-FIRST.md`, `lab/PROTOCOL-READS.md`, polite `rpcCall`, ABI face, Desk Reach.

### I1 · One read rail
- [ ] All modules use polite RPC + multicall helpers (no one-off fetch spaghetti)
- [ ] Shared decode: ERC-20 meta, balances, allowances, common pool/vault shapes
- [ ] Chain-id always bound to the desk RPC (no silent wrong-chain reads)
- [ ] Fail soft: one-line why (RPC down / revert / unverified)

### I2 · Easy human face
- [ ] **Paste address → ABI face:** verified reads listed, call with args, show result
- [ ] Favorites / recent contracts on desk
- [ ] Explorer deep link beside every result
- [ ] Proxy → implementation dig (already noted in ABI-FIRST) made one-click
- [ ] “Read this wallet on this protocol” presets (HEX stakes, LL trove, etc.)

### I3 · Easy for module authors
- [ ] Tiny read helpers documented in CONTRIBUTING / scaffold (H)
- [ ] Example: three eth_calls + panel line in &lt;50 lines
- [ ] Pin addresses in one place (no invented literals in panels)
- [ ] Audit (H3b) can re-run declared reads and diff

### I4 · Easy for AI (MCP)
- [ ] MCP: `eth_call` / multicall / ERC-20 / get logs (capped) on desk RPC
- [ ] MCP: `contract_read` by ABI method name + args
- [ ] MCP: `abi_face` for an address (same as desk dig)
- [ ] Results JSON-stable for MD reports (E)
- [ ] Rate limits / caps so agents can’t melt public RPC (G4)

### I5 · Data relief
- [ ] Popular read results cacheable into share packs (D) with audit
- [ ] Prefer pack+spot-check over N users repeating the same globals()

---

## H · Third-party protocol modules (people build their own)

**Idea:** protocol teams / community drop **modular components** for *their* contracts onto Pulse Sandbox — same shelf, same clear-sign, same AI/MCP schemas — instead of shipping another donation frontend.

**Fits:** modular-first registry · eco door→deep · G6 curation · G8 assurance · G10 survival · G2 attack surface.

### H1 · Module contract (what “a component” is)
- [ ] Public recipe: `ModuleDef` + panel + optional `chain/` reads + clear-sign if it writes
- [ ] Job taxonomy: must pick shelf group/subgroup (not a random top-level app)
- [ ] Reality badge claim: door / local / live — with how to prove live
- [ ] Manifest: id, protocol, contracts, ABI hash, permissions (read-only vs canSign)
- [ ] Version + kill_if fields

### H2 · Author experience
- [ ] Scaffold / cookiecutter or `npm` script: new module stub (panel + registry row)
- [ ] CONTRIBUTING section: “add your protocol” in plain English
- [ ] Example module (read-only) + example module (one clear-sign write)
- [ ] Local load path for in-dev modules without forking whole desk
- [ ] Checklist before PR: G8 clear-sign, G2 no extra privileges, G6 status

### H3 · Trust & distribution
- [ ] First-party shelf vs community shelf (labeled)
- [ ] Community modules default **unverified** until reviewed
- [ ] Optional later: signed module packs / allowlist
- [ ] Dead / malicious remove path
- [ ] Same install: community modules don’t require secret APIs to *appear* (keys optional, equal UI)

### H3b · Easy audit (third-party modules — required)
People must be able to **check a module fast** without reading the whole repo.

- [ ] **Audit face on every community card:** one click → report (pass / warn / fail)
- [ ] Check: declared contracts vs bytecode / verified source on explorer
- [ ] Check: ABI hash matches what the panel encodes
- [ ] Check: spender / router addresses on clear-sign match manifest
- [ ] Check: reality badge claim (door vs live) — probe like Desk Reach
- [ ] Check: permissions manifest (read-only can’t open a write path)
- [ ] Check: no unexpected external URLs / teleports in the module manifest
- [ ] **Diff view:** what changed since last audited version
- [ ] One-page **MD audit report** (desk button + MCP `audit_module`)
- [x] [Human checklist template for a community module](desk/MODULE-AUDIT.md) covers the full address, chain ID and a sample `eth_call`.
- [ ] Batch: “audit all community modules on this desk”
- [ ] Fail → stays unverified / blocked from capital Suggest until re-audit

### H4 · AI / MCP / reports compatibility
- [ ] Third-party modules expose the same JSON schema hooks where possible
- [ ] MCP can list community tools only if allowlisted
- [ ] MCP `audit_module` / `audit_desk_community` for agents
- [ ] MD report templates can include community protocol sections when schema present

### H5 · Non-goals
- [ ] ~~Arbitrary remote code from a URL with one click~~
- [ ] ~~Skip clear-sign because “it’s their protocol”~~
- [ ] ~~Separate white-label site generator~~ (that’s the thing we’re deleting)
- [ ] ~~Trust without audit because “they’re a known protocol”~~

---

## F · Later (when subjects are enough)

- [ ] Per-subject module-family pass (still coarse) — each family cites which **G** gates it passes
- [ ] Long drip 1000+ tiny todos hung on A/B/C/D/E/**G**/**H**/**I**/**J** IDs
- [ ] Push this file to Pulse Sandbox GitHub when you say upload
- [ ] Do **not** dump into vault `tts/out/_open_todos_unique.txt`

---

## Crosswalk · subjects → gaps

| Build this | Must pass through |
|------------|-------------------|
| Network / RPC / polite | G4, G1 |
| Keys / clear-sign / move | G8, G11 |
| Buy / CEX / ProveX doors | G3, G6 |
| Bridge / trade / HEX / earn | G8, G4 |
| Markets / charts | G4, G7 |
| Atlas / eco doors | G6 |
| Python / OpenBB / MCP | G1, G2, G11, G9 |
| Share walks / packs | G2, G4, G6, G11 |
| Reports / AI MD | G9, G11, G1 |
| Desk chrome / equality | G1, G10, G5 |
| Mobile / tape phone | G7 |
| Survival / contrib | G10 |
| Third-party protocol modules | G2, G6, G8, G10, H |
| Easy chain reads | G4, G1, G8, I · feeds H audit + E AI |
| Own mini RPC | G1, G4, J · feeds I, D audit, H audit, E AI |
| Lena View charts | B11 · wrap `lena-view`; BarFeed from tape/RPC/packs |
| Local portfolio (modular) | B9 · bag+watch+positions schema; doors ≠ Ours |
| Theme (pretty / modular) | B16b · tokens · dark-first · Lena align · no white flash |

---

## Shelf map (quick)

| Subject | Shelf |
|--------|--------|
| Network & RPC | network |
| Keys / move / watch | wallet |
| Buy / sell / exit | buy (+ bridge) |
| Bridge | bridge |
| Trade | trade |
| HEX / earn / CDP | earn (+ plan hextools) |
| Bag / safety / fees / atlas / ABI / scan | plan |
| Markets / charts / tape | surfaces + plan reference |
| Python / OpenBB | local worker + plan |
| Desk chrome / equality | shell + docs |


