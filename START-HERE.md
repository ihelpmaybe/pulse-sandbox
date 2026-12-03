# Start here — Pulse Sandbox

Pulse Sandbox v1 is designed for desktop operators. Use a laptop or desktop browser to arrange modules on the canvas and review transactions before signing. The full desk workflow is supported on desktop only.

## 1. Get it running

**Builders / invitees (Node):**

```bash
git clone https://github.com/ihelpmaybe/pulse-sandbox.git
cd pulse-sandbox
npm install
npm run dev
```

Open **http://127.0.0.1:5179/**

**Use your own PulseChain RPC (optional).** Open the Lite RPC card from the Network shelf. The card links to the mini RPC project and its Compose setup. Start your local PulseChain node on port 8545. On the desk's Lite RPC card, select **Probe local** to check the endpoint and chain, then select **Use local :8545** once the probe reports PulseChain (369). The button reads **Desk on local** once the desk uses that endpoint.

For the unofficial markets board, open [tape.html](http://127.0.0.1:5179/tape.html) while the same dev server is running. Prices and charts use public feeds. Select **Desk** in the board header to open the canvas.

**Optional research worker.** From the repository root in PowerShell, run `uv run --project worker pulse-worker`. In the Desk shelf, open **Local research worker** and select **Check health** to see its version. [Worker setup](./worker/README.md)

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
