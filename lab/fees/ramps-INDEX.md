# Ramps INDEX — PulseChain on / off corridors

Living catalog for **fee-pack research** (L12 + corridor desk). Not a checkout; quotes on venue sites win.

**Sources:** `memory/crypto/2026-11-24-pulse-onramp-paths.md` · HexBonds 2026-11-17/18 · ProveX docs 2026-10-17 · desk bridge/on-ramp modules · `lab/fees/TAXONOMY.md`.

**Supports column:** `PLS` = native PulseChain (chain 369) deposit/withdraw listed; `ETH` = Ethereum mainnet asset you can bridge; `—` = neither native (fiat/other-chain only).

| venue | type | supports PLS?/ETH? | fee notes summary | url | claim_grade | priority |
|-------|------|-------------------|-------------------|-----|-------------|----------|
| Pulse Bridge (official) | bridge-adjacent | ETH→Pulse **0%** protocol + gas; Pulse→ETH **0.30%** + gas | Size-insensitive; need PLS for gas on Pulse before swapping bridged stables | https://bridge.pulsechain.com | inferred | **A** |
| 0xCoast | onramp | PLS (Buy delivers gas) · bridge stables | ~**1%** Buy base tier; OGB **$5k/day**; some US states blocked on own-bank path | https://app.0xcoast.com | inferred | **A** |
| Liberty Swap (cross-chain) | bridge-adjacent | Delivers Pulse assets from L2/L1 USDC | HexBonds **0.3%** in + origin-chain gas; cap **~25k USDC**/swap; optional Private/RAILGUN = privacy premium (quote) | https://libertyswap.finance | inferred | **A** |
| Coinbase | cex | ETH **yes** · PLS **region/listing varies** | Wire **~$10** + spread/trade tier + network withdraw flat; typical path **ETH → official bridge** | https://www.coinbase.com | inferred | **A** |
| Kraken | cex | ETH **yes** · PLS **unverified** | Wire + maker/taker; strong **large fiat → ETH → bridge** corridor; PLS native withdraw not assumed | https://www.kraken.com | guessed | **A** |
| ProveX | p2p | Pulse **USDC** (not native PLS in) | Protocol **2%** buyer fee (contract); + **PLS gas ×2** before first order; thin escrow | https://provex.com | inferred | **A** |
| Rampnow | onramp | PLS (Pulse) | Prior KB: card **3.9%+€0.40** · bank **1.5%+€0.40** · iDEAL **2.5%+€0.40** — re-quote at checkout | https://rampnow.io | inferred | **B** |
| Peer.xyz | p2p | USDC often **not** Pulse-native | Taker **2.95%** most rails · **4.95%** Venmo/Zelle/Cash App bands; + seller spread · optional bridge **≤0.5%** | https://peer.xyz | inferred | **B** |
| MEXC | cex | PLS **yes** (Pulse network) · ETH **yes** | Low maker/taker; **network withdraw fee** for PLS; direct on-CEX path skips bridge | https://www.mexc.com | guessed | **B** |
| Gate.io | cex | PLS **yes** · ETH **yes** | Tiers + withdraw network fee; common alt-CEX for native PLS in/out | https://www.gate.io | guessed | **B** |
| Bitget | cex | PLS **listed (verify network)** · ETH **yes** | Spot fees + withdraw; confirm **PulseChain** network on withdraw UI | https://www.bitget.com | guessed | **B** |
| KuCoin | cex | PLS **verify listing** · ETH **yes** | Trading + chain withdraw fee; listing status changes — checkout wins | https://www.kucoin.com | guessed | **B** |
| XT.com | cex | PLS **often listed** · ETH **yes** | Smaller CEX; higher counterparty risk; native PLS path if enabled | https://www.xt.com | guessed | **C** |
| CoinEx | cex | PLS **verify** · ETH **yes** | Tiered spot + withdraw; secondary liquidity | https://www.coinex.com | guessed | **C** |
| Bybit | cex | PLS **spot verify** · ETH **yes** | Derivatives-heavy; spot PLS availability region-dependent | https://www.bybit.com | guessed | **C** |
| OKX | cex | PLS **unverified** · ETH **yes** | Primarily **ETH → bridge** unless PLS network added | https://www.okx.com | guessed | **C** |
| Binance | cex | PLS **typically no** · ETH **yes** | **ETH / stable** off-ramp then bridge; no default native PLS | https://www.binance.com | guessed | **C** |
| Cash App (crypto) | onramp | ETH/BTC/L2 **not Pulse** | App spread + withdraw fee; pair with **Liberty 0.3%** for Pulse entry | https://cash.app | inferred | **B** |
| PayPal / Venmo (crypto) | onramp | **—** / limited ETH | High spread; usually **Peer/ProveX** overlap for off-app settlement — not Pulse-native | https://www.paypal.com/us/digital-wallet/manage-money/crypto | guessed | **C** |
| Internet Money (IMW) Buy | onramp | Cross-chain **not default PLS** | ~**3% + flat** card path; tiny clips only; then Liberty/bridge | https://internetmoney.io | inferred | **C** |
| Guardarian | onramp | PLS **often not listed** | Card processor ~**3–8%** + partner spread; verify Pulse asset before click | https://guardarian.com | guessed | **C** |
| Transak | onramp | PLS **verify widget** | Global card/bank; **3.5–5.5%** typical band + network fee if PLS enabled | https://transak.com | guessed | **C** |
| MoonPay | onramp | PLS **verify** | Card ~**4.5%** published band + min fee; many assets **ETH only** | https://www.moonpay.com | guessed | **C** |
| Banxa | onramp | PLS **verify** | Partner embed fees **~1.5–3%** + FX; checkout asset list wins | https://banxa.com | guessed | **C** |
| SimpleSwap | bridge-adjacent | PLS **swap-in** | **0.4–1%** service + spread; non-custodial instant; quote-dependent | https://simpleswap.io | guessed | **B** |
| ChangeNOW | bridge-adjacent | PLS **swap-in** | **0.5–1%** + network; good for **BTC/alt → PLS** without CEX KYC | https://changenow.io | guessed | **B** |
| StealthEX | bridge-adjacent | PLS **swap-in** | Fixed/float rate; **~0.5–2%** spread; no account | https://stealthex.io | guessed | **C** |
| SideShift.ai | bridge-adjacent | PLS **verify pair** | **0.5%** affiliate tier published; accountless | https://sideshift.ai | guessed | **C** |
| deBridge | bridge-adjacent | **DLN quote** → Pulse if routed | Bps relayer + gas on source chain; intent/cross-chain | https://debridge.finance | guessed | **C** |
| Allbridge | bridge-adjacent | Stable bridge **verify Pulse** | Flat/bps per chain; less common Pulse path | https://allbridge.io | guessed | **C** |
| LlamaSwap / Matcha | bridge-adjacent | **ETH / L2 only** until on Pulse | Aggregator gas + DEX fees; **Liberty** often cheaper for USDC→Pulse | https://swap.defillama.com | guessed | **C** |
| Gibs.finance | bridge-adjacent | Experimental **BTC→Pulse** | Quote-dependent; HexBonds **unproven end-to-end** 2026-11-18 | https://gibs.finance | inferred | **C** |
| Bisq (P2P BTC) | p2p | **BTC** · not PLS | Security deposit + maker/taker; **BTC → relay/bridge** multi-hop; fee = unknown/privacy premium | https://bisq.network | guessed | **C** |
| Hodl Hodl / LocalCoinSwap | p2p | **BTC/fiat** · not PLS | Escrow P2P; cash/bank premium; then cross-chain hop | https://hodlhodl.com | guessed | **C** |
| ProveX / Peer (cash rails) | p2p | Pulse stables out | Zelle/Venmo/Cash App/Revolut settlement; **privacy premium** vs CEX; effective fee = protocol + counterparty spread (unknown) | https://provex.com · https://peer.xyz | inferred | **B** |
| PulseX (off-ramp hop) | bridge-adjacent | On-Pulse only | LP fee **0.29%** v2 tier + PLS gas; sell to eUSDC then CEX/P2P exit | https://app.pulsex.com | inferred | **B** |
| 369scanner on-ramp quotes | onramp | Aggregator **compare** | Live country/fee compare UI — not a venue; cite for research | https://369scanner.com/on-ramp | inferred | **B** |
| HexBonds on-ramps guide | onramp | **Reference** | Fee arithmetic & route matrix — not execution | https://hexbonds.com/on-ramps | inferred | **B** |

