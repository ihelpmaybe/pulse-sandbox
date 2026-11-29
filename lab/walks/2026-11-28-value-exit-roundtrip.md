# Value exit / round-trip walk — 2026-11-28

**Persona:** Returning user who already funded Pulse (Coinbase or Coast), bridged if needed, and swapped. Goal: **cash out** — sell on-Pulse, **Pulse → ETH** (or stay native), land off-chain or on CEX. Judges the product on whether the **fee strip tells the full round-trip story**, not just the buy leg.

**Live desk:** `http://127.0.0.1:5179/` · Reset + controlled corridors · browser walk (no source edits).

---

## 1) Walk path taken

- **Reset desk** → empty map; FEE MAP: `add how you buy · $100→10× scored here` (entry framing, not “I’m exiting”).
- **Suggest opt → Add CEX path** → corridor: Coinbase, Pulse Bridge (default **ETH → Pulse inbound**), PulseX + Piteas + 9mm (`on-map · 5`).
- Strip after apply: `Coinbase → Pulse Bridge · e… → PulseX · $100→10× · keep ~$895 · fees ~$105` · cue **Stamp all DEX**.
- **Stamp all** (two passes; PulseX often **Quoting…** / timeout while Piteas + 9mm finish) → `agg Piteas` when compare works.
- Hover/tooltip on strip (only place with full story): `buy → bridge? → DEX → multiple → DEX → bridge out → CEX` with step math, e.g. Coinbase $100→$91.10, bridge-in, DEX buy, **10×**, DEX sell ~30 bps, **bridge out ~30 bps**, **CEX sell ~90 bps**, **keep ~$894.79**; footer **ETH gas not deducted**.
- **Pulse Bridge** card: flipped **Pulse → ETH (outbound)** via direction chips → outbound pack surfaces (**OmniBridge protocol outbound 30 bps**, Pulse burn + Ethereum claim gas notes). Strip keep moved slightly (~$892–$895) but **face path unchanged** (still reads as inbound corridor: `Coinbase → Pulse Bridge · e… → PulseX`).
- With agg complete + outbound set: **Suggest opt** promoted **Add Coast + DEX set** / `try Coast · keep ~$972 vs ~$895 (save ~$77)` — **not** exit checklist or “confirm cash-out story.”
- Parallel messy path (earlier session): **Add Coast + DEX set** + accidental **Coinbase** still on map → **mixed** scoring, `drop Coinbase` / `drop bridge-in` applies; Coast clean corridor `keep ~$972 · fees ~$28` but exit cues still blocked until DEX agg.
- **Could not** reliably hit **Add exit bridge** / **Focus Bridge exit** Apply buttons in this session when bridge already on map (logic only fires for missing bridge or inbound-only); outbound flip was manual on the card (overlay blocked first click until Fit View / Escape).

---

## 2) Where the round-trip story breaks (ranked)

1. **Strip face is buy-corridor only** — `Coinbase → Pulse Bridge · e… → PulseX` + keep$/fees$; **no visible sell → bridge out → CEX sell** legs despite keep$ already baking them in (tooltip-only). Returning user reads “I’m still planning entry.”
2. **Exit mode doesn’t exist** — empty/reset copy and next-hops are buy/Stamp/Coast upsell; no “**I’m cashing out**” preset that reorders cues (sell DEX → outbound bridge → Coinbase sell / bank).
3. **Suggest fights the exit job** — after Stamp + agg, priority is **Coast savings** or **Drop Coinbase**, not **set bridge outbound** (inbound is default on CEX Apply) or “your $X leaves via OmniBridge + CEX spread.”
4. **Outbound bridge is buried** — same node as inbound; direction chips easy to miss; first walk showed **inbound** gas (~**65 ETH confs** mint note) while exit user needs **outbound** story (**claim on Ethereum**). No strip line for bridge **wait/confs** on exit.
5. **CEX round-trip asymmetric on the map** — Coinbase card emphasizes **withdraw $8 + buy spread**; **sell spread** on exit is in planning math only, not a leg users can see matched to “sell ETH for USD.”
6. **DEX stamp is a gate to any exit cue** — `exitLegNextHop` waits for `agg.best.vs.length > 0`; partial stamp (PulseX timeout) keeps user on **Stamp another DEX** instead of “you’re done swapping, plan exit.”
7. **Gas honesty is tooltip-only** — `ETH gas not deducted` on full round-trip; outbound pack gas fields are **manual/inferred**, not folded into keep$ on the face.
8. **Coast exit ambiguity** — Coast `keep ~$972` scores native entry + planned exit in one number; strip doesn’t say whether exit is **reverse Coast**, **bridge + CEX**, or **stay on Pulse**.
9. **Mixed-door tax on comprehension** — CEX Apply + Coast Apply stacks Coinbase + bridge-in + Coast; user must **Drop Coinbase** / **Drop bridge-in** before the strip matches reality — extra ops for someone who only wants exit math.
10. **Physical UX** — overlapping DEX/bridge cards blocked **Pulse → ETH (outbound)** click until layout/escape; undermines “one strip tells the story.”

