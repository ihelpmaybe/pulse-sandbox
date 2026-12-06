# Pulse Sandbox — modular library subjects

Big subjects first. Tiny todos hang under these later.  
**Checklist / GitHub-ready TODO:** [TODO-LIBRARY.md](./TODO-LIBRARY.md) (subjects, OpenBB, share packs, AI reports, **gap gates G**, **third-party modules H**).  
Doctrine: one desk, equal public pipes, network calls beat donation sites.  
**Build through the gaps** (setup, attack surface, fiat honesty, RPC physics, Pulse-first scope, curation, mobile, clear-sign assurance, advice line, survival, agent no-sign).  
Shelf money-path stays: Network → Buy → Bridge → Trade → Wallet → Earn → Plan.


## Desk vs modular components

| Desk family | Gate check | Observable evidence |
|-------------|------------|---------------------|
| Buy / sell | G3 · Fee and availability claims | The ProveX rail picker labels methods as reference examples and directs users to ProveX for current offers. |
| Walk packs | G2 · Allowed step kinds | `readWalkPreview` rejects an unknown kind before a walk can be accepted. |
| Portfolio | G4 · View shared data offline | The imported holdings table reads the pack's recorded amounts and prices without an RPC request. |
| Python research worker | G11 · Signing policy | The worker command catalog returns human-only signing and disables broadcast. Its command-policy smoke checks the absent send route. |

| Desk (build first) | Modular components (after desk contract) |
|--------------------|------------------------------------------|
| 1 Network / mini RPC | 4–8 Buy, bridge, trade, HEX, earn |
| 2 Keys & clear-sign | 9 Portfolio plugs (bag schema + positions) |
| 3 Move money (shell) | 10–11 Markets surfaces + Lena feeds |
| 12 Fees chrome | Protocol fee hops as module stamps |
| 13 Safety | Module-specific risk strips |
| 15 Python/MCP **socket** | OpenBB / research **packs** |
| 16 Desk chrome + theme tokens | Module faces consume tokens |
| 17 ABI / easy reads | Protocol modules use read helpers |
| 23 Walk **shell** | Walk **content** / gallery |
| 26 Audit **UI** | Third-party module **bodies** |

Priority: **D0 desk → D1 desk rails → M0 modules**. Full order in `ROI-PLAN.md`.


**Promotion rule:** door / link → live module when the desk can call the network (or a shared localhost worker) itself.

**Not subjects:** marketing shells, gated “special data,” full forks of OpenBB/chart megarepos as the product spine.

---

## 1 · Network & RPC · own mini RPC

- Pulse home (369) arm / disarm
- Ethereum arm (1) for bridge / exit paths
- RPC paste, save, health, block, chain-id match
- Public vs local http policy
- **Own mini RPC** — local node/cache you run; desk one-click attach; sovereignty + RPC relief (huge deal)
- Label honestly: yours vs public vs Anvil **lab** fork (lab ≠ mainnet)
- Polite rate limits / proxy lanes (even against your own node)
- Multicall / batch reads
- Testnet / Anvil lab RPC (labeled lab, never mainnet cosplay)
- Checklist: `TODO-LIBRARY.md` section **J**

## 2 · Keys & clear-sign

- Trezor + Suite path (real device only)
- Browser wallet Connect
- Lab HD / demo signer (never labeled Trezor)
- Clear-sign faces: send, approve, swap, stake, bridge claim, LP, revoke
- Address middle-digit confirm / lookalike gate
- Disconnect clears desk address + dependent arrows

## 3 · Move money

- PLS send
- ERC-20 send (symbol, decimals, amount on sign)
- Receive + QR (chain named)
- Tx history (desk wallet)
- Pending / failed / replaced status honesty
- Dust inbound blocked as copy-as-to

## 4 · Buy / sell doors

- Fiat onramps (honest door or live quote — never fake)
- CEX doors (Coinbase, Kraken, Coast, …)
- P2P / ProveX rails (story vs live fee labeled)
- Instant swap-in doors (ChangeNOW, Rubic, Liberty, …)
- Capital Suggest → Apply only confirmed/reported paths
- Kill / dead catalog entries stay marked dead

## 5 · Bridge

- ETH → Pulse message + fee + wrong-chain block
- Pulse → ETH opposite path (not reused UI)
- Pending messages list
- Claim ready gate + clear-sign
- Bridged asset naming (eUSDC ≠ USDC)
- Gas estimate on claim
- Stuck-message diagnosis (sigs / other chain / wait)

## 6 · Trade

- PulseX V2 / V1 labeled correctly
- Exact-in / exact-out
- Fee-on-transfer path when needed
- Slippage as coins + percent
- Stale quote kill
- 9mm V2 / V3 separate faces
- Aggregators: Piteas hops, Switch, Squirrel, …
- LP add / remove (named pair, LP token arrow)
- Farms / gauges where on-chain
- Grid plan (live price, plan-only, no silent sign)

