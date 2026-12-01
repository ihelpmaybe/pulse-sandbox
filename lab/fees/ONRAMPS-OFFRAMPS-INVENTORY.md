# PulseChain on-ramps and off-ramps

**Captured:** 2026-11-28 · **priority:** A · **claim_grade:** mixed (Confirmed = recent evidence, not self-executed; Unverified = availability not established)

**why-here:** Master inventory for desk entry-door modules + fee packs. Fewer independent settlement providers than frontends.

**next_action:** Module + sim/build pairs for Confirmed A gaps not yet on shelf (RampNow, ChangeNOW, SimpleSwap, Hyperlane/PulseSwap, TokensExpress, Rubic). Keep doors honest.

**kill_if:** Listing/network support dies, or net received diverges badly from modeled fees without updating packs.

---

As of November 28, 2026, there are six primary ways to move capital into or out of PulseChain:

- Direct fiat ramps — bank transfers, debit cards and credit cards.
- Centralized exchanges — native PLS or other PulseChain token deposits and withdrawals.
- Blockchain bridges — transferring assets between networks.
- Cross-chain swaps — exchanging assets on another blockchain for PulseChain assets.
- Peer-to-peer and OTC transactions — buying directly from existing holders.
- Indirect ramps — combining conventional exchanges, bridges and decentralized exchanges.

The following is a broad inventory, including smaller providers, aggregators and historically supported platforms.

**Status definitions:** Confirmed means recent evidence of PulseChain support exists, not that a transaction was executed here. Unverified means current transaction availability has not been established.

## 1. Direct fiat on-ramps and off-ramps

| Platform              | Method                        | Status                           |
| --------------------- | ----------------------------- | -------------------------------- |
| 0xCoast               | Bank transfers, stablecoins   | Confirmed                        |
| ProveX                | Fiat-to-crypto escrow         | Confirmed                        |
| RampNow               | Fiat payments                 | Confirmed, regional restrictions |
| ChangeNOW             | Card and crypto purchases     | Crypto support confirmed         |
| SimpleSwap            | Third-party fiat providers    | Crypto support confirmed         |
| Guardarian            | Card and bank payments        | Unverified                       |
| Internet Money Wallet | Integrated purchase providers | Unverified                       |
| StealthEX             | Card and crypto purchases     | Unverified                       |
| Alchemy Pay           | Fiat payment infrastructure   | Unverified                       |

Sources: October 2026 ecosystem audit and November 2026 on-chain flow analysis. Fiat availability and off-ramp support must be checked independently.

## 2. Centralized exchanges (CEXs)

These allow you to acquire PulseChain assets through an order book rather than a blockchain bridge.

| Exchange       | Market   | Status                  |
| -------------- | -------- | ----------------------- |
| SafeTrade      | PLS/ETH  | Listed; very low volume |
| NonKYC         | PLS/USDT | Reported listing        |
| Kanga Exchange | PLS/USDT | Reported listing        |
| MEXC           | PLS/USDT | Appears delisted        |

A trading pair does not guarantee that native PulseChain deposits or withdrawals are enabled. Verify both before funding an exchange.

## 3. Blockchain bridges

| Bridge                        | Networks                                | Status                         |
| ----------------------------- | --------------------------------------- | ------------------------------ |
| Official PulseChain Bridge    | Ethereum ↔ PulseChain                   | Confirmed                      |
| OmniBridge / PulseRamp        | Ethereum ↔ PulseChain                   | Same official infrastructure   |
| Hyperlane                     | Supported networks via USDC Warp Routes | Confirmed                      |
| TokensExpress                 | BNB Chain ↔ PulseChain                  | Recent on-chain activity       |
| TokensExpress Ethereum Bridge | Ethereum ↔ PulseChain                   | Uses official bridge contracts |

These are the identifiable contract-based bridge routes. Multiple frontends may access the same underlying infrastructure.

## 4. Cross-chain swaps and aggregators

These can let you enter PulseChain without manually bridging through Ethereum. Some use their own token inventory; others route through third-party providers.

