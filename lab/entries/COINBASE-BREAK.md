# PAIR — Coinbase on-ramp (desk sim → build)

**Verdict:** **Pull OK · UX breaks on flatUsd display + origin note + recalc** — `onramp-coinbase` is found by Fee Map pull; legs arrive with correct ids/bps; flat USD legs look empty after pull; corridor Recalc ignores USD flats.

**When:** 2026-11-28 · desk `http://127.0.0.1:5179/`

## Sim path

1. Reset desk · shelf **Fees & routes** → add **Coinbase** + **Fee Map**.
2. Coinbase panel: edit fees to lab **Profile B** (Advanced Intro taker) — spread **90** bps · trade **$0** · withdraw **$8**.
3. Expand **Leg ids (Fee Map)** on Coinbase node — ids `onramp-spread` / `onramp-fixed` / `onramp-withdrawal` match spec.
4. Fee Map → **Pull from desk** — first hop label **Coinbase**; spread leg shows **90** bps.
5. **Open Coinbase** — deep-link `https://www.coinbase.com` (no in-panel URL note unlike Bridge/Kraken doors).
6. **Recalc** with start amount `1000` — only pct legs affect math; USD withdraw/trade flats not deducted (warnings).

## Breaks (Build lane)

### 1. Fee Map flat legs blank after pull

**Symptom:** Pulled `onramp-fixed` and `onramp-withdrawal` show flat editor with placeholder `0` — node still has `$0` / `$8` on Coinbase panel.

**Cause:** On-ramp legs use `flatUsd`; `FeeMapPanel` `LegRow` only reads `flatWei`.

**Fix:** Show/edit `flatUsd` when `flatWei` is absent; keep `flatWei` path for base-unit hops.

### 2. Corridor math ignores on-ramp USD flats

**Symptom:** Recalc applies 90 bps spread only; trade/withdraw USD legs warn and do not reduce notional.

**Cause:** `applyLegs()` in `compute.ts` — flat legs require `flatWei`; `flatUsd` is explicitly “ignored in base-unit math.”

**Fix (scope):** Document as expected until USD→base oracle; avoid duplicate `flat missing flatWei` when `flatUsd` is set. Optional later: fiat corridor mode.

### 3. No origin link note on On-ramp node

**Symptom:** Meta line does not show `reachable · coinbase.com` like Bridge/Kraken/ProveX doors.

**Fix:** Match door meta + `title` on origin string; keep deep-link button.

### 4. Stale code defaults vs lab pack

**Symptom:** New Coinbase node ships **125** bps · **$0.99** · **$2.49** — lab `fees/coinbase.md` recommends Profile B **90 / 0 / 8** for Advanced Intro planning.

**Fix:** Update `DEFAULT_ONRAMP_FEES` + leg notes in `onramp.ts`; refresh lab pack “defaults” section.

### 5. Leg ids details click (minor)

**Symptom:** Expanding **Leg ids (Fee Map)** on Coinbase can be intercepted by overlapping flow chrome when Fee Map node is stacked.

**Mitigation:** Fit view / separate nodes; z-index not changed in this pass.

## Pull-from-desk contract (verified)

| Check | Result |
| --- | --- |
| Node id `onramp-coinbase` on map | pass |
| `pullCorridorHopsFromDesk` finds type `onramp` | pass |
| Hop id `hop-onramp-coinbase` | pass (in cloned hop) |
| Hop label from `venueLabel` | **Coinbase** |
| Leg ids stable | pass |
| Role `onramp` | pass |

## Build checklist

- [x] `DEFAULT_ONRAMP_FEES` → 90 / 0 / 8 + Advanced notes
- [x] `OnrampNode` origin link note
- [x] `FeeMapPanel` `flatUsd` display/edit
- [x] `applyLegs` — no spurious `flat missing flatWei` when `flatUsd` present
- [x] `npm run build` (tsc-clean)

## Operator replay

```text
Shelf → Coinbase → Fee Map → edit fees → Pull from desk → confirm Coinbase hop + legs → Open Coinbase
```

Lab fee pack source: `lab/fees/coinbase.md` (Profile B JSON block).