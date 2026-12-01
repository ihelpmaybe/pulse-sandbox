# PAIR — SimpleSwap entry door

**When:** 2026-11-28 · **Host:** `http://127.0.0.1:5179/`  
**Verdict:** **PASS (door)** — `entry-simpleswap` · **70 bps** planning · **no free desk quote**.

## Module gate

| Check | Result |
| --- | --- |
| Shelf id | `entry-simpleswap` |
| Origin | `https://simpleswap.io` (site **200**) |
| API | `https://api.simpleswap.io/v3/estimates` · **x-api-key required** (401 on unauthenticated `v3/currencies`) |
| Defaults | **70 bps** (0.4–1% mid) |
| Hop id | `hop-entry-simpleswap` |
| Reality | **door** — do not invent partner keys |

## Sim path

Doors shelf → SimpleSwap → add → Fee Map pull → Open SimpleSwap (checkout quote).

## Breaks (minor)

- Service fee is quote-dependent; defaults are planning legs only.
- API v3 is affiliate/partner keyed — desk stays deep-link + fee pack until a partner key is filed deliberately.

## kill_if

Shipping in-module quote without a real partner key.

## Build

- [x] Desk Reach probes `simpleswap.io` + `simpleswap-api` (401 labeled)
- [x] tsc-clean