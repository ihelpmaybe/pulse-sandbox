# PulseChain bridge & corridor fees

**Accessed:** 2026-11-28 (UTC-7)  
**Purpose:** Manual fee-pack defaults for `pulse-sandbox/src/fees/bridgePacks.ts` and corridor modeling.

## Venue summary

| Venue | URL | Type | Service / protocol % | Gas (both sides) | Claim grade |
| --- | --- | --- | --- | --- | --- |
| **Pulse Bridge (OmniBridge)** | https://bridge.pulsechain.com | Official ETH ↔ Pulse lock/mint | **0%** Ethereum → PulseChain; **0.30%** PulseChain → Ethereum on default token fee manager | Yes — see below | **verified** (on-chain `getFee`, 2026-11-28) |
| **Liberty Swap** | https://libertyswap.finance · docs https://docs.libertyswap.finance | Intent / inventory payout | **0.3%** inbound (public chain → PulseChain); **0.5%** outbound; **0.5%** privacy mode (per API/docs) | Source-chain gas; destination often low PLS; optional gasless inbound | **verified** (official docs, fetched 2026-11-28) |
| **ProveX** | https://provex.com · docs https://docs.provex.com/users/fees | P2P fiat → USDC escrow (not ETH bridge) | **2%** protocol fee on USDC released to buyer | PLS network fees on Reserve + Complete (buyer); seller txs separate | **verified** (on-chain `protocolFee()` 2026-11-28) |
| **PulseSwap hUSDC (Hyperlane)** | https://pulseswap.fi/bridge | USDC warp → **hUSDC** on PulseChain | No stated % of bridged amount; **1:1** mint; Hyperlane **interchain gas payment** quoted on top | Origin native gas + quoted destination/IGP fee; not deducted from USDC | **verified** (site copy, 2026-11-28) |
| **0xCoast** | https://0xcoast.com | US bank on-ramp (delivers on PulseChain) | **1%** base Buy tier (**0.25%** with WAIT lock per archive/help — confirm at checkout) | Coast Buy described as gasless for token delivery; user still needs PLS for later txs | **verified** (published fee tier; HexBonds cross-check 2026-11-17) |

## Pack legs ↔ desk venues

Desk `BRIDGE_VENUES` only wires **official**, **liberty**, **provex**. Other rows are reference corridors.

| `venueId` | Recommended default pack (direction) | Legs in `bridgePacks.ts` |
| --- | --- | --- |
| `official` | Inbound ETH → Pulse: gas only | ETH gas + PLS gas (`pct` 0 inbound) |
| `official` | Outbound Pulse → ETH: add **30 bps** service before claim | Document here; edit pack when modeling exit — not in shared default (inbound-first) |
| `liberty` | Inbound | **30 bps** protocol + optional slippage buffer |
| `liberty` | Outbound | **50 bps** protocol (swap pack / user edit) |
| `provex` | Buy USDC | **200 bps** protocol + PLS gas legs (manual) |

---

## Pulse Bridge (OmniBridge)

**URLs:** https://bridge.pulsechain.com  
**Stack:** OmniBridge + AMB (Gnosis/POA lineage), PulseChain validators.

### Service fees

| Direction | Default fee | Provenance |
| --- | --- | --- |
| Ethereum → PulseChain | **0%** | `OmnibridgeFeeManager` `0xba86ca0aeca30247f9e2fd8736879997bcd01dc4`, `getFee(keccak256("foreignToHomeFee"), token=0)` → `0` @ desk rpcCall 2026-11-28 |
| PulseChain → Ethereum | **0.30%** | Same contract, `getFee(keccak256("homeToForeignFee"), token=0)` → `3000000000000000` (= 0.3% on 1e18 scale) @ desk rpcCall 2026-11-28 |

