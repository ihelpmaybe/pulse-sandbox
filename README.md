# Pulse Sandbox

Local **PulseChain modular desk** (React Flow + Vite). Quote and read paths only unless you explicitly sign on device. No telemetry.

**New here?** Read **[START-HERE.md](./START-HERE.md)** — install, first three clicks, How? guide.

**License:** proprietary — all rights reserved. See [LICENSE](./LICENSE). No copying or redistribution without written permission.

**Updates:** no silent upgrades — optional “Update available” chip only. See [lab/UPDATES.md](./lab/UPDATES.md).

## Install

- Humans: **[START-HERE.md](./START-HERE.md)** then optional zip detail in **[INSTALL.md](./INSTALL.md)**.
- Builders (private repo — accept invite first):

```bash
git clone https://github.com/ihelpmaybe/pulse-sandbox.git
cd pulse-sandbox
npm install
npm run dev
```

Open [http://127.0.0.1:5179/](http://127.0.0.1:5179/). First open shows the in-desk coach; reopen with **How?**.

**Markets clone (beat pulsechain.com):** [http://127.0.0.1:5179/tape.html](http://127.0.0.1:5179/tape.html) · hour-scale backlog [`lab/clone/BACKLOG.md`](./lab/clone/BACKLOG.md).

**Receive / Phone QR:** top bar keeps a short address only. Full address + QR is on the **Trezor Wallet** module → **Receive / QR**.

## Scripts

| Command | What |
| --- | --- |
| `npm run dev` | Vite desk on `127.0.0.1:5179` |
| `npm run build` | `tsc -b` + production bundle |
| `npm run desk:pack` | Zip `dist/` → `release/pulse-sandbox-*-web.zip` (+ sha256) |
| `npm run typecheck` | Typecheck only |
| `npm run smoke` | Hit live public APIs (Liberty / Rubic / ChangeNOW / Blockscout / 9mm data) |
| `npm run preview` | Preview production build |

## Reality grades

Shelf badges: **live** = desk uses a real chain/API path · **door** = deep-link / fee pack · **local** = needs a process on this machine · **down** = probe failed.

HTTP 200 ≠ live. See `lab/DESK-REACH.md` and `lab/POLITE-APIS.md`.

## Safety

- RPC and quote helpers are rate-limited (`src/lib/polite.ts`).
- Lab HD addresses are **not** hardware wallets.
- Do not broadcast from demos unless you mean to.
- Partner on-ramps without keys stay doors — no invented credentials.

## Layout

- `src/` — app, modules, chain adapters, fees
- `lab/` — digs, fee notes, smoke outs
- `vite-rpc-proxy.ts` — allowlisted RPC + CORS quote proxies (dev)
- `scripts/serve-desk.ps1` — portable zip server + `/rpc-proxy` (no Node)
