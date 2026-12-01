# PAIR — Rubic entry (`entry-rubic`)

**When:** 2026-11-28 · **Host:** `http://127.0.0.1:5179/`  
**Verdict:** **PASS** — live `quoteBest` · fee stamp · deep-link open.

## Module gate

| Check | Result |
| --- | --- |
| Shelf id | `entry-rubic` |
| Origin | `https://app.rubic.exchange` |
| Live API | `POST https://api-v2.rubic.exchange/api/routes/quoteBest` |
| Defaults | **50 bps** planning until Quote stamps `%` |
| claim_grade | `verified` (API answered from this desk) |
| Reality | **live** |

## Sim path

1. Add **Rubic** + Fee Map (+ PulseX optional).
2. Quote preset **ETH USDC → Pulse USDC** (or Base).
3. Pull Fee Map → hop Rubic shows stamped spread.

## Outbound Pulse → ETH (WAVE 100)

**skip preset** — `quoteBest` with `srcTokenBlockchain: PULSECHAIN`, Pulse USDC `0x15D385…`, `dstTokenBlockchain: ETH`, ETH USDC → HTTP **200** but `No routes found` (code 2001). No invented corridor until Rubic lists a working pair.
4. Open site for execution (desk does **not** broadcast).

## Evidence

Desk smoke: ETH USDC→Pulse USDC returned `providerType: pulsechain_bridge`, dest amount + percent fee.

## Kill_if

Treating open-site-only as live after this — Quote must hit Rubic API.
