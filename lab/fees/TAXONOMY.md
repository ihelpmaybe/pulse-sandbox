# Fee taxonomy (corridor legs)

Plain list of fee kinds the ENTRY → HOPS → EXIT model can represent.

- **spread** — on-ramp / off-ramp bid-ask vs mid (often `pct` on entry or exit)
- **withdraw** — fiat or CEX withdrawal flat or bps (`withdraw` hop)
- **deposit** — bank/card/deposit minimums and processor bps (`onramp` / entry legs)
- **bridge service** — bridge protocol or relayer fee (`bridge` hop, `pct` or `flat`)
- **pool bps** — LP fee tier on the pool (`dex` hop, `pct`)
- **aggregator bps** — router/aggregator surcharge on top of pool (`dex`, `pct`)
- **slippage** — execution vs quote (`slippage` leg kind)
- **gas** — native token for tx execution (`gas` leg; may not reduce swap notional)
- **privacy premium** — mixer / privacy path surcharge (`privacy` hop)
- **LP add gas** — mint/burn liquidity tx cost (`lp` hop, often `gas` legs)