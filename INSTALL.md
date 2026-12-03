# Install Pulse Sandbox (no coding)

**Start with [START-HERE.md](./START-HERE.md)** for first-open clicks and safety. This page is install detail only.

**What you get:** the PulseChain modular desk in a browser — corridors, clear-sign, modules.  
**What you don’t need:** Node, npm, or a terminal (Option A).

---

## Option A — Windows zip (preferred)

1. Download **`pulse-sandbox-*-web.zip`** from [Releases](https://github.com/ihelpmaybe/pulse-sandbox/releases).
2. Unzip → double-click **`Open-Pulse-Sandbox.cmd`** (no black window).
3. Browser opens the desk. Use **Install** in the top bar (Chrome/Edge) if you want a desktop / Start-menu app.
4. When done: **close the browser tab** (server stops in a few seconds), or hit **Quit**.  
   If Windows says the folder is in use: double-click **Stop-Pulse-Sandbox.cmd**, then delete.

---

### Check a Windows release

If you run a local RPC on port 8545, use `./Test-DeskLocalRpc.ps1` in the extracted folder to check its chain ID and block height. From a source checkout, run `./scripts/Test-DeskLocalRpc.ps1`. The pack includes the same script.

For a repeatable first-open check, extract the release into a new folder on a Windows account that has never opened the desk. Leave Node, Python, wallet extensions and the research worker out of the setup. Open the launcher, add a shelf module, reload the tab and check that the module is still on the canvas. Record the ZIP filename, Windows and browser versions, and the first step that failed when reporting a problem.

## Option B — Clone (builders / collaborators)

Need Node 20+ and git. Private repo — accept the GitHub invite first.

```bash
git clone https://github.com/ihelpmaybe/pulse-sandbox.git
cd pulse-sandbox
npm install
npm run dev
```

Open [http://127.0.0.1:5179/](http://127.0.0.1:5179/).

**Optional worker (Python 3.11+):** `cd worker && python serve_health.py` — or `uv pip install -e worker` when you add OpenBB deps. Desk does not need it.

Pack a zip yourself: `npm run build` then `npm run desk:pack` → `release/pulse-sandbox-*-web.zip`.

---

## Honest limits

- Zip serve includes the allowlisted **RPC proxy** and the price tape (Dexscreener / GeckoTerminal).
- Hyperlane fee quotes and the full desk-reach board still prefer `npm run dev`.
- Trezor paths need Suite unlocked on this PC.
- Not official PulseChain software.
