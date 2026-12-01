# Value-first buy walk — 2026-11-28

**Persona:** First-time crypto user with USD in a Coinbase-linked bank account. Goal: land on PulseChain and swap toward HEX/PLS with minimal confusion. Never opened Pulse Sandbox before.

**Live desk:** `http://127.0.0.1:5179/` · Reset desk (confirmed) · Seed starter when noted.

---

## 1) Walk path taken

- Landed on **Pulse Sandbox** — top bar shows chain/RPC/gas/`no address yet` before any buy story.
- **Reset desk** → near-empty canvas (`on-map · 0`), single PulseChain network card; FEE MAP says **“add how you buy · $100→10× scored here”** plus a Coast savings teaser with no Coinbase context.
- Tried to start without reading docs → clicked **Suggest opt** → **Add CEX path** (only obvious “buy” affordance besides Seed).
- Corridor appeared: **Coinbase → Pulse Bridge → PulseX + Piteas + 9mm**; FEE MAP: `keep ~$895 · fees ~$105` vs Coast `keep ~$972` (~$77 save).
- **Fit View** to see cards; read **On-ramp** face → **Open Coinbase**; **Bridge** → **Open Pulse Bridge** (ETH→Pulse inbound selected).
- **Stamp all** on DEX row → quotes raced (PulseX timeout · Piteas ok · 9mm ok); Suggest flipped to **Add Coast + DEX set** and later **Drop Coinbase** after Coast landed — still chasing HEX quotes, not “what do I do on Coinbase first?”
- Second pass per script: **Reset** → **Seed starter** → same CEX corridor (`on-map · 5`), strip `Coinbase → Pulse Bridge · e… → PulseX` and cue **Stamp all DEX**.
- Explored swap cards: default **1000 PLS → HEX**, slippage %, **Build swap preview** disabled; hint mentions **Lab HD** only.
- Did **not** complete a real sign/send (expected); relied on **Open …** deep links as the practical exit.

---

## 2) Where you got stuck / confused (ranked)

1. **No first-run story on an empty desk** — blank grid + `on-map · 0` feels broken; “Seed starter” and “Suggest opt” are operator verbs, not “I have money on Coinbase.”
2. **CEX path is invisible until Suggest** — empty desk nudges Coast in FEE MAP; **Add CEX path** only appears after **Suggest opt**; Seed starter helps but isn’t labeled as the Coinbase path.
3. **Coinbase → ETH → bridge loop unexplained on the face** — On-ramp says “fee pack manual”; Bridge assumes **ETH inbound**; a Coinbase newbie doesn’t know they must buy **ETH**, withdraw to a wallet, then bridge (not “buy PLS on Coinbase”).
4. **Jargon wall** — door/live, bps, Stamp, FEE MAP, `$100→10×`, Lab HD/Anvil #0, OmniBridge, agg; subtitle is dev-facing (“site up does not mean swap-ready”).
5. **Three DEX twins with no pick-me** — PulseX/Piteas/9mm overlap; Stamp all helps ops but the user still asks “which app do I open?”
6. **Fiat mental model vs UI** — scoring is in **$ keep/fees**; swap inputs are **1000 PLS** with no “I’m putting in $500 from the bank.”
7. **Wallet gate on preview** — `no address yet` + disabled **Build swap preview** + “Set Lab HD…” blocks the “see my swap” moment; no MetaMask/Trezor path in the buy story.
8. **Suggest pivots away from Coinbase** — after Stamp all, **Drop Coinbase** / Coast stack without a plain “your CEX path costs ~$77 more because bridge + spread” sentence on the apply button.
9. **Strip truncates the story** — `Coinbase → Pulse Bridge · e…` hides the middle hop on the one line users actually read.
10. **Overlapping cards** — after Fit View, On-ramp/Bridge/DEX stacks still bury **Open Coinbase** as step 1.

---

## 3) Top 5 “add this” features (ranked by user value)