Cross-check: [Cryptospecting bridge fees](https://cryptospecting.com/pulsechain/bridge/) (2026-10-17 on-chain table), [HexBonds bridge door](https://hexbonds.com/bridge) (2026-11-27).

Fees are **mutable** via fee manager owner; re-read `getFee` before large exits.

### Gas — both sides

| Leg | Who pays | Notes |
| --- | --- | --- |
| **Into PulseChain** | Ethereum: approve (ERC-20) + bridge tx; PulseChain: validator relay (user does not pay claim on receive) | ~65 ETH block confirmations before mint |
| **Back to Ethereum** | PulseChain: burn/lock tx; Ethereum: **claim** tx (user pays ETH gas) | 0.30% taken on PulseChain; tokens not released until Ethereum claim |

Budget **ETH** and **PLS** in wallet before exit; bridge UI does not bundle gas.

---

## Liberty Swap

**URLs:** https://libertyswap.finance · https://docs.libertyswap.finance/liberty-swap-2.0/cross-chain-swaps

### Service fees

| Direction | Fee | Provenance |
| --- | --- | --- |
| Public chain → PulseChain | **0.3%** | Docs §3 Fees (fetched 2026-11-28) |
| PulseChain → public chain | **0.5%** | Same |
| Privacy swaps | **0.5%** | [Liberty Swap API](https://docs.libertyswap.finance/resources/liberty-swap-api) |

Quote at sign time is authoritative; docs allow unannounced changes published only in documentation.

### Gas

- **Source chain:** standard tx gas unless **Gasless Mode** (protocol may sponsor — ETH minimum swap size tied to break-even).
- **Destination:** PLS for any follow-on swap; inventory payout may deliver USDC/WETH/PLS without user bridging claim step.
- **CCTP inbound:** Circle fast-transfer fee + 20% margin on estimate (Liberty absorbs executed Circle fee per API note) — not modeled in default pack.

**Slippage leg (50 bps)** in pack = user buffer, not Liberty protocol fee.

---

## ProveX

**URLs:** https://provex.com · https://docs.provex.com/users/fees

Not a token bridge; **USDC escrow + fiat rail**. Fee pack models “corridor” cost for desk graphs.

### Service fees

| Fee | Rate | Provenance |
| --- | --- | --- |
| Protocol | **2%** of gross USDC release (buyer net) | `protocolFee()` on orchestrator `0xc5CcE8D7AAcFDa82111bC8896Eb0F8f49888d171` → `20000000000000000` (2026-11-28); docs cite 2% as of 2026-10-17 |

### Gas

- **Buyer:** `Reserve` + `Complete Order` on PulseChain (PLS).
- **Seller:** approve, deposit, management txs (PLS).
- **Payment app** (Zelle, etc.): external — not in pack.

---

## Other real corridors (reference only)

### PulseSwap — Hyperlane hUSDC

- **URL:** https://pulseswap.fi/bridge  
- **Asset:** USDC → **hUSDC** (not official-bridged USDC).  
- **% fee:** None on notional; gas/IGP quoted on top ([Hyperlane dispatch fees](https://docs.hyperlane.xyz/docs/protocol/core/fees)).  
- **Desk IGP read (2026-11-28):** Ethereum warp `quoteTransferRemote(369, recipient, amount)` via dev `/hyperlane-igp-quote` — native fee in ETH (`quotes[0]`), total USDC approve (`quotes[1]`). Registry addresses in `lab/entries/PULSESWAP-BREAK.md`.
- **claim_grade:** verified (product page + Hyperlane docs + on-chain quote probe, 2026-11-28).

### 0xCoast — bank on-ramp

- **URL:** https://0xcoast.com  
- **% fee:** **1%** base on Buy ([archive/fees FAQ](https://0xcoast.com/archive); [HexBonds on-ramps](https://hexbonds.com/on-ramps) 2026-11-17).  
- **Gas:** Marketing/help describe gasless delivery; user needs PLS separately for DEX activity.  
- **claim_grade:** verified (published tier); tiered WAIT discount — confirm live quote.

---

## Provenance log

| Source | Used for |
| --- | --- |
| PulseChain RPC `readContract` on fee manager + ProveX orchestrator | Official 0% / 0.3%; ProveX 2% |
| docs.libertyswap.finance (cross-chain swaps, API) | Liberty 0.3% / 0.5% |
| docs.provex.com/users/fees | ProveX fee model + buyer/seller gas split |
| cryptospecting.com/pulsechain/bridge | Directional fee narrative, gas claim step |
| hexbonds.com/bridge, hexbonds.com/on-ramps | Secondary doors, Coast 1%, Hyperlane row |
| pulseswap.fi/bridge | hUSDC 1:1, gas on top |

**Re-check trigger:** fee manager `FeeUpdated` events; Liberty/ProveX doc updates; live quote before size.