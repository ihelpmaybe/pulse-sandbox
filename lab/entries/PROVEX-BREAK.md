# PAIR — ProveX SIM (desk door + fee pack)

**When:** 2026-11-28 · **Host:** `http://127.0.0.1:5179/` (Vite pulse-sandbox)  
**Verdict:** **live protocol fee** — desk `eth_call` `protocolFee()` on orchestrator stamps 200 bps; remaining breaks = deep-link + Fee Map gas leg + door overlap.

## Module gate

| Check | Result |
| --- | --- |
| Shelf id | `bridge-provex` in `src/modules/registry.ts` (`kind: "provex"`) |
| Node factory | `makeProveXNode` · `ProveXNode` registered in `App.tsx` as type `provex` |
| Module law | `src/modules/provex.ts` → `PROVEX_ORIGIN` = `https://provex.com` |
| Server | HTTP 200 on `:5179` |

Not blocked on module.

## Steps run (browser)

1. Open **Pulse Sandbox** at `http://127.0.0.1:5179/`.
2. **Doors** shelf → **ProveX** → **Add to map** (shelf shows **Remove** after add).
3. **Fit View** — ProveX node on canvas with inline **fee pack** (200 bps protocol + gas note field).
4. ProveX **Recheck** / `/bridge-probe?venue=provex` → status **reachable · provex.com** (HTTP 200, ~7 KB body).
5. Add **Fee Map** + **Coinbase** (already on saved desk in this session) → **Pull from desk** on Fee Map.
   - Hops: **Coinbase** (spread/flat legs) → **ProveX** (protocol 200 bps + gas leg pulled).
6. Attempt **Open ProveX** (primary door button on node).

## Observed (working)

- Shelf add/remove for `bridge-provex`.
- Default pack: **200 bps** `provex-service` + **gas** leg with buyer Reserve/Complete note (`provexPack.ts`).
- Inline edits on node (bps + gas note) via `ProveXFeePanel`.
- **Pull from desk** includes ProveX hop when ProveX node present; Coinbase + ProveX corridor builds without token-bridge hop.
- Bridge node no longer lists ProveX as a venue (`BRIDGE_VENUES` = official only) — dedupe toward standalone door.

## Breaks / gotchas (Build lane)

### 1. Deep-link is origin-only (no corridor context)

- **Open ProveX** calls `window.open("https://provex.com")` — matches vault `memory/crypto/deeplinks.json` but no:
  - PulseChain / USDC address guard copy on click
  - Docs fee page (`docs.provex.com/users/fees`)
  - App deep path (orders / buy flow)
- Probe only proves **HTTP reachability**, not escrow UI health.

**Build ask:** Door opens canonical URL from `deeplinks.json`; optional second link “Fee docs”; pre-click checklist string (PLS for gas, `0x15D3…` USDC) in node meta, not in vault homework.

### 2. Fee Map mangles `gas` legs on pull

On **Pull from desk**, ProveX hop copies legs with `kind: "gas"`, but `FeeMapPanel` `LegRow` only renders **bps | flat**. Gas leg displays as **0 bps** “PulseChain gas” — operator cannot see/edit the gas **note** in Fee Map; **Recalc** may warn `gas missing flatWei / flatUsd` (compute treats gas without wei/usd as incomplete).

**Build ask:** `LegRow` + hop editors support `kind: "gas"` (note + optional `flatWei` / `flatUsd`); map gas legs without coercing to pct; preserve `source: manual|inferred` on pull.

### 3. Open ProveX click blocked when desk is dense

With Fee Map (large panel) overlapping the ProveX card, automated **Open ProveX** click hit **intercepted by non-interactive div** (React Flow node overlap). Operator on a full desk may need to pan/zoom before the door button receives clicks.

**Build ask:** Raise primary door actions (z-index / portaled button) or collapsible fee pack on door nodes; “doors” lane law — fee chrome must not bury **Open** CTA.

### 4. Fee pack UX on node

- Fee panel uses **`pulsex-trade`** class — wrong mental model for P2P door.
- Long **`packNote`** paragraph + always-expanded legs make ProveX node tall vs compact door spec (`ui-real-estate`).
- Status line says **reachable** but does not surface **inferred** vs **verified** for protocol bps (only leg `source` in fine print).

**Build ask:** Door-specific fee strip (title + bps + one-line gas); collapse **Details** for packNote; badge claim grade on protocol leg.

### 5. Corridor graph wiring

`corridorEdges.ts` has **onramp → provex** when Coinbase + ProveX on desk; no **`provex → fee-map`** edge rule (PulseX → Fee Map exists). Animated corridor may not show ProveX → Fee Map without manual wiring.

**Build ask:** Optional `e-provex-feemap` rule when both ids on desk.

## What Build should automate (PAIR gate)

1. Playwright (or MCP) script: add `bridge-provex`, assert probe **up**, edit bps, **Pull from desk** with Coinbase + Fee Map, assert ProveX hop leg ids `provex-service` / `provex-pls-gas`.
2. Assert Fee Map shows **gas** leg correctly (after fix) or snapshot known break until fixed.
3. Assert **Open ProveX** navigates new tab to `https://provex.com` (mock `window.open` in unit test if E2E flaky on overlap).
4. No duplicate ProveX path on **Bridge** venue picker (regression).

## References

- Lab fees: `lab/fees/bridges.md` · `lab/fees/ramps-INDEX.md`
- On-chain 2%: orchestrator `0xc5CcE8D7AAcFDa82111bC8896Eb0F8f49888d171` (`protocolFee()`, 2026-11-28)
- Pull logic: `src/fees/fromDesk.ts` (`provex` preferred over bridge hop)

## One-line break

**ProveX lands on the desk and pulls 2% into Fee Map, but the door is bare `provex.com`, gas legs become 0 bps in Fee Map, and Open ProveX can sit under overlapping nodes.**

## Follow-up (2026-11-28 post-BUILD)

Applied after PAIR BUILD (BREAK was written after that agent finished):

1. Fee Map `LegRow` — `gas` / `slippage` kinds (no coerce to 0 bps).
2. Door — Open CTA above fee strip · Fee docs link · pre-click checklist · collapsed Details fee face.
3. Corridor — `e-provex-feemap` when ProveX + Fee Map on desk.
4. CSS — `.door-fee` / provex z-index for primary actions.
5. **On-chain** — `ProveXOnChainFeePanel` + `src/chain/provexFees.ts` (`protocolFee()` via viem `encodeFunctionData`); shelf **live** on success. Contract **unverified** — do not use bare `protocolFee()` selector (`0x2dd295cc`); full ABI path returns `20000000000000000` (2%).