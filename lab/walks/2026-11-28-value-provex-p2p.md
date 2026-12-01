# ProveX P2P on-ramp value walk

**Persona:** US user · Venmo/Zelle/Cash App → Pulse USDC via **ProveX** (explicitly not Coinbase) · then swap · skeptical of Peer vs ProveX mixups.  
**Surface:** Live Pulse Sandbox `http://127.0.0.1:5179/` · findings only (no code changes).  
**Date:** 2026-11-28

---

## 1) Walk path taken

1. **Reset desk** → empty map (`on-map · 0`).
2. **Seed starter** → default CEX stack (Coinbase, Pulse Bridge, PulseX / Piteas / 9mm, 0xCoast from suggest path in some runs).
3. **Add ProveX** · shelf `Bridges & ramps` → `Fiat & P2P` → filter `ProveX` → add node (also re-seeded with ProveX filter so starter + ProveX landed together in one pass).
4. **Pick rail** → **Venmo** chip on ProveX node; hint updates to `Venmo → ProveX USDC · protocol 2% · Venmo fees outside ProveX`.
5. **Suggest opt** → saw `Add CEX path` / `Add Coast + DEX set` / **`Drop Coinbase`** (when Coinbase + ProveX both mapped) · applied **Stamp DEX quotes** once when that was the apply chip.
6. **Fee honesty** → expanded ProveX **Details** · on-chain panel showed **200 bps (2%)** when RPC gate cleared earlier; during heavy quote load node dropped to **door** + `rpc: slow down` while still showing rail meta.
7. **Peer contrast** → added **Peer** from same Fiat & P2P group; Peer face now includes **`≠ ProveX`** and ~**395 bps** spread pack vs ProveX **2% protocol**.
8. **Post-USDC** → changed PulseX **From → USDC** to model swap after ramp (defaults remain **PLS → HEX** until user changes).
9. **Fee Map** → with Venmo selected and ProveX on desk, strip sometimes read **`ProveX · Venmo → PulseX · $100→10× · keep ~$963 · fees ~$37`**; with **0xCoast** on map it often preferred **`0xCoast → PulseX · keep ~$972`** and nudged **try Coast · save ~$10** — correct for fee math, confusing for “I chose ProveX” intent.

---

## 2) Stuck / trust gaps (ranked)

| Rank | Gap | Why it hurts P2P users |
|------|-----|-------------------------|
| **P0** | **Starter desk = Coinbase + bridge**, not P2P | Persona opens with CEX path they said they don’t want; Fee Map and Coinbase pack dominate before ProveX is found. |
| **P0** | **Rail discovery buried** | Venmo/Zelle live under nested **Bridges & ramps → Fiat & P2P**; no top-level “US P2P” entry; filter works only if user guesses “ProveX”. |
| **P1** | **Fee Map scores cheapest hop, not chosen entry** | With 0xCoast on desk, strip highlights Coast even after **Venmo** chip; user can’t tell if desk “heard” their rail. |
| **P1** | **Post-land swap not wired to story** | DEX widgets default **PLS → HEX**; no “you’ll hold Pulse USDC — quote swap here” lane tied to ProveX; user must discover **USDC** in From. |
| **P1** | **ProveX live vs door flicker under RPC quote storm** | Parallel DEX **Quoting…** + provex eth_call → shelf demotes to **door**; looks like ProveX isn’t real while Venmo is selected. |
| **P2** | **Peer vs ProveX** (improved) | ProveX checklist says **Peer ≠ ProveX**; Peer door now shows **≠ ProveX** in this walk — good. Still easy to add wrong door first if shelf order unclear (~395 bps Peer vs 2% ProveX). |
| **P2** | **External P2P fees** | Honest line **“Venmo fees outside ProveX”** but no example ($0 instant vs seller spread); user can’t sanity-check all-in. |
| **P2** | **Suggest opt vocabulary** | Chips rotate **Add Coast**, **Drop Coinbase**, **Stamp DEX** — never a plain **“Add ProveX + DEX (no CEX)”** one-tap for this persona. |
| **P3** | **Ecosystem Atlas optional** | Atlas not on starter; power users could pick rails from catalog but cold start doesn’t surface it next to Fiat & P2P. |

---

## 3) Top 5 “add this” features (user value)

| # | What | Why | Effort | kill_if |
|---|------|-----|--------|---------|
| 1 | **“P2P starter” preset** (ProveX + one DEX + gas note; no Coinbase/bridge) | Matches Venmo/Zelle intent in one click; removes CEX whiplash. | **S** | Product wants one universal starter only. |
| 2 | **Fee Map “my entry” pin** when a ProveX rail chip is active (`ProveX · Venmo → …` always lead line; Coast as compare, not replacement) | Proves desk listened; restores trust after rail pick. | **M** | Scoring must stay purely min-fee with no override. |
| 3 | **Post-USDC swap strip** on DEX node when ProveX on map (default **USDC →** user’s To; “after ProveX” label) | Closes “I landed USDC — now what?” without map archaeology. | **M** | DEX panel stays asset-neutral forever. |
| 4 | **All-in fee teaser** on ProveX face: `2% protocol + Venmo (ext.) + gas ×2 + swap slippage` with link to Fee docs | Fee honesty for skeptical on-rampers. | **S** | Legal won’t allow bundled estimates. |
| 5 | **Atlas / shelf shortcut** `US P2P → ProveX` with rail chips mirrored (add + select rail before zoom) | Fixes discovery without reading nested groups. | **M** | Atlas duplication maintenance cost. |

---

## 4) What already works

- **Full US-relevant rail grid** on ProveX: Zelle, Venmo, Cash App, Revolut, Wise, Monzo, Mercado Pago.
- **ProveX node copy** is strong when visible: Pulse USDC address, **PLS gas ×2**, **Peer ≠ ProveX**, **not token bridge**, **deep-link** honesty.
- **On-chain 2% protocol** (200 bps) with **Fee docs** + **Open ProveX** when RPC gate passes; eth_call promoted shelf to **live** in an earlier step this session.
- **Rail-aware hints** (`Venmo → ProveX USDC · protocol 2% · Venmo fees outside ProveX`).
- **Fee Map can** express full hop **`ProveX · Venmo → PulseX · $100→10×`** with keep/fees when ProveX wins entry scoring.
- **Suggest opt** can offer **`Drop Coinbase`** when CEX + ProveX coexist — aligned with anti-Coinbase persona once discovered.
- **Peer door** surfaces **`≠ ProveX`** and higher spread pack (~395 bps) for contrast when both are on-map.

---

## 5) One-line verdict

**Highest-leverage add for ProveX users:** a **P2P-first desk preset** plus **Fee Map pinned to the active ProveX rail** so Venmo/Zelle paths are discoverable in one click and the top strip never looks like Coinbase/0xCoast hijacked their choice.