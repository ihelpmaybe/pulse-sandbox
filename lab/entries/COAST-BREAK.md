# PAIR — 0xCoast entry (`entry-0xcoast`)

**Verdict:** **DOOR** — shelf → map · Buy fee pack (~1%) · deep-link `app.0xcoast.com` · **no public quote API** · Fee Map pull · corridor to PulseX.

**When:** 2026-11-28 · desk `http://127.0.0.1:5179/`

## Quote API dig (2026-11-28)

| Probe | Result |
| --- | --- |
| `GET https://app.0xcoast.com/` | **200** (Next.js app) |
| `GET https://api.0xcoast.com/` | **DNS fail** (host does not resolve) |
| `GET https://app.0xcoast.com/api/portfolio/snapshot` (no auth) | **500** · Firebase `verifyIdToken()` required |
| `GET https://app.0xcoast.com/api/noop` | **200** · health only — not a quote |
| Public docs / partner OpenAPI | **None** — [0xcoast.com/contact](https://0xcoast.com/contact) invites dApp integration email only |
| Bundled JS (`_app` chunk) | Same-origin `/api/*` + Firebase/Intercom — **no** `quote` / `graphql` partner path |

**kill_if:** Coast ships a **documented** partner or public buy-quote endpoint the desk can call without a logged-in Firebase user (or operator files partner credentials for a read-only quote tier). Until then: **manual fee pack only** — compare checkout.

## Sim path

1. Shelf **Fees & routes** → add **0xCoast**.
2. Default pack: **100 bps** `coast-buy` + post-buy **PLS buffer** gas note (`DEFAULT_COAST_FEE_PACK`).
3. **Recheck** → `GET /bridge-probe?venue=coast` → **200** · `reachable · app.0xcoast.com`.
4. **Open 0xCoast** → `https://app.0xcoast.com`.
5. Add **PulseX** → edge `e-entry-0xcoast-pulsex`.
6. Fee Map **Pull** → hop `hop-coast` · role **onramp**.

## Breaks found (pre-fix)

| # | Break | Fix shipped |
|---|--------|-------------|
| 1 | Registry referenced `ENTRY_0XCOAST` + `makeEntryDoorNode` without imports — desk build fail | `makeCoastNode` + `COAST_MODULE` on shelf |
| 2 | Fee Map ignored coast `feePack` shape | `coastFeeHopFromData` in `fromDesk.ts` |
| 3 | `bridge-probe` had no **coast** target (Recheck always down) | `vite-rpc-proxy.ts` → `app.0xcoast.com` |
| 4 | Corridor wiring used coinbase-only onramp source id | `e-entry-0xcoast-pulsex` + trigger on `entry-0xcoast` |

## Still real

- WAIT-lock **0.25%** tier not modeled — default stays **1%** until operator edits pack.
- US state / OGB limits are **policy** — not in fee legs.

## CST on-chain read (WAVE 100)

**skip** — No filed CST / buy-router contract on PulseChain in lab (`src/chain/coast.ts` is quote-dig notes only). Stay door + manual pack until operator names a verified `eth_call` target.

## Code

- `src/chain/coast.ts` — dig notes + `COAST_QUOTE_KILL_IF`
- `src/fees/coastPack.ts` · `src/modules/coast.ts`

## Sources

- `lab/fees/ramps-INDEX.md` · `lab/fees/bridges.md`