| Platform                | Status                            |
| ----------------------- | --------------------------------- |
| Liberty Swap            | Confirmed                         |
| ChangeNOW               | Confirmed                         |
| SimpleSwap              | Confirmed                         |
| Rubic                   | Confirmed                         |
| PulseSwap               | Confirmed                         |
| PortalX                 | Reported                          |
| Gibs Finance            | Reported                          |
| deBridge                | Reported                          |
| LlamaSwap               | Reported                          |
| PulseLN                 | Unverified                        |
| StealthEX               | Unverified                        |
| RocketX                 | Unverified                        |
| Internet Money — Change | Unverified                        |
| LetsExchange            | Possibly discontinued PLS support |
| BlockBlend              | Reported discontinued             |
| PLS Onramp              | Unverified                        |

Liberty Swap is particularly relevant because it supports routes from Ethereum, Base, BNB Chain, Arbitrum, Solana and Arc into PulseChain, according to recent flow analysis.

## 5. Indirect fiat ramps

Virtually any platform that allows cryptocurrency withdrawals can function as an indirect PulseChain on-ramp.

| Provider              | Route                                 |
| --------------------- | ------------------------------------- |
| Coinbase              | USD → ETH/USDC → PulseChain           |
| Kraken                | USD → ETH/USDC → PulseChain           |
| Binance               | Fiat → supported crypto → PulseChain  |
| Binance.US            | USD → supported crypto → PulseChain   |
| Crypto.com            | Fiat → supported crypto → PulseChain  |
| Gemini                | USD → ETH → PulseChain                |
| Robinhood             | USD → supported crypto → PulseChain   |
| Bitstamp              | Fiat → ETH → PulseChain               |
| OKX                   | Crypto → bridge/swap → PulseChain     |
| KuCoin                | Crypto → bridge/swap → PulseChain     |
| Bybit                 | Crypto → bridge/swap → PulseChain     |
| MoonPay               | Fiat → crypto → PulseChain            |
| Transak               | Fiat → crypto → PulseChain            |
| Ramp Network          | Fiat → crypto → PulseChain            |
| Banxa                 | Fiat → crypto → PulseChain            |
| Mercuryo              | Fiat → crypto → PulseChain            |
| Simplex               | Fiat → crypto → PulseChain            |
| Paybis                | Fiat → crypto → PulseChain            |
| Onramper              | Fiat aggregator → crypto → PulseChain |
| Stripe crypto on-ramp | Fiat → supported crypto → PulseChain  |

These are indirect routes, not claims of native PulseChain support. Geography, withdrawal policies and supported networks vary.

## 6. Routes by originating blockchain

| Starting network  | Route into PulseChain                              |
| ----------------- | -------------------------------------------------- |
| Ethereum          | Official bridge, Liberty Swap, Ethereum WPLS       |
| BNB Chain         | TokensExpress, Liberty Swap                        |
| Base              | Liberty Swap                                       |
| Arbitrum          | Liberty Swap                                       |
| Solana            | Liberty Swap                                       |
| Arc               | Liberty Swap                                       |
| Optimism          | Cross-chain swap or route through Ethereum         |
| Polygon           | Cross-chain swap or route through Ethereum         |
| Avalanche         | Cross-chain swap or route through Ethereum         |
| Bitcoin           | ChangeNOW, SimpleSwap, PulseLN                     |
| Bitcoin Lightning | PulseLN (UNVERIFIED)                               |
| TRON              | Allbridge → Ethereum → PulseChain, or instant swap |
| XRP Ledger        | Instant swap provider                              |
| Litecoin          | Instant swap provider                              |
| Dogecoin          | Instant swap provider                              |
| Other networks    | Convert to a supported intermediary asset          |

Direct quotes for each route are subject to liquidity and provider availability.

## 7. Decentralized exchanges

These are not independent cross-chain ramps, but can form part of an entry or exit strategy. For example, purchasing Ethereum-based WPLS and bridging it into native PLS.

