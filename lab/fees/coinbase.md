# Coinbase — corridor on-ramp fee pack

**Live quote API:** none on desk without Coinbase / CDP API key — fee pack is **manual legs only** (`onramp.ts`); skip HTTP smoke.

**Desk (2026-11-28):** No CDP Onramp API key in repo — **not integrated**; `onramp-coinbase` stays **door** (deep-link + manual fee pack only).

**Corridor role:** USD → buy crypto on Coinbase → send to self-custody (Ethereum L1), then bridge/swap on Pulse elsewhere.

**Date accessed:** 2026-11-28  
**kill_if:** Coinbase re-publishes a different Simple flat-fee table on Help; US Advanced Intro maker/taker changes; PLS becomes buyable/withdrawable on Coinbase (this pack assumes **ETH on Ethereum**, not native PLS); network-withdraw quotes in the Fee Map diverge >2× from live preview for three consecutive checks.

---

## Pulse / corridor fit

| Asset on Coinbase | Status | claim_grade |
| --- | --- | --- |
| PLS (PulseChain) | **Not tradable** — price page only; no buy/send product | verified |
| ETH (Ethereum) | Supported — typical hop asset for Pulse bridge | verified |
| PLP path | Buy ETH (or USDC) → withdraw **Ethereum network** → Pulse bridge | verified (mechanism) |

Coinbase does **not** list PulseChain as a withdraw network on consumer Help (supported L2s for USDC include Arbitrum, Base, Polygon, etc. — **not PulseChain**). Plan corridor gas on **Ethereum mainnet** for the off-CEX send.

---

## Simple (retail app) — spread + Coinbase fee

Official model: **spread embedded in quote** (varies; shown in order preview) **plus** separate Coinbase fees (varies by payment method, size, volatility, jurisdiction, asset).

| Leg | Public detail | claim_grade |
| --- | --- | --- |
| Spread | Included on simple buy/sell/convert; **may vary** per transaction; tooltip on preview | verified |
| Coinbase fee | Calculated at order time; factors include payment method, order size, market conditions | verified |
| Limit order (simple) | **1%** limit execution fee + **1.875%** Coinbase fee (may be higher by payment method); spread still on market-style flow | verified |
| Flat USD tiers ($0.99 / $1.49 / $1.99 / $2.99 by size) | **Not** in current Help pricing article; legacy/third-party calculators only | guessed |
| ACH / bank variable % on large simple buys | Often cited ~**1.49%** in guides; **not** fixed on current Help page — use preview | guessed |
| Debit card variable % | Often cited ~**3.99%** in guides; use preview | guessed |

**Coinbase Advanced (same account):** **No spread** — maker/taker on the book only.

Sources:

- https://help.coinbase.com/en/coinbase/trading-and-funding/pricing-and-fees/fees  
- https://help.coinbase.com/en/coinbase/trading-and-funding/buying-selling-or-converting-crypto/custom-orders  
- https://help.coinbase.com/en/coinbase/trading-and-funding/buying-selling-or-converting-crypto/understanding-slippage-and-spread  

---

## Coinbase Advanced — spot tiers (US)

Effective per Coinbase blog **2026-09-16** (US entry / Intro tier):

| Tier (30d spot vol / balance) | Maker | Taker | claim_grade |
| --- | ---: | ---: | --- |
| Intro (US) | 0.50% | 0.90% | verified |
| Advanced 1 ($10k+) | 0.35% | 0.75% | verified |
| Advanced 2 ($50k+) | 0.15% | 0.30% | verified |
| Advanced 3 ($250k+) | 0.10% | 0.15% | verified |
| VIP 1 … VIP 8 | down to 0.00% / 0.02% taker | verified (public VIP table) |

Full ladder (Intro through VIP 8): sign-in fees page +  
https://www.coinbase.com/advanced-vip  

Sources:

- https://www.coinbase.com/blog/were-lowering-fees-for-many-active-traders-on-coinbase-advanced  
- https://help.coinbase.com/en/coinbase/trading-and-funding/advanced-trade/advanced-trade-fees  
- https://www.coinbase.com/advanced-vip  

---

## CDP Onramp (widget / Pay) — if corridor uses embedded on-ramp

Developer doc fee callouts (end-user, not dev fee):

| Method | Fee | claim_grade |
| --- | ---: | --- |
| ACH | 1% | verified |
| Debit card | 2.5% | verified |
| Spread | Included in buy price | verified |
| Send to self-custody from existing balance | **No** Coinbase fee on crypto move (network fee still applies) | verified |

Source: https://docs.cdp.coinbase.com/onramp/additional-resources/faq  

---

## Withdrawal / network (ETH → self-custody)