---

## 3) Top 5 “add this” features by user value

### 1. **Round-trip face on FEE MAP (exit legs on the one line users read)**
- **What:** After entry is mapped, strip shows e.g. `… → 10× · sell (agg X) · bridge out · CEX sell · keep ~$892` with optional `−$8 withdraw counted once` chip; buy corridor shrinks or moves to second line.
- **Why:** Returning users judge **cash-out keep$**; tooltip math is invisible on widescreen skimming.
- **Effort:** **M** (`deskFeeTally` face + `DeskStrip` layout; reuse `scoreUserRoundTrip` steps).
- **kill_if:** Product commits to tooltip-only planning and rejects one-line round-trip marketing.

### 2. **“Cash out” Suggest opt (exit-first, not Coast upsell)**
- **What:** When `detectRoundTripEntry` + any DEX stamped: Apply **Focus outbound bridge** or **Add exit bridge**, then **Open Pulse Bridge** / **Open Coinbase** step rail; suppress Coast compare unless user picks “optimize entry.”
- **Why:** Exit users hit **Add Coast + DEX set** after they’ve already bought — feels like a detour.
- **Effort:** **M** (`suggestOpt` priority: exit leg before `scoreCoastRoundTrip` compare / atlas).
- **kill_if:** Desk stays entry-optimization only.

### 3. **Bridge direction baked into Apply (CEX path = in+out story)**
- **What:** **Add CEX path** lands bridge with **inbound selected for entry** but strip immediately cues **toggle outbound for exit** or adds a second ghost hop `bridge out` on the face; one-click **Flip to exit** on strip (not only inside card).
- **Why:** Default **ETH → Pulse** mislabels the mental model once user is holding PLS/HEX on Pulse.
- **Effort:** **S–M** (strip chip + `suggestExitLeg` when `coinbase+bridge` and post-stamp).
- **kill_if:** Bridge module stays a passive bookmark with no direction UX.

### 4. **Exit latency + gas on the strip (confs / claim, not only bps)**
- **What:** Short exit strip notes: inbound `~65 ETH confs mint` vs outbound `claim on Ethereum after validation` + link to gas strip beat; optional planning minutes, not just 30 bps.
- **Why:** Cash-out users fear **stuck funds** more than 0.3% protocol fee.
- **Effort:** **M** (bridge pack copy + strip `nextHop`; optional `BridgeOnChainFeePanel` Recheck surfacing).
- **kill_if:** All bridge timing treated as out-of-scope “go read docs.”

### 5. **“I’m already on Pulse” desk seed (skip buy, score exit only)**
- **What:** Toolbar preset: Coast or Coinbase **off-map**; DEX set + optional bridge outbound; FEE MAP scores **sell → bridge out → CEX** from `$notional on Pulse` (or wallet balance later).
- **Why:** Persona for this walk never needs another buy door — current empty desk forces buy vocabulary.
- **Effort:** **M** (seed module list + `hopsForUserRoundTrip` entry mode `exit-only`).
- **kill_if:** Sandbox is strictly simulate-full-loop-from-zero only.

---

## 4) What already works on exit

- **Planning engine includes full loop** — tooltip step list: DEX sell, **bridge out ~30 bps**, **CEX sell ~90 bps**, keep$/fees$ consistent (~**$895** Coinbase path vs ~**$972** Coast on $100→10×).
- **Outbound bridge pack exists** — flipping **Pulse → ETH (outbound)** swaps legs to **30 bps outbound**, Pulse burn + Ethereum claim gas notes (inbound mint confs note no longer dominates).
- **`suggestExitLeg` hooks** — **Add exit bridge** / **Focus Bridge exit** defined when bridge missing or still inbound (when agg compare is satisfied).
- **Coast corridor** — dropping Coinbase + bridge-in yields a **cleaner exit math** path and lower fee drag on the same keep$ framing.
- **Stamp-all + local agg** — when quotes land, **agg Piteas** (etc.) informs which DEX to use for **sell** leg planning, not only buy.
- **Open Pulse Bridge / Open Coinbase** deep links remain the practical execution exits.

---

## 5) One-line verdict

**Highest-leverage add:** Put the **exit half of the round trip on the FEE MAP face** (sell → outbound bridge → CEX keep$) and route **Suggest opt** to **outbound/cash-out** once the user has stamped DEX — today the strip scores the full loop in a hover title but **tells a buy story on the surface**, so returning cash-out users bounce to Coast upsell instead of trusting their exit number.