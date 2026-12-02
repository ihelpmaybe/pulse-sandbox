# PulseChain.com clone — zoomed-out backlog

**Goal:** Unofficial board at `tape.html` beats [pulsechain.com](https://pulsechain.com/) on every honest metric (hero, ranges, $, candles, all liquid coins, desk, DexScreener) without inventing burn totals.

**How to work:** Pick **one** open ID. Ship. Mark done in `queue.json` (or check off here). Scout adds; Fixer drains. Empty open ≠ finished — rotate domains below.

**Live board:** `http://127.0.0.1:5179/tape.html` · `npm run dev` in repo root.

**Stop wakes:** create `lab/STOP_CLONE_WAKES` · or say **stop clone**.

---

## Domain A — First impression (hero / brand)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] A01 | P1 | 1–2 | Hero mesh density + depth matches official vibe without stealing assets | Side-by-side screenshot at 1440×900; mesh not sparse, fade into stage |
| A02 | P2 | 1 | Typewriter lines: timing, erase, copy beat vs official | Three lines cycle; no layout jump; caret readable |
| [x] A03 | P1 | 0.5 | Get Started CTA always dark-on-white (no inherit white-on-white) | Computed color `#111` on `a.ph-go` |
| A04 | P2 | 1 | Brand mark glow / size / drop-shadow parity | Mark + wordmark read as same brand family as official |
| A05 | P2 | 1–2 | Sticky nav: Day/Block live strip + Get Started without crowding | 1440 and 1100 widths; no wrap collision |
| A06 | P3 | 2 | Optional language select stub (honest: EN only) or hide | No fake locales |

## Domain B — Markets board (core beat)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] B01 | P0 | 2–3 | Every liquid official coin + extras; order matches product intent | PLS featured; PLSX HEX INC PRVX WETH stables present |
| [x] B02 | P1 | 2 | Range frames: 1D 7D 30d 3m 6m 1y ATL — correct window math | `%` = first open→last close for loaded bars |
| [x] B03 | P1 | 1–2 | `# PulseChain.com clone — zoomed-out backlog

**Goal:** Unofficial board at `tape.html` beats [pulsechain.com](https://pulsechain.com/) on every honest metric (hero, ranges, $, candles, all liquid coins, desk, DexScreener) without inventing burn totals.

**How to work:** Pick **one** open ID. Ship. Mark done in `queue.json` (or check off here). Scout adds; Fixer drains. Empty open ≠ finished — rotate domains below.

**Live board:** `http://127.0.0.1:5179/tape.html` · `npm run dev` in repo root.

**Stop wakes:** create `lab/STOP_CLONE_WAKES` · or say **stop clone**.

---

## Domain A — First impression (hero / brand)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] A01 | P1 | 1–2 | Hero mesh density + depth matches official vibe without stealing assets | Side-by-side screenshot at 1440×900; mesh not sparse, fade into stage |
| A02 | P2 | 1 | Typewriter lines: timing, erase, copy beat vs official | Three lines cycle; no layout jump; caret readable |
| [x] A03 | P1 | 0.5 | Get Started CTA always dark-on-white (no inherit white-on-white) | Computed color `#111` on `a.ph-go` |
| A04 | P2 | 1 | Brand mark glow / size / drop-shadow parity | Mark + wordmark read as same brand family as official |
| A05 | P2 | 1–2 | Sticky nav: Day/Block live strip + Get Started without crowding | 1440 and 1100 widths; no wrap collision |
| A06 | P3 | 2 | Optional language select stub (honest: EN only) or hide | No fake locales |

## Domain B — Markets board (core beat)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] B01 | P0 | 2–3 | Every liquid official coin + extras; order matches product intent | PLS featured; PLSX HEX INC PRVX WETH stables present |
| [x] B02 | P1 | 2 | Range frames: 1D 7D 30d 3m 6m 1y ATL — correct window math | `%` = first open→last close for loaded bars |
 / `PLS` quote: always USD÷PLS (never priceNative for stables) | USDC ≫ 1 PLS; WETH ≫ millions PLS |
| [x] B04 | P1 | 2–3 | Line charts smooth + fill; featured height beats carousel | Featured ≥ ~360px desktop |
| [x] B05 | P1 | 2–4 | Candles: real OHLC (Gecko) not close-only fakes | Wick ≠ body; ATL mark uses series low |
| B06 | P1 | 2 | ATL dashed low + Low $ label accurate vs DexScreener | After cool-down, Low ≠ wrong scale |
| [x] B07 | P1 | 1–2 | Sort: Board / Gainers / Losers / Vol; filter box | Sort changes order; filter filters |
| [x] B08 | P1 | 1 | Buy + Trade (DexScreener pair) on every tile | Links resolve; stopPropagation |
| [x] B09 | P0 | 0.5 | Dead PLSX = dead-address balance; never “1.8T burned” marketing lie | Copy says Dead |
| B10 | P2 | 2 | Volume / liq formatting + featured fine print | Vol/Liq visible on featured |
| B11 | P2 | 2–3 | Hover / focus: which coin is active without card bloat | Keyboard reachable |
| B12 | P3 | 3 | Sparkline tooltips (time + price) on featured | Optional; no new chart lib required |

## Domain C — Mobile / responsive

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| C01 | P1 | 2 | 390px: hero + board usable without control theater | Screenshot 390×844 |
| C02 | P1 | 1–2 | 390px: sort rail not 0×0 | Can tap Gainers |
| C03 | P1 | 1–2 | 390px: Desk / Stats reachable (overflow or keep Desk) | Desk link works |
| [x] C04 | P1 | 1 | Mid width (~720–1100): tools collapse sanely | No triple wrap |
| C05 | P2 | 1–2 | Featured chart height ladder: desktop / tablet / phone | No 380px on phone |
| C06 | P2 | 2 | Touch targets ≥ 44px on pills | Audit sort/range |

## Domain D — Performance / first paint

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| D01 | P1 | 2–3 | Spots before charts; no “—” flash if cache warm | Hard reload keeps last spots |
| [x] D02 | P1 | 2 | Chart cache keyed + TTL; invalidate on OHLC upgrade | Frame switch not blank forever |
| [x] D03 | P1 | 2–4 | Gecko 429 strategy: sequential, stop, long cache | Board still works on 429 |
| D04 | P2 | 2 | Skeleton tiles while loading | Layout stable |
| D05 | P2 | 3 | Prefetch PLS chart on idle | Featured paints faster |
| D06 | P3 | 4 | Bundle split: tape entry vs desk App | tape.html lighter |

## Domain E — Honesty / copy / docs

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] E01 | P0 | 1 | Unofficial board disclaimer in foot + stage | Visible |
| [x] E02 | P1 | 1 | Range ≠ APY; foot explains window % | Copy clear |
| E03 | P2 | 1–2 | Hotkey legend (l/c/$/p/1/7/…) | Foot or Details |
| E04 | P2 | 2 | START-HERE / README: how to open tape.html | New contributor opens board in &lt;5 min |
| E05 | P2 | 1 | Contracts copy buttons work | Clipboard + feedback |

