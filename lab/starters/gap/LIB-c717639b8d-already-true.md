# LIB-c717639b8d — Coinbase, Kraken and Coast doors

`src/modules/registryShelfBuy.ts` registers Coinbase and Kraken under Buy → CEX and Coast under Buy → Fiat. Each shelf entry creates a non-signing desk node.

`src/OnrampNode.tsx`, `src/KrakenNode.tsx` and `src/CoastNode.tsx` each expose an Open action that launches the venue in a separate tab. Verified from source.