## 7 · HEX stack

- Stake start / end / list per stakeId
- Share rate + day from contract
- Payout estimate labeled estimate
- Hedron HSI list / mint / stake (separate buttons)
- Icosa stakes
- Maximus pools
- HSI Watch / auctions as link or deep later
- Actuator and HEX-adjacent doors → live when ABIs owned
- HEX price = same source as tape

## 8 · Earn / CDP / lend

- Liquid Loans: open, add collateral, draw, repay, close (each own sign)
- Collateral ratio + liquidation price on face
- Phiat position + only-built actions as signs
- Powercity earn / flex separate
- Vault369 / INC Printer / other CDPs: door → deep
- LST (Vouch, …)
- Yield / printer style products: honest status
- Arrows follow collateral or receipt token

## 9 · Bag & watch · local portfolio (modular)

- **Own portfolio** = composed modules (bag, watch, stakes, loans, LP, prices) — not a monolith site
- Local bag truth via desk RPC / mini RPC; optional `:3131` “Ours” venue is a peer, not a hard dependency
- Shared holdings schema for desk, packs, MD reports, MCP
- Remote faces (BluBox, Lume, …) stay doors; never cosplay as Ours
- Price source named on every USD cell; soft-fail to degraded bag
- Hooks: Lena charts for history, share packs for snapshots
- Checklist: `TODO-LIBRARY.md` B9

## 10 · Markets face

- Tape board (liquid coins, ranges, sort, filter)
- Featured PLS (+ core set)
- Bubbles / heat
- Gainers / losers / vol
- Desk deep-link from tile → module
- Honesty copy: unofficial, range ≠ APY, dead ≠ burned theater
- Cache / polite Gecko–DexScreener strategy

## 11 · Charts · Lena View

- **Lena View** (`tradingview-clone` → npm name `lena-view`) = modular TradingView-shaped chart you own (MIT · LW Charts under the hood)
- Pulse Sandbox **consumes** Lena — feeds + desk chrome stay Sandbox; candles/draw/indicators stay Lena
- BarFeed adapters: tape, Dex/Gecko, hexchart UDF, share-pack OHLCV → Lena bars
- HEX / pair full charts migrate to `<LenaChart />` (or `lena-view/chart`); tiles may stay sparkline-light
- Soft-optional if package missing (desk still boots)
- No TradingView SaaS embed as default
- Checklist: `TODO-LIBRARY.md` B11

## 12 · Fees & routes

- Fee map: live stamp vs story
- Venue isolation (PulseX stamp ≠ 9mm row)
- Bridge / ProveX / CEX fee lines
- Route optimizer on stamped quotes only
- Gas strip / fair gas read
- Corridor edges on desk

## 13 · Safety

- Lookalike / middle digits
- Spam + dust policy
- Unlimited approval labeled unlimited
- Reality badges: live / door / local
- Desk Reach probe (HTTP ≠ live chain)
- Clear-sign never hides spender or chain
- No silent auto-update of the desk shell

## 14 · Ecosystem atlas

- Full catalog (confirmed / reported / unverified / dead)
- Atlas panel browse
- Eco-doors on shelf
- Stats / capital paths
- Promote door → deep module checklist
- Deeplinks to official product only when needed
- Dead list visible so people stop getting sent there

## 15 · Python data rail

- Local worker slot (health on 127.0.0.1)
- Shared pack contract (schema / MCP or HTTP)
- Research reads that are not on-chain
- OpenBB-style providers as optional packs (not desk rewrite)
- Equal install path for every user
- Never on the default sign path
- Catalog of trusted packs (community share later)

## 16 · Desk chrome · theme

- Shelf tree (job taxonomy)
- Module registry + locked cores
- Money arrows (coin / path, drag sticky)
- Save / export / import / tidy
- Empty new vs restore built map
- Esc / busy signals stay out of product face
- Widescreen grids (ui-real-estate)
- Zip / private release pack
- **Theme tokens** — dark-first Pulse look; shared with Lena View; no white flash; pretty without one-off CSS
- Checklist: `TODO-LIBRARY.md` B16b

## 17 · Contract / ABI face · easy chain reads

- ABI-first panels for unknown-but-verified contracts
- **Easy read rail:** paste address → list verified reads → call → result (human + MCP)
- Shared polite RPC / multicall / ERC-20 helpers for every module author
- Read favorites / write gated by clear-sign
- Verified source / explorer link; proxy→impl one-click
- Custom module from ABI without a new website
- Builds on `lab/ABI-FIRST.md` + `lab/PROTOCOL-READS.md`
- Checklist: `TODO-LIBRARY.md` section **I**

## 18 · Names, NFT, collect

