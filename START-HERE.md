# Start here — Pulse Sandbox

For humans. No jargon dump.

## 1. Get it running

**Builders / invitees (Node):**

```bash
git clone https://github.com/ihelpmaybe/pulse-sandbox.git
cd pulse-sandbox
npm install
npm run dev
```

Open **http://127.0.0.1:5179/**

**Optional research worker (AI tables):** not required. `cd worker && python serve_health.py` → health on port **8766**. Desk stays up if it is off ([lab/CONNECT-MY-AI.md](./lab/CONNECT-MY-AI.md)).

**Windows zip:** unzip → double-click `Open-Pulse-Sandbox.cmd`. Details in [INSTALL.md](./INSTALL.md).

Private repo — accept the GitHub invite first. See [LICENSE](./LICENSE) (proprietary; no copying).

## 2. First three clicks (on the desk)

The map opens empty.

1. Leave the corner RPC, or paste your own and press Enter.
2. Add one card from the shelf.
3. Connect a signer when you want an address:
   - **Trezor Wallet** card → **Get address** (Suite open on this PC), or
   - Top bar → **Connect wallet**.
   - Phone / Coinbase send here → Trezor card → **Receive / QR** (not the top bar).

Drag an arrow by its tip and drop it on a dot. That move stays.

## 3. How to stay safe

- **Clear-sign** previews = read before you confirm. Check the **middle** of addresses.
- **Donate** in the top bar is the tip jar — not your receive address.
- **Update available** is optional. Nothing silently swaps the app under you ([lab/UPDATES.md](./lab/UPDATES.md)).
- Practice money = fake local test only.

## 4. Stuck?

Ask the person who invited you. Do not paste seed phrases into chat or this app.