## Domain F — Desk bridge (differentiator)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] F01 | P1 | 1 | Hero/nav → desk `./` without breaking Vite base | Click works |
| [x] F02 | P1 | 2 | Get-started cards: wallet / buy / trade / desk honest | No pretend Trezor |
| F03 | P2 | 2–3 | Deep-link tile → desk module (optional query) | Documented |
| F04 | P2 | 2 | Community tools grid fills width (auto-fill) | ui-real-estate |

## Domain G — Chart accuracy deep work

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] G01 | P1 | 3–5 | ATL window ≈ chain life (not truncated silently) | Label “≈N days” if capped |
| G02 | P1 | 2–3 | Non-core pairs (PRVX etc.) not stuck 0.0% atl | Hide % until span real |
| [x] G03 | P1 | 2–4 | Side base/quote auto-flip when close mismatch | barsMatch path proven |
| G04 | P2 | 3 | Hour frames from subgraph + gecko fallback | 1D/7D dense |
| G05 | P2 | 4 | Compare featured PLS low to DexScreener UI number | Documented delta &lt; tolerance |
| G06 | P3 | 6 | Optional TradingView lite embed behind flag | Default stays SVG |

## Domain H — Visual polish marathon

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| H01 | P2 | 2 | Stage radial glow / border radius vs official card | Side-by-side |
| H02 | P2 | 2 | Tile typography scale (sym / px / delta) | Dense but readable |
| H03 | P2 | 1–2 | Up/down colors consistent (#3dd68c / #ff5d73) | All tiles |
| H04 | P2 | 2 | Reduced-motion: stop mesh / typewriter | `prefers-reduced-motion` |
| H05 | P3 | 3 | Dark OLED pure black vs #070707 stage | Preference |

## Domain I — Agent / ops (multi-hour automation)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| [x] I01 | P1 | 1 | Scout wake `wake-clone-scout.ps1` documented | BACKLOG + SCOUT.md |
| [x] I02 | P1 | 1 | Fixer wake `wake-clone-fixer.ps1` documented | FIXER.md |
| I03 | P2 | 2 | Queue schema validated (id sev status) | Script or hygiene |
| I04 | P2 | 2 | Scout never edits tsx/css (prompt + review) | Lane rule |
| I05 | P3 | 4 | Screenshot golden folder for 1440 / 390 | Manual or scripted |

## Domain J — Stretch (days, not minutes)

| ID | Sev | Hours | Title | Done when |
|----|-----|-------|-------|-----------|
| J01 | P3 | 8+ | Full coin universe from DexScreener pulsechain trending | Cap + search |
| J02 | P3 | 8+ | Watchlist localStorage | Persist symbols |
| J03 | P3 | 8+ | Shareable URL state (`?frame=atl&draw=candle&q=hex`) | Reload restores |
| J04 | P3 | 6+ | Lighthouse pass on tape.html | Perf/a11y notes filed |
| J05 | P3 | 8+ | Mirror get-started sections 1:1 with better UX | Diff checklist green |
| J06 | P3 | 10+ | Publish static tape zip beside desk release | `desk:pack` sibling |

---

## Suggested multi-hour playlists

**Playlist 1 — Phone night (3–4h):** C01 → C02 → C03 → C04 → C05  
**Playlist 2 — Chart truth (4–6h):** B05 → B06 → G01 → G02 → G03 → G05  
**Playlist 3 — Paint & polish (3–5h):** D01 → D02 → D03 → A01 → H01 → H02  
**Playlist 4 — Beat-the-site demo (2–3h):** B03 → B07 → B08 → B09 → E01 → F01  
**Playlist 5 — Stretch weekend:** J01 → J03 → J04  

---

## Machine queue

Operational open/done state lives in [`queue.json`](./queue.json). This BACKLOG is the **zoomed-out map**; queue is the **live ticket rail**. When you finish a BACKLOG row, add/mark the matching queue id or append a new one with the same `id`.

The scout wake runs from the repository root with `powershell -File scripts/wake-clone-scout.ps1`. See [SCOUT.md](./SCOUT.md) for timing, queue ownership and the stop file.