- Name services / identity doors → live if on-chain
- NFT view (desk wallet)
- No pretend floor-price if feed missing

## 19 · Explorers & evidence

- Blockscout / scan deep links
- Tx / token / address open from cards
- Optional local log / receipt decode
- Simulation sidecar later (Temper-style) — host-later, not spine

## 20 · Lab & testnet

- Hoodi / test market / test loop
- Anvil fork exercises
- Labeled practice money only
- Same clear-sign habits as mainnet paths

## 21 · Multi-chain exit (narrow)

- Only what Pulse users need to leave/enter
- No “support every L2” sprawl
- Ethereum arm + bridge + exit doors stay honest

## 22 · Operator equality kit

- Same modules shipped to every install
- Document how to add a module (CONTRIBUTING / modular-first)
- No Pro tier that unlocks data
- Optional user-supplied API keys: same UI for everyone who pastes one

## 23 · Share codes (walks + data packs)

- Short code / file expands into someone’s invented step walk (buy → bridge → pool → stake → lend → …)
- Optional graphs + datasets travel with the pack
- Receivers download once; **audit** sample vs chain/public feed instead of everyone re-pulling
- Never auto-sign — desk lays the path; human confirms
- Checklist: `TODO-LIBRARY.md` section D

## 24 · Institutional reports + AI read

- Cover the data types a serious allocator wants (prices, positions, flow, protocol state, fees, risk, reference)
- Export report bundles (JSON/CSV/MD + provenance) for humans
- Full AI integration via **schemas + MCP/OpenBB worker** — agents connect and read; they don’t own the signer
- Same install for everyone; optional keys pasted locally
- Checklist: `TODO-LIBRARY.md` section E

## 26 · Third-party protocol modules

- Outsiders build components for **their** protocols on the same desk
- Contract: registry module + panel + optional chain reads + clear-sign if it writes
- Community shelf labeled; default unverified until curated
- Scaffold + CONTRIBUTING so they don’t invent another website
- **Easy audit:** one-click checks (contracts, ABI hash, spenders, live probe, permissions) + MD/MCP audit report
- Checklist: `TODO-LIBRARY.md` section **H** (esp. **H3b**)

## 25 · Gap gates (not optional chrome)

Build every subject **through** these or the universal front end is cosplay:

1. Setup equality (desk without Python; worker optional)  
2. Attack surface (packs / MCP allowlists)  
3. Fiat/KYC honesty (doors ≠ bank)  
4. RPC/indexer physics (packs + polite + cache)  
5. Pulse-first scope (don’t lie “universal coverage”)  
6. Curation (statuses, featured walks, dead list)  
7. Phone usability. Track the phone viewport, browser, input method and signer separately for each walk. Check whether a user can open the shelf, read the full recipient and amount in clear-sign, cancel, and return to the canvas after a wallet handoff. Record which steps were exercised on a physical phone and which used desktop emulation.
8. Clear-sign assurance debt  
9. Advice/legal line on AI MDs  
10. Survival / who builds  
11. Agent iron box (no silent sign)  

Checklist: `TODO-LIBRARY.md` section **G**

---

## How subjects map to shelf

| Subject | Shelf home |
|--------|------------|
| 1 Network & RPC | network |
| 2 Keys & clear-sign | wallet (device / soft) + every canSign module |
| 3 Move money | wallet / move |
| 4 Buy / sell | buy |
| 5 Bridge | bridge |
| 6 Trade | trade |
| 7 HEX stack | earn / stake + plan / hextools |
| 8 Earn / CDP | earn |
| 9 Bag & watch | plan / bag + wallet / watch + safety |
| 10 Markets | plan / reference + tape/bubbles surfaces |
| 11 Charts | under markets + HEX / pair modules |
| 12 Fees & routes | plan / fees |
| 13 Safety | plan / safety |
| 14 Atlas | plan / reference + eco-doors |
| 15 Python rail | plan / local + future worker shelf |
| 16 Desk chrome | always-on shell |
| 17 ABI face / easy reads | plan / reference + MCP read tools |
| 18 Names / NFT | plan / names |
| 19 Explorers | plan / scan |
| 20 Lab | network + trade test modules |
| 21 Exit | buy + bridge |
| 22 Equality kit | process / docs, not a card |
| 23 Share codes | plan / reference + import; walk poster on desk |
| 24 Reports + AI | export + local MCP worker; not a separate Pro app |
| 25 Gap gates | process — every subject |
| 26 Third-party modules | community shelf + scaffold; through G2/G6/G8/G10 |

---

## Next (when asked)

1. Per-subject **module families** (still coarse) under each heading.  
2. Only then the long todo drip (1000+) hung on these IDs.  
3. Do not merge this into `tts/out/_open_todos_unique.txt` — Sandbox lab owns it.

