# Desk foundation — zoomed backlog (post-clone burn)

**Goal:** Strengthen the **desk shell** (D0 → thin D1). Not more tape polish. Not a second app.

**When to use:** Clone backlog has no open **P0/P1**, and at most leftover **P2** (finish those first). **Skip clone Domain J** stretch unless human says otherwise.

**Done =** `npm run typecheck` green + wired slice (see `.cursor/rules/desk-ship.mdc`).

**Stop:** `lab/STOP_CLONE_WAKES` or human says stop.

---

## Domain S — Clear-sign & honesty (D0)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| S01 | P0 | 2–3 | Every write path goes through clear-sign kit | Grep shows no bypass sendTx / signTypedData outside kit |
| S02 | P0 | 1–2 | Lab HD never labeled Trezor / hardware / emu | UI copy + comments; Test/demo HD wording only |
| S03 | P1 | 1–2 | Door vs live badges on buy/sell/bridge cards | Shelf shows door where off-desk; no fake ACH |
| S04 | P1 | 1 | Mainnet-nag scrub: no “try a tiny swap” CTAs | Copy audit clean |

## Domain R — RPC / polite pipe (D0)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| R01 | P0 | 2–3 | RPC corner: chain-id match + health face | Wrong chain visible; attach/retry clear |
| R02 | P1 | 2 | Polite layer: backoff + single flight on public RPC | Burst load doesn’t stampede |
| R03 | P1 | 2 | Multicall batch for common desk reads | Spot check: fewer eth_call storms |
| R04 | P2 | 2 | Desk Reach shows pipe bottleneck | Health/reach UI names RPC choke |

## Domain K — Shelf / ModuleDef (D0)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| K01 | P0 | 2 | Shelf groups + ModuleDef contract enforced | New module must declare group + reality |
| K02 | P1 | 2 | Reality badges: live / door / local | Every shelf card has one |
| K03 | P1 | 2–3 | Module audit stub face (H3b lite) | Open panel lists permissions / no shell |
| K04 | P2 | 2 | Atlas status labels on eco doors | confirmed / reported / unverified / dead |

## Domain P — Persist / theme (D0)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| P01 | P1 | 2 | Export / import desk state without secrets | Round-trip JSON; keys never in export |
| P02 | P1 | 1–2 | Theme tokens file shared by modules | CSS vars in one tokens source |
| P03 | P2 | 2 | Tidy / money arrows chrome stable | No layout jump on load |

## Domain W — Desk rails (thin D1 — only after S/R/K P0 done)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| W01 | P1 | 2–3 | Easy chain-read / ABI face on desk | Paste address → read common fields |
| W02 | P1 | 2 | Walk pack import (view only, no auto-sign) | Load pack; steps listed; never broadcast |
| W03 | P2 | 3 | Mini RPC attach docs + desk affordance | START-HERE path; optional attach UI |
| W04 | P2 | 2 | MCP/worker soft-offline mode | Desk usable if worker missing |

---

## Playlist (3–5h)

**Tonight / next wake:** S01 → S02 → R01 → K01 → K02 → S03 → R02 → P01 → P02 → W01

**Not this lane:** clone J01–J06, TradingView embed theater, full coin universe.
