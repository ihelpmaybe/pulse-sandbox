# Pulse per-hop gas + LP + privacy (lab guesses)

Corridor fee legs use **`flatWei` on `gas` legs** as total native PLS budget (not gas units × price inside `computeCorridor`). Numbers below separate **gas units** (opcode budget) from **PLS wei** (what we store on legs).

**claim_grade:** guessed unless marked measured.

Related: `lab/fees/TAXONOMY.md` · builders `src/fees/hopPresets.ts` · PulseX pool bps `src/fees/pulsexHop.ts` (29 bps).

---

## Measurement log (2026-11-28)

| Probe | RPC | Result |
|-------|-----|--------|
| `eth_gasPrice` | `https://pulsechain-rpc.publicnode.com` | **measured** — `0x21a500d21f35b` (= `591881073455963` wei/beats raw) |
| `eth_estimateGas` — `swapExactETHForTokens` on PulseX Router02 | same | **not measured** — from `0xf39F…2266`: insufficient PLS for `value`+gas; from zero address: `execution reverted` |
| Anvil fork `@8545` | local | not running during doc pass |

**Do not** multiply the raw `eth_gasPrice` by Ethereum-mainnet intuition; Pulse “beats” reporting does not line up with sub-cent swaps on-chain. Lab **PLS wei** totals below are calibrated to desk presets (`src/fees/presets.ts` uses **0.008 PLS** for approve+swap bundle) and Uniswap-V2-class gas **units**, not `gasPrice × units` from this RPC read.

---

## Gas units (execution budget) — guessed

Typical PulseX v2 Router02 / ERC-20 paths on PulseChain (same shape as Ethereum Uniswap V2).

| Operation | Gas units (guess) | Notes |
|-----------|-------------------|--------|
| ERC-20 `approve` (infinite) | ~46,000 | one-time per spender |
| `swapExactETHForTokens` (PLS → token, 1 hop) | ~165,000–190,000 | use **175,000** mid |
| `swapExactTokensForTokens` (+ prior approve) | ~190,000–220,000 | use **195,000** for swap tx only |
| `addLiquidityETH` | ~250,000–310,000 | use **280,000** |
| `addLiquidity` (two ERC-20s, + approves) | ~300,000–350,000 | use **320,000** swap leg; budget **2× approve** if both legs cold |
| Bridge receive / claim (generic contract call) | ~90,000–150,000 | use **120,000**; venue-specific |

---

## PLS wei budgets on `gas` legs — guessed (used in hopPresets)

Round lab numbers aligned with **0.008 PLS** combined approve+swap in presets.

| Leg label | `flatWei` (decimal string) | PLS (approx) | Op |
|-----------|----------------------------|--------------|-----|
| Approve | `2000000000000000` | 0.002 | ERC-20 approve |
| Swap | `6000000000000000` | 0.006 | single PulseX swap |
| Approve + swap bundle | `8000000000000000` | 0.008 | matches `presets.ts` |
| Add liquidity (ETH pair) | `11000000000000000` | 0.011 | `addLiquidityETH` (+ implicit WPLS path) |
| Add liquidity (two tokens) | `14000000000000000` | 0.014 | two approves + `addLiquidity` |
| Bridge claim | `5000000000000000` | 0.005 | receive/claim tx |

All **source:** `estimate` in schema; **not** on-chain `eth_estimateGas` totals for this table.

---

## LP fee (pool bps) — guessed

| Venue | Bps | Kind | Notes |
|-------|-----|------|--------|
| PulseX v2 standard pool | **29** | `pct` | 0.29%; matches `PULSEX_POOL_FEE_BPS` in `pulsexHop.ts` |
| Slippage buffer (desk default) | **50** | `slippage` | execution vs quote; tunable in `dexSwapGuess` |

Adding liquidity does **not** pay pool bps upfront; IL/slippage at mint is a separate modeling choice (not encoded in `lpAddGuess` — gas legs only).

---

## Privacy premium — guessed template

No fixed on-chain tier in this sandbox. `privacyPremiumGuess(bps)` encodes a **manual `pct` leg** on role `privacy` (mixer / obfuscation path surcharge). Example planning values:

| Scenario | bps | note |
|----------|-----|------|
| Low surcharge | 25 | light routing premium |
| Mid | 75 | default lab sketch |
| High | 150 | privacy-first path |

---

## hopPresets exports

| Export | Returns | Role |
|--------|---------|------|
| `gasLeg(wei, note?)` | `FeeLeg` | `gas` |
| `dexSwapGuess(opts?)` | `FeeHop` | `dex` — pool bps + slippage + approve/swap gas |
| `lpAddGuess(variant?)` | `FeeHop` | `lp` — add-liquidity gas legs |
| `privacyPremiumGuess(bps)` | `FeeHop` | `privacy` — pct premium |

Constants: `GAS_WEI_*`, `DEX_DEFAULT_SLIPPAGE_BPS`, `PRIVACY_PREMIUM_BPS_EXAMPLE`.

---

## kill_if

- Treating raw public `eth_gasPrice` as Ethereum gwei without Pulse beat context → corrupt corridor totals.
- Replacing guessed tables with failed `eth_estimateGas` from unfunded `from` addresses.