| Platform         | Function                       |
| ---------------- | ------------------------------ |
| PulseX V1        | Native DEX                     |
| PulseX V2        | Native DEX                     |
| Piteas           | DEX aggregator                 |
| 9mm              | Native DEX                     |
| 9inch            | Native DEX                     |
| PHUX             | Native DEX                     |
| Liberty Swap DEX | Native DEX                     |
| SwitchX          | DEX aggregator                 |
| GoPulse Swap     | Swap aggregator                |
| PulseSwap        | Multi-chain aggregator         |
| Uniswap          | External-chain liquidity route |
| 1inch            | External-chain aggregator      |
| CoW Swap         | External-chain aggregator      |

## 8. Other ways to acquire PulseChain assets

- Direct wallet-to-wallet purchases.
- Private OTC transactions.
- Community OTC trading groups.
- ProveX P2P escrow using payment applications such as Venmo and Revolut.
- Pulse Wallet / Pulse Gate (UNVERIFIED).
- PulseFaucet (UNVERIFIED).
- Bridge Buddy gas distribution (reported discontinued).
- Receiving payment for goods or services in PLS, HEX, PLSX or stablecoins.
- Receiving gifts or transfers from existing holders.
- Accessing Ethereum token balances copied during the original PulseChain fork.
- Validator rewards and delegated staking arrangements.
- Liquidity provision, farming and protocol incentives.
- Borrowing existing PulseChain liquidity against collateral.
- Airdrops and token distributions.

These last methods can provide access to existing PulseChain assets without necessarily introducing new external capital.

## 9. Which ramps actually move capital?

(SECONDARY) Independently reported on-chain inflow over 30 days, as of November 28, 2026 — see HexBonds bridge analytics when citing numbers. Native PLS payouts are not fully captured; many CEX/instant-swap providers remain unmeasured. Not total market share.

## 10. Best routes by use case

| Objective                     | Routes to evaluate first                        |
| ----------------------------- | ----------------------------------------------- |
| Large capital transfers       | Official bridge, Liberty Swap                   |
| Direct US bank on/off-ramp    | 0xCoast                                         |
| Venmo or Revolut              | ProveX                                          |
| Credit/debit card             | RampNow                                         |
| Bitcoin to PLS                | ChangeNOW, SimpleSwap                           |
| Solana to PulseChain          | Liberty Swap                                    |
| Base to PulseChain            | Liberty Swap                                    |
| BNB to PulseChain             | Liberty Swap, TokensExpress                     |
| Cross-chain USDC              | Hyperlane, Liberty Swap                         |
| Direct native PLS acquisition | ChangeNOW, Liberty Swap                         |
| Cashing out to USD            | 0xCoast, ProveX, bridge → Kraken/Coinbase       |
| Comparing execution prices    | Rubic, PulseSwap, individual bridge quotes      |
| Monitoring capital inflows    | Official bridge, Liberty Swap, Hyperlane, Coast |

**Important distinction:** There are dozens of interfaces but considerably fewer independent liquidity and settlement providers. PortalX uses Rubic infrastructure, TokensExpress on Ethereum uses the official bridge contracts, and other aggregators can share instant swap providers.

(LIMITED) Broad inventory of publicly discoverable routes, not a transaction-tested exhaustive registry. For actual execution, compare the net amount received rather than advertised fees.

## Desk wiring map (2026-11-28)

| Confirmed / high-value | Desk status (target) |
| ---------------------- | -------------------- |
| Official bridge        | Bridge module + fee pack |
| Coinbase (indirect)    | On-ramp module |
| ProveX                 | Standalone ProveX module |
| Liberty                | Entry module (in flight) |
| 0xCoast                | Entry module (in flight) |
| Kraken (indirect)      | Entry module (in flight) |
| RampNow                | Next door module |
| ChangeNOW / SimpleSwap | Next door modules |
| Hyperlane / PulseSwap  | Next bridge-adjacent |
| TokensExpress / Rubic  | Next door modules |
| Unverified / C-list    | INDEX only until Confirmed |

Related: `ramps-INDEX.md` · `bridges.md` · `coinbase.md` · `TAXONOMY.md`
