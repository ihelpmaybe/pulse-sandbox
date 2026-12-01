# WAVE 550 — next 50 (single bot)

**When:** 2026-11-28 · after Wave 500 parallel thrash  
**Rule:** **one bot owns the whole slice** · `npm run typecheck` green before each batch of commits-to-disk · no parallel siblings  
**Done means:** typecheck green + wired · `desk-ship.mdc`  
**Kill list:** `BACKLOG-PRUNE.md`

## 1–10 · Lint / race cleanup

1. Drop unnecessary `clearPreview` deps (Piteas / PulseX / LP) — kill the 3 eslint warnings
2. Spot-scrub any leftover duplicate JSX attrs / unused imports Wave 500 left
3. `npm run check` zero warnings (eslint) after #1–2
4. App.tsx: if still &gt;450 lines, extract Desk… menu chrome → `ui/DeskChromeMenu.tsx` (thin)
5. Confirm `--shelf-col` still synced (no overlap regression)
6. Document in WAVE-550: parallel waves forbidden unless pump says
7. CONTRIBUTING → WAVE-550 pointer
8. Hygiene: no panel &gt;500 (already) — keep
9. Smoke strip-last-quote still ok
10. File results table as you go (not only at end)

## 11–20 · Trade face polish

11. PulseX / Piteas / 9mm: identical last-quote age copy
12. PulseX error face: never dump raw viem (audit `plainPulsexQuoteError` call sites)
13. LP TokenSelect: visible focus ring
14. Sign cancel → preview: one shared helper comment or tiny util if duplicated 3×
15. Trade node: venue switch clears foreign stamp — add one-line face flash “cleared foreign quote”
16. FeeStripHint: still correct after DeskStrip churn
17. NineMm law line Lab vs Connect — match PulseX density
18. Quote mash: all Recheck/Quote buttons show wait seconds (audit Liberty already)
19. Gas age label consistent (`formatAgeLabel` only)
20. ClearSign footer Lab vs device — one smoke grep in hygiene or script

## 21–30 · Fee Map / Route Opt

21. FeeMapPanel: move remaining inline styles to `fees.css` if any
22. Corridor notes: maxlength 80 on face
23. Rename/delete save: confirm copy consistent
24. Inbound stale &gt;10m: show count “hidden N stale”
25. Route Opt wei/human: remember mode in sessionStorage
26. Rank winner: already highlighted — denser on wide
27. Pull toast: don’t stack if mash Pull
28. Import version warn: show once per import
29. compareProviders never persist (regression assert in strip smoke)
30. Route Opt empty states one voice (same hint class)

## 31–40 · Watcher / shelf / canvas

31. Watcher balances grid: verify fills width on desk
32. Override clear: clears checksum warn immediately
33. Explorer copy #: focusable + aria-label
34. Shelf j/k: ensure focus ring still visible after Wave 500 CSS
35. on-map filter + add module: shelf still scrolls to it
36. Multi-select: corridor labels stay hidden
37. Topbar: no wrap onto canvas (regression)
38. Blank rename Esc: restores prior label
39. WalletWatch status: RPC vs scan vs empty still distinct
40. Coins session memory: switching desks doesn’t fight node data

## 41–50 · Honesty / smoke / stop

41. Suite site≠up demote still true
42. TokensExpress still `down` (smoke assert)
43. Lab HD tooltip still “software test · not hardware”
44. DoorPackOnlyHint on all pack-only ramps (Kraken included)
45. no mainnet try-it nag strings in `src/`
46. `npm run smoke` optional — if network ok, refresh smoke-last.json; else skip
47. HARDWARE-HONEST still linked from CONTRIBUTING
48. Vite host still 127.0.0.1
49. Day-close: WAVE-550 counts in this file
50. Stop — do not invent Wave 600 or spawn sibling bots

## Bot

| Bot | Items |
|-----|-------|
| Solo | 1–50 |

## Parallel waves

**Forbidden** unless pump explicitly says otherwise — one bot owns the whole slice (this file).

## Results

