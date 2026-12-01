# PAIR — ChangeNOW entry door

**When:** 2026-11-28 · **Host:** `http://127.0.0.1:5179/`  
**Verdict:** **PASS** — `entry-changenow` · **live quote** · v3 estimate · pull OK.

## Module gate

| Check | Result |
| --- | --- |
| Shelf id | `entry-changenow` |
| Origin | `https://changenow.io/currencies/pulse` |
| Quote API | `GET vip-api.changenow.io/v3/exchange/estimate` (anonymous) |
| Presets | BTC→PLS (`btc`/`btc`→`pls`/`pulse`), ETH→PLS |
| Defaults | **75 bps** manual pack · v3 embeds service fee in `rate` (no fee split) |
| Reality | `live` (same tier as Rubic/Liberty quote-only) |
| Corridor edge | `e-entry-changenow-pulsex` when PulseX on desk |

## Live quote probe (this PC)

`fromAmount=0.0001` BTC → `toAmount` ~1.12M PLS · `provider: changenow` · HTTP 200.

## Sim path

Shelf → ChangeNOW → **Quote** (preset + amount) → `lastQuote` stamp → fee panel → Fee Map pull → Open ChangeNOW.

## Breaks (minor)

- **spreadBps** not auto-stamped — v3 has no fee breakdown; operator keeps manual pack.
- No pair prefill in `window.open` (origin-only deep-link).
- Browser CORS: if estimate fails from desk, use dev reach probe or serverless forward (not seen on this PC).

## Build

- [x] `src/chain/changenow.ts` + `ChangeNowQuotePanel` on `entry-door`
- [x] Preset **min/max limits cache** — `getCachedChangeNowLimits` · `polite.ts` TTL (no separate currencies API)
- [x] Registry + `entry-door` React Flow type wired in `App.tsx`
- [x] tsc-clean