# Ship hygiene — Pulse Sandbox

Checklist for a respectable local desk (not a feature dump).

## Done

- [x] Root `README.md` matches the product
- [x] `.gitignore` (node_modules, dist, .env, vite temp, smoke dumps)
- [x] `.env.example` (no secrets required for public paths)
- [x] `npm run typecheck` / `npm run smoke` / `npm run lint` / `npm run hygiene`
- [x] Extract `desk/nodeTypes.ts` (App import wall)
- [x] Strip operator nicknames from product source / crash HTML
- [x] Split `styles.css` → `src/styles/*` (segmented theme) + `main.tsx` → `styles/index.css` — **`src/styles/cascade/` deleted (WAVE-400); do not restore**
- [x] Split FeeMap (`FeeMapHopEditor` / `FeeMapLegRow`) + WalletWatch (`Balances` / `Txs` / `Hex`)
- [x] PulseXTradePanel → `TradeCoinSelect` + `PulseXTradeQuoteFace`
- [x] ESLint flat config + `scripts/hygiene-check.mjs`
- [x] `CONTRIBUTING.md` with lint commands
- [x] Vite `server.host: "127.0.0.1"` locked
- [x] Lab HD vs Trezor labeled honestly (don’t-pretend — see `HARDWARE-HONEST.md`)
- [x] PulseX LP Lab HD = preview only (no Trezor costume broadcast)
- [x] Polite RPC/API caps (`src/lib/polite.ts`) — keep after merges
- [x] `fees/compute.ts` split → `computeLegs.ts` + `computeHop.ts`
- [x] Shelf add → debounced `fitView` (`desk/scheduleFitNew.ts`)
- [x] Quote venues gated (`gateQuote` / `politeFetch`) on Piteas/PulseX/9mm/Rubic compare/Hyperlane/Kraken
- [x] Fee/Route panel CSS shells filled after modular split
- [x] `npm run build` green after CSS modular split

## Still optional

- [ ] Registry further modularize if it grows past ~500 lines
- [ ] `RouteOptPanel.tsx` near 500 lines — peel rank/compare UI when next touched
- [x] `src/styles/cascade/` removed — segments live under `src/styles/*.css` only (WAVE-400)

## Styles size (WAVE-200 #87)

Active theme is segmented under `src/styles/` (`flow-nodes.css` … `flow-nodes.4.css`, etc.). Hygiene **allowlists** top-level `src/styles/*.css` from the >500-line warn. One-off migration scripts `scripts/split-styles.mjs` / `finalize-styles.mjs` are retired — do not re-run. Further split only if a single segment balloons past readability.

## Footguns to keep closed

- Never commit API keys / partner HMAC
- Never label software HD as Trezor
- Never treat HTTP 200 as “live”
- Never auto-start Anvil or broadcast from demos
- Vite bound to `127.0.0.1` only

## Comment rules

- No personal nicknames in product source
- No “as an AI” / apology / chatbot sludge
- Lab digs may keep `claim_grade` / `kill_if` — those are ops schema, not persona

## Lint & hygiene (local)

```bash
npm run check       # typecheck + lint (local gate)
npm run typecheck   # tsc --noEmit
npm run lint        # eslint src + hygiene-check.mjs
npm run hygiene     # sludge / >500-line warn / naked suppressions
npm run build       # tsc -b && vite build
```

See root `CONTRIBUTING.md` · backlog `lab/WAVE-500.md`.
