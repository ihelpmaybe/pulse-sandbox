# Contributing — Pulse Sandbox

Local desk only. No telemetry, no mainnet homework from CI.

## Before you ship a slice

```bash
npm run check      # typecheck + lint (local gate — not cloud CI)
npm run typecheck
npm run lint
npm run build      # optional but catches bundler issues
npm run smoke      # live API probes — needs network
```

- **check** = `typecheck && lint` (lint runs hygiene + `smoke-strip-last-quote` 8KB assert)
- **lint** = ESLint on `src/` + `scripts/hygiene-check.mjs`
- **hygiene** = sludge scan only (operator nicknames, naked `@ts-ignore` / `eslint-disable`, oversized `src/` files warn at 500+ lines; `src/styles/*.css` theme segments allowlisted)
- **smoke** = live API probes → writes `lab/smoke-last.json` (gitignored; needs network)

Theme CSS is `src/styles/*.css` only — `src/styles/cascade/` was removed (WAVE-400); do not recreate cascade splits.

Desk ship backlog: `lab/WAVE-600.md` (current wave · one bot per pass — no parallel siblings unless pump says · prior: `lab/WAVE-550.md`).

**pulsechain.com clone (multi-hour):** zoomed-out map [`lab/clone/BACKLOG.md`](./lab/clone/BACKLOG.md) · live tickets [`lab/clone/queue.json`](./lab/clone/queue.json) · scout [`lab/clone/SCOUT.md`](./lab/clone/SCOUT.md) · fixer [`lab/clone/FIXER.md`](./lab/clone/FIXER.md). Board: `npm run dev` → [tape.html](http://127.0.0.1:5179/tape.html).

Pre-commit: **not** wired in this repo — run `npm run typecheck` locally before merge; optional `npm run check` is the full gate (`typecheck` + `lint`).

Canvas: fee-corridor edge bps labels render only when map zoom ≥ **0.55** (`App.tsx`).

Details: `lab/HYGIENE.md`

Polite RPC budget: ≤**4** in-flight + **10** calls / host / 60s — see `src/lib/polite.ts` header and `lab/POLITE-APIS.md`.

## Boundaries

- Do not commit `.env` or partner secrets (see `.env.example`).
- Software HD / lab wallet ≠ Trezor — label honestly (`lab/HARDWARE-HONEST.md`).
- Keep Vite on `127.0.0.1` only (`vite.config.ts`).

## Modular splits

Prefer new modules under `src/modules/`, `src/ui/`, `src/chain/` over growing `App.tsx` or monolith panels. Oversized panels called out in `lab/HYGIENE.md` — split when you touch them, don’t drive-by rewrite unrelated UI.