| # | Item (short) | Status | Notes |
|---|----------------|--------|-------|
| 1 | clearPreview deps | done | Removed unused dep from confirm sign callbacks (Piteas / PulseX / LP) |
| 2 | Wave 500 JSX scrub | skip | No duplicate attrs / stray imports found |
| 3 | `npm run check` zero warn | done | After #1 |
| 4 | DeskChromeMenu extract | done | `ui/DeskChromeMenu.tsx` · App.tsx under line budget |
| 5 | `--shelf-col` sync | skip | `base.2.css` grid + shelf max-width unchanged |
| 6 | Parallel waves note | done | Section above in this file |
| 7 | CONTRIBUTING → WAVE-550 | done | Pointer + one-bot rule |
| 8 | No panel >500 | skip | Hygiene allowlist / splits hold |
| 9 | strip-last-quote smoke | skip | Still ok in lint hygiene |
| 10 | Results table | done | This table |
| 11 | Last-quote age copy | skip | `last quote · {age}` on PulseX / Piteas / 9mm faces |
| 12 | plainPulsexQuoteError sites | skip | viem errors only in `chain/pulsex.ts` |
| 13 | LP TokenSelect focus | done | `.lp-token-select:focus-visible` in `trade.css` |
| 14 | Sign cancel → preview doc | done | `ui/signPreviewReset.ts` shared comment |
| 15 | Foreign quote flash | done | TradeNode `cleared foreign quote` 1.5s |
| 16 | FeeStripHint after churn | skip | Unchanged · still wired via DeskStrip |
| 17 | NineMm law density | skip | Matches PulseX one-line law pattern |
| 18 | Quote wait seconds | skip | `useQuoteGate` on trade Recheck/Quote buttons |
| 19 | Gas age `formatAgeLabel` | skip | Audit: no rogue age formatters in trade face |
| 20 | ClearSign footer smoke | done | Hygiene asserts `ClearSignTxSummary` Lab footer |
| 21 | FeeMap inline → fees.css | done | slippage + stamp hint classes |
| 22 | Corridor note max 80 | done | Fee map face input |
| 23 | Rename/delete confirm copy | skip | `Delete saved corridor` confirm consistent |
| 24 | Inbound stale hidden N | skip | `inboundQuoteCompare` hint already |
| 25 | Route Opt amount mode SS | done | `pulse-sandbox-route-opt-amount-mode` |
| 26 | Rank winner denser wide | done | Grid min 168px |
| 27 | Pull toast no stack | done | Clear prior timer · compare toast line |
| 28 | Import version warn once | done | alert + console per import (non-cancel) |
| 29 | compareProviders persist | skip | strip smoke + `deskPersist` |
| 30 | Route Opt empty voice | done | `fee-map-inbound-empty` hint before rank |
| 31 | Watcher balances width | skip | `ww-bals` auto-fill grid in `watch.2.css` |
| 32 | Override clear checksum | skip | Warn derived from override string |
| 33 | Explorer copy # a11y | done | `aria-label` on copy button |
| 34 | Shelf j/k focus ring | skip | `.shelf-row.kbd-focus` after WAVE-500 |
| 35 | Shelf scroll on-map filter | skip | `deskFocusModuleId` unchanged |
| 36 | Multi-select corridor labels | skip | `showCorridorLabels` + zoom gate in App |
| 37 | Topbar no canvas wrap | skip | `flex-wrap: nowrap` + overflow-x |
| 38 | Blank Esc restore label | skip | BlankNode Escape → prior label |
| 39 | WalletWatch status distinct | skip | RPC / scan / empty chips unchanged |
| 40 | Coins session vs desk | skip | DeskContext owns coin · node data separate |
| 41 | Suite site≠up demote | skip | `suiteCardFace` / probes |
| 42 | TokensExpress down | skip | `ENTRY_TOKENSEXPRESS` law + smoke target |
| 43 | Lab HD tooltip honest | skip | DeskStrip + TrezorWallet `software test` |
| 44 | DoorPackOnlyHint ramps | skip | Entry doors + Kraken + Onramp |
| 45 | No mainnet nag in src | done | Hygiene regex guard added |
| 46 | `npm run smoke` optional | done | 10/10 ok · tokensexpress down · `lab/smoke-last.json` refreshed |
| 47 | HARDWARE-HONEST link | skip | CONTRIBUTING § Boundaries |
| 48 | Vite 127.0.0.1 | skip | `vite.config.ts` |
| 49 | WAVE-550 counts | done | This table |
| 50 | Stop (no Wave 600) | done | — |

**Counts:** done **19** · skip **31** · blocked **0**