### 1. **“I have $___ on Coinbase” landing preset**
- **What:** On first visit (or after Reset), one primary button: applies CEX corridor, sets $ amount in FEE MAP, pans to step 1, hides empty-grid anxiety.
- **Why users pay attention:** Answers “what do I click?” in one tap; matches their actual bank/CEX situation.
- **Effort:** **S** (wire Reset/empty state → Seed starter + Suggest CEX apply + focus step 1).
- **kill_if:** Product stays operator-lab only and doesn’t target net-new buyers.

### 2. **Numbered step rail tied to Open buttons**
- **What:** FEE MAP or a slim banner: **1 Buy ETH on Coinbase (Open)** → **2 Bridge to Pulse (Open)** → **3 Swap to HEX/PLS (best DEX link)**; grey later steps until prior marked done (manual check OK).
- **Why users pay attention:** Turns the node map into a checklist; deep links already exist — this is ordering + plain English.
- **Effort:** **M** (`deskFeeTally`/strip + corridor node order; reuse Open* handlers).
- **kill_if:** Users only ever enter with a pre-built desk URL (no empty-state traffic).

### 3. **Plain-language On-ramp + Bridge faces (Coinbase-specific)**
- **What:** Card subtitle: “Buy **ETH** with your bank → send ETH to **your wallet** → bridge here.” Kill “fee pack / manual legs / bps” on collapsed face; dollars + one warning (e.g. withdrawal fee $8).
- **Why users pay attention:** Fixes the #1 misconception (they think Coinbase sells PLS or they can bridge USD directly).
- **Effort:** **S–M** (copy + collapse Details for leg ids).
- **kill_if:** Legal/compliance forbids implied step-by-step CEX guidance (then reduce to “learn” links only).

### 4. **Single “Best swap” chip after Stamp all**
- **What:** After quotes settle, strip shows **Open PulseX** or **Open Piteas** (winner) as the only green CTA; other DEX cards collapse to “compare.”
- **Why users pay attention:** Removes choice paralysis; Stamp all already computes a winner.
- **Effort:** **M** (strip + quote bus winner already partial via agg).
- **kill_if:** Power users insist on always seeing three live quote panels (offer “Advanced compare” toggle).

### 5. **Fiat → token goal control (HEX / PLS / PLSX)**
- **What:** Top of corridor: “I want **HEX**” / “I want **PLS**” + “Starting with **$100**”; DEX panels inherit sensible From (PLS vs USDC after Coast) and show approximate outcome line.
- **Why users pay attention:** Aligns UI with why they came (HEX/PLS), not desk defaults (1000 PLS).
- **Effort:** **L** (FEE MAP amount plumbing + per-venue pair sync).
- **kill_if:** Scope is fee education only, not swap sizing.

---

## 4) What already delivers value (keep)

- **FEE MAP $ keep / $ fees** on a $100→10× scenario — rare, concrete, worth trusting once the path is visible.
- **Add CEX path** one-click corridor (Coinbase + Bridge + three DEX) — right modules for the persona.
- **Seed starter** as a fast reconstruction of the same corridor when Reset left them lost.
- **Coast vs Coinbase savings line** in strip (`save ~$77`) — honest cross-door math when user compares doors.
- **Open Coinbase / Open Pulse Bridge / Open app.pulsex.com** (and Piteas/9mm) — real exits, not pretend in-app swap.
- **ETH → Pulse (inbound)** default on Bridge — correct technical default for CEX flow.
- **Stamp all** + per-venue status (`PulseX timeout · Piteas ok · 9mm ok`) — ops-heavy but eventually answers “which DEX is alive today.”

---

## 5) One-line verdict

**Highest-leverage add for first-buy users:** a **Coinbase-dollar landing preset plus a numbered 1→2→3 step rail** that reuses existing Open links — turns today’s empty grid and jargon toolbar into “buy ETH → bridge → swap” without waiting on wallet-lab features.