## Off-ramp patterns (map rows, not separate MT)

| pattern | typical venues | fee shape |
|---------|----------------|-----------|
| Pulse → ETH bridge → CEX sell | Official bridge · Coinbase · Kraken | 0.30% bridge out + CEX spread + withdraw |
| Pulse → native PLS CEX | MEXC · Gate · Bitget | DEX swap to PLS + CEX withdraw fee |
| Pulse USDC → P2P fiat | ProveX · Peer | 2–5% band + counterparty spread |
| Pulse → aggregator → other chain → CEX | ChangeNOW · Liberty reverse | quote-dependent |

## Priority key (fee-pack next)

- **A** — Model first: published fee shapes, common US/EU corridors, desk already wires (bridge, Coinbase, Coast, Liberty, ProveX).
- **B** — Second pass: alternates with decent fee disclosure or quote APIs.
- **C** — List for completeness; experimental, unverified PLS support, or **unknown / privacy premium**.

## Claim grades

- **inferred** — Vault L12 note + protocol docs + HexBonds review (checkout may differ).
- **guessed** — Listing/network support or fee band not re-verified this pass; confirm before production fee legs.

## Kill_if

Venue delists PLS/ETH network, domain dies, or published fees diverge >~25% from modeled legs without updating this INDEX.

## Related

- `memory/crypto/2026-11-24-pulse-onramp-paths.md`
- `pulse-sandbox/src/fees/bridgePacks.ts` · `src/modules/onramp.ts`
- Optional stub: `src/fees/presets/ramps.json` (not created this pass)