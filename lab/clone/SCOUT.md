# Clone scout (todo writer)

**Role:** Hunt gaps vs https://pulsechain.com until the unofficial board wins on every metric.  
**Does not code product** — only writes `lab/clone/queue.json`.  
**Owns write:** `lab/clone/queue.json` (+ this note’s tick line).

## Target
Local: `http://127.0.0.1:5179/tape.html`  
Official: `https://pulsechain.com/`  
**Primary agent queue:** `lab/starters/clone/` (mint from `SITE-BACKLOG.md`). `queue.json` is optional machine helper.  
**Naming:** this is the PulseChain.com clone track — not “Pulse Tape” (that’s the markets board).

## Each tick
1. Smoke both (browser or fetch). Vite must be up — start `npm run dev` in `pulse-sandbox` if down.
2. Compare: hero, ranges, $, candles, all coins, desk link, DexScreener trade, mobile 390px, toolbar, first-paint, ATL accuracy, honesty (no fake burn totals).
3. Dedupe against open queue (`id` or same title → bump `seen` only).
4. Append **new** P0–P2 items only. Empty open ≠ done — rotate surfaces and keep finding.
5. Update `tickNote` + `updated`. Short chat: n new · n open · top gap.
6. Review the diff for the scout tick. Only queue changes belong to the scout. Leave concurrent fixer changes in place and report any unexpected scout edits.

## Severity
- **P0** — broken / lying / invisible primary CTA / wrong money number
- **P1** — clear loss vs official or missing beat-metric
- **P2** — polish

## Stop
Pump says **stop clone** / **stop scout** → do not re-arm.  
Kill file: `lab/STOP_CLONE_WAKES` (create to pause both clone wakes).

## Wake from the repository root

Run `powershell -File scripts/wake-clone-scout.ps1`. After eight minutes the script prints one scout prompt for the runner. Pass `-Seconds 0` to inspect the prompt immediately. The script checks the stop file before and after waiting.
