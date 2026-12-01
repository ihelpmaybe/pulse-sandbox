# Crypto-user stuck walk — 2026-11-28

Persona: average crypto user, wants CEX → Pulse → swap → exit. No prior Suggest literacy. Fresh Reset → empty desk.

## What worked
- Suggest → Add Coast + DEX → Stamp all → strip `0xCoast → PulseX · keep ~$972 · agg Piteas`
- Stamp face: PulseX ok · Piteas ok · 9mm ok
- Coast preferred over Coinbase+Bridge when both present (honest fee win)

## Stuck points → todos

### P0
- [x] **Drops land in the void** — shelf / Suggest-Apply place nodes at y≈−1300…−1700 while network sits at (80,160). `placeNearView` uses `screenToFlowPosition` against current viewport, so a bad pan/zoom poisons every later drop. User sees empty grid near network; must hunt Fit View. · files: `App.tsx` `placeNearView`, `scheduleFitNew.ts`, Suggest apply placement
- [x] **Empty desk after Reset** — canvas looks blank (on-map · 0), no DEX, no buy path. **Ensure core** only keeps network — name lies. New user has no starter corridor. · files: `deskPersist.ts` `ensureLockedCore` / `App.tsx` Ensure + Reset copy, or seed DEX on Ensure
- [x] **Exit leg missing from the loop** — FEE MAP scores buy→DEX; no strip next-hop for cash-out / outbound / off-ramp. Only buried `Pulse → ETH (outbound)` on Bridge. Round-trip product stops mid-story. · files: `deskFeeTally.ts`, Suggest cues, maybe exit door pack

### P1
- [x] **Build swap preview dead without Lab HD** — button now **Need an address first** + title cue
- [x] **Drop Coinbase feels hostile** — apply face shows Coast keeps ~$X more
- [x] **Buy doors buried** — Fiat & P2P first under Bridges & ramps; shelf **OmniBridge** label
- [x] **Suggest opt opaque** — cue says Find path (button already did)
- [x] **Strip truncates hop face** — hop aliases (Omni/Coast/PulseX) + wider short labels

### P2
- [x] Desk… `<details>` stays open → closed menu body is hidden; Export/Import are inside ⋯
- [x] on-map · 0 with network present — LOCKED_MODULES counted
- [x] Topbar gas beat / RPC essay before any wallet — strip says “gas · after address” until a wallet is set
- [x] Shelf ProveX reads **live** while Coinbase **door** — Start here buttons show the L/D mark without opening the card
- [x] 9mm **Wait 3s** face mid-stamp — **Pacing · Xs** on quote buttons

## Bot handoff (ship order)
1. P0 placement (void drops) + Ensure/Reset starter honesty
2. P0 exit next-hop in FEE MAP / Suggest
3. P1 Lab address / Build preview copy
4. P1 Suggest Drop Coinbase reason + Suggest label
5. P1 shelf buy-door discoverability
6. P2 leftovers if time

Constraint: prefer existing infra; thin glue; no Origin; one owner per file race (App vs deskFeeTally vs ModuleShelf).
