# PAIR — RampNow entry door

**When:** 2026-11-28 · **Host:** `http://127.0.0.1:5179/`  
**Verdict:** **DOOR** — shelf `entry-rampnow` · fee pack **390 bps + $0.44 flat** · **partner quote API only** · Fee Map pull via `entry-door` type.

## Quote API dig (2026-11-28)

| Probe | Result |
| --- | --- |
| `POST https://api.rampnow.io/api/partner/v1/ext/ramp_order/quote` (no headers) | **401** · `{"code":100002,"message":"not_authorized_err",...}` |
| `POST https://api.sandbox.rampnow.io/.../quote` (no headers) | **401** · same `not_authorized_err` |
| Docs | [Get a quote](https://docs.rampnow.io/api-reference/onramp-&-offramp-intent/get-a-quote) · [Authentication](https://docs.rampnow.io/api-reference/authentication) — **X-RAMPNOW-API-KEY** + timestamp + **HMAC-SHA256** sign |

No anonymous / key-free quote path found. Desk **does not** add `RampNowQuotePanel` until operator provisions partner (sandbox) credentials.

**kill_if:** RampNow documents a public estimate endpoint **or** partner sandbox key is filed for desk HMAC signing.

## Module gate

| Check | Result |
| --- | --- |
| Shelf id | `entry-rampnow` · `NEW_ENTRY_DOORS` → registry |
| Node | `makeEntryDoorNode(ENTRY_RAMPNOW)` · type `entry-door` |
| Defaults | ramps-INDEX card **3.9% + €0.40** → **390 bps** · **$0.44** planning flat |
| Deep-link | `https://rampnow.io` · meta `reachable · rampnow.io` |

## Sim path

1. **Doors** shelf → **RampNow** → **Add to map**
2. Confirm spread **390** bps · trade **0.44** · withdraw **0**
3. **Leg ids** → `onramp-spread` / `onramp-fixed` / `onramp-withdrawal` · hop `hop-entry-rampnow`
4. Add **Fee Map** → **Pull from desk** → hop label **RampNow**
5. **Open RampNow** → new tab origin

## Breaks (minor)

- **EUR flat modeled as USD** on panel ($0.44) — planning only; checkout quote wins.
- **claim_grade** stamped on spread leg note (`inferred`); meta reads regex from leg.

## Build fixes

- [x] `OnrampFeePanel` preserves `feeHop.id` + `feeHop.role` on edit
- [x] `src/chain/rampnow.ts` — partner URL constants + `probeRampNowQuoteAuth` (401 gate check)
- [x] `npm run build` tsc-clean