| Topic | Detail | claim_grade |
| --- | --- | --- |
| ETH send off platform | Fee = Coinbase **estimate** of prevailing **network** cost for a standalone wallet send; shown at confirm; batching/congestion may differ from paid estimate | verified |
| PLS network | **N/A** on Coinbase withdraw UI | verified (no product) |
| USDC on non-Ethereum networks | Coinbase may cover network fees for USDC on several L2s; **Ethereum USDC withdraw still charged** | verified |
| USDT withdraw | +0.01% processing (max 20 USDT) plus network | verified |
| Min withdraw | Per-asset via Exchange API e.g. `…/currencies/ETH` | verified |

Sources:

- https://help.coinbase.com/en/coinbase/trading-and-funding/pricing-and-fees/fees (Network transaction fees)  
- https://help.coinbase.com/en/coinbase/trading-and-funding/pricing-and-fees/what-are-miner-fees-and-does-coinbase-pay-them  
- https://help.coinbase.com/en/exchange/crypto-transfers/are-there-withdrawal-minimums-and-fees  
- https://help.coinbase.com/en/global-exchange/trading-deposits-withdrawals/how-do-i-withdraw-funds  

**PLS note:** No Coinbase-native PLS withdrawal; corridor models **ETH (or stable) on Ethereum** only at this hop.

---

## Deposit / cash-in (ACH)

ACH bank link is supported for US buys; **add-cash fees depend on payment method** — disclosed before completing (not a single public % table on Help).

Source: https://help.coinbase.com/en/coinbase/trading-and-funding/pricing-and-fees/fees (“Adding cash and cashing out”)  
https://help.coinbase.com/en/coinbase/getting-started/add-a-payment-method/using-a-bank-account-as-a-payment-method-for-us-customers  

---

## `onramp.ts` defaults

**Profile B** in code: `spreadBps: 90`, `fixedUsd: 0`, `withdrawalUsd: 8` (Advanced Intro taker planning). Still not live quotes — refresh from order/send preview. Simple/ACH use different shapes; withdraw is **dynamic**.

---

## Recommended `FeeLeg` list (corridor Fee Map)

Maps to `buildOnrampFeeLegs()` in `pulse-sandbox/src/modules/onramp.ts`. Use **`source: "manual"`**; refresh `withdrawalUsd` from Coinbase send preview.

### Profile A — Simple ACH, ~$300–$500 buy ETH (planning)

| id | label | kind | value | note | claim_grade |
| --- | --- | --- | --- | --- | --- |
| `onramp-spread` | Spread / markup | pct | **75 bps** | Mid planning figure; official spread **varies** — read preview tooltip | guessed |
| `onramp-fixed` | Trade fee | flat | **$4.50 USD** | ~1.5% of $300 placeholder; replace with preview fee or flat tier if order &lt;$200 | guessed |
| `onramp-withdrawal` | Withdrawal / send | flat | **$8.00 USD** | ETH L1 network estimate; **must** match send preview | guessed |

### Profile B — Advanced Intro, market buy ETH (taker, cited tier)

| id | label | kind | value | note | claim_grade |
| --- | --- | --- | --- | --- | --- |
| `onramp-spread` | Spread / markup | pct | **0 bps** | Advanced: no spread | verified |
| `onramp-fixed` | Trade fee (taker) | flat | **$0 USD** | Model taker in bps leg below* | verified (tier) |
| *(optional extra leg)* | Taker fee | pct | **90 bps** | US Intro taker; merge into spread bps in 3-leg UI as `spreadBps: 90` | verified |

For the **3-leg panel only**, Advanced taker pack:

- `spreadBps: 90` (holds taker % — label note “Advanced taker, no spread”)  
- `fixedUsd: 0`  
- `withdrawalUsd: 8` (guessed until preview)

### Profile C — CDP Onramp ACH (if venue = Pay/widget)

- `spreadBps: 50` (guessed spread on top of stated fee)  
- Represent ACH **1%** as combined: `spreadBps: 100` with `fixedUsd: 0` **or** add separate pct leg in Fee Map outside onramp trio  
- `withdrawalUsd`: preview  

ACH **1%** alone: **verified** (CDP FAQ).

---

## JSON — recommended legs (Profile B, 3-leg UI)

```json
[
  {
    "id": "onramp-spread",
    "label": "Spread / markup",
    "kind": "pct",
    "bps": 90,
    "source": "manual",
    "note": "Advanced US Intro taker 0.90%; no spread on Advanced"
  },
  {
    "id": "onramp-fixed",
    "label": "Trade fee",
    "kind": "flat",
    "flatUsd": 0,
    "source": "manual",
    "note": "Taker fee modeled in spread leg for Advanced"
  },
  {
    "id": "onramp-withdrawal",
    "label": "Withdrawal / send",
    "kind": "flat",
    "flatUsd": 8,
    "source": "estimate",
    "note": "ETH mainnet; Coinbase quoted network fee — update from preview"
  }
]
```

---

## Operator checklist

1. Simple vs Advanced vs Onramp widget — pick profile above.  
2. Open **order preview** for buy; copy spread + Coinbase fee into legs.  
3. Open **Send** → Ethereum → copy network fee into `onramp-withdrawal`.  
4. Do **not** model PLS withdraw from Coinbase until product exists.