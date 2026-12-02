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

For the unofficial markets board, open [tape.html](http://127.0.0.1:5179/tape.html) while the same dev server is running. Prices and charts use public feeds. Select **Desk** in the board header to open the canvas.

**Optional research worker (AI tables):** not required. `cd worker && python serve_health.py` → health on port **8766**. Desk stays up if it is off ([lab/CONNECT-MY-AI.md](./lab/CONNECT-MY-AI.md)).

**Windows zip:** unzip → double-click `Open-Pulse-Sandbox.cmd`. Details in [INSTALL.md](./INSTALL.md).

Private repo — accept the GitHub invite first. See [LICENSE](./LICENSE) (proprietary; no copying).

## 2. First three clicks (on the desk)

For the optional TradingView Lightweight Charts view, open `tape.html?chart=tv` and select **Candles**. The featured USD chart supports panning and zooming.

Copy the board URL to share its range, chart style, quote, sort and coin filter. For example, `tape.html?frame=atl&draw=candle&q=hex` opens the HEX filter with ATL candles.

The **Desk** link on an individual market tile opens that coin in the Tape module. For example, `/?tape=hex` opens HEX on your saved desk.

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
