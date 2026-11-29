# PAIR — TokensExpress entry door

**When:** 2026-11-28 · **Host:** `http://127.0.0.1:5179/`  
**Verdict:** **BLOCKED** — `entry-tokensexpress` · **down** from this desk · `tokensex.link` **403**.

## Module gate

| Check | Result |
| --- | --- |
| Shelf id | `entry-tokensexpress` |
| Origin | `https://tokensex.link` |
| Alternate fronts | **none found** (`www.tokensex.link` also **403**; Gibs uses TE backend but is a different door) |
| Defaults | **30 bps** planning (ETH path uses official bridge contracts when UI loads) |
| Fee Map role | `bridge` |
| Reality | **down** (`MODULE_REALITY`) |

## Sim path

Shelf shows **down/blocked** · fee pack still editable for planning · Open link may work in browser off-desk.

## kill_if

Labeling TokensExpress **door-up** on Reach while probe is **403**. Treat as blocked until origin serves HTML to desk fetches.

## WAVE 100 shelf honesty

- `MODULE_REALITY["entry-tokensexpress"]` = **down**
- Entry door face: `blocked from desk · tokensex.link 403`
- Reach overlay must not promote to door until `tokensex` probe **ok** (`publishDeskReachOverlay`)

## Build

- [x] Reach probe notes `403 blocked from desk`
- [x] corridorNote + law updated in `entries.ts`
- [x] tsc-clean