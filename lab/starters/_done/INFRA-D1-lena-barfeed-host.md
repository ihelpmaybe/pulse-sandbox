---
id: INFRA-D1-lena-barfeed-host
sev: P0
burn_order: 18
rank: 2
phase: D1
group: infra
hours: 3-6
status: ready
---

# JOB
Desk Lena host slot feeds **real BarFeed-shaped bars** (fixture or polite pack) into `<LenaChart />` — soft if `lena-view` missing.

# WHAT THIS IS
Bridge D1: Sandbox owns feeds; Lena owns candles. Host shell already exists — deepen the pipe.

# WHAT IT DOES
Adapter: demo/fixture/pack OHLCV → Lena bar shape; chart renders; missing package = door/honest empty, not crash.

# TOUCH
- `src/ui/LenaViewHost.tsx` (+ feed adapter module)
- Soft import / dynamic path per G1

# DONE WHEN
- [ ] Bars render through host from a fixture or pack
- [ ] Package-missing path does not brick desk boot
- [ ] `npm run typecheck` green

# DIRECTION AFTER
D1 exit — stop; do not open protocol DESK-NODE flood.

# BANS
- No TradingView SaaS
- Don’t edit `lena-view` package internals from this seat unless burn order says so
