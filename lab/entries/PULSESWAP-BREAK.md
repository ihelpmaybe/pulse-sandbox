# PAIR — PulseSwap (Hyperlane) entry door

**When:** 2026-11-28 · **Host:** `http://127.0.0.1:5179/`  
**Verdict:** **PASS (door + IGP read)** — `entry-pulseswap` · **0 bps** bridge pack · `pulseswap.fi/bridge`.

## Module gate

| Check | Result |
| --- | --- |
| Shelf id | `entry-pulseswap` |
| Origin | `https://pulseswap.fi/bridge` (**200**) |
| IGP quote | Dev `GET /hyperlane-igp-quote` → Ethereum USDC warp `quoteTransferRemote` → Pulse domain **369** |
| Warp (registry) | ETH `0x7E5db36f762A3eae5d6ef18f16dEe9DF619bb539` · Pulse synth `0xa5B0D537CeBE97f087Dc5FE5732d70719caaEc1D` |
| Defaults | **0 bps** spread (1:1 hUSDC mint; IGP ETH on top) |
| Reality | **door** (transfer UI) · IGP panel is read-only planning |

## Sim path

Add PulseSwap door → **IGP quote** on node → Fee Map bridge hop → Open PulseSwap.

## Breaks (minor)

- Quote uses fallback recipient unless Lab address wired later.
- Origin ETH gas for `transferRemote` not auto-modeled in Fee Map legs.

## Delivery status (WAVE 100)

**skip API** — No documented anonymous Hyperlane **message delivery / tracking** endpoint on desk (IGP `quoteTransferRemote` only). Operator tracks via [Hyperlane explorer](https://explorer.hyperlane.xyz/) or PulseScan after broadcast — not wired here.

## Build

- [x] `src/chain/hyperlane.ts` + `HyperlaneIgpPanel` on entry door
- [x] tsc-clean