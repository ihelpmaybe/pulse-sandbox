# Install Pulse Sandbox (no coding)

**Start with [START-HERE.md](./START-HERE.md)** for first-open clicks and safety. This page is install detail only.

**What you get:** the PulseChain modular desk in a browser — corridors, clear-sign, modules.  
**What you don’t need:** Node, npm, or a terminal (Option A).

---

## Option A — Windows zip (preferred)

1. Download **`pulse-sandbox-*-web.zip`** from [Releases](https://github.com/ihelpmaybe/pulse-sandbox/releases).
2. Unzip → double-click **`Open-Pulse-Sandbox.cmd`** (no black window).
3. Browser opens the desk. Use **Install** in the top bar (Chrome / Chromium) if you want a desktop / Start-menu app.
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

**Optional research worker (same path for every user):** from the repo root, with [uv](https://docs.astral.sh/uv/) installed:

```powershell
uv run --project worker pulse-worker
```

That is the only supported install/run line (matches `worker/README.md`). Then in the desk shelf open **Local research worker → Check health**. Desk runs fine without it.

Pack a zip yourself: `npm run build` then `npm run desk:pack` → `release/pulse-sandbox-*-web.zip`.

---

## Optional install for either setup: your own PulseChain RPC

After opening the desk, you can run a local node for chain reads. Both desk setups also work with the default RPC.

1. Follow the [Lite RPC project's setup instructions](https://gitlab.com/DevJuyoung/pulsechain-lite-rpc) using its `deploy/docker-compose.yml`. Start the node on this computer at `http://127.0.0.1:8545`.
2. Open **Lite RPC** from the desk's **Network** shelf and select **Probe local**. Check that it reports PulseChain (chain ID 369) and a block height.
3. Select **Use local :8545**. The button changes to **Desk on local** when the desk uses that endpoint.

## Honest limits

- Zip serve includes the allowlisted **RPC proxy** and the price tape (Dexscreener / GeckoTerminal).
- Hyperlane fee quotes and the full desk-reach board still prefer `npm run dev`.
- Trezor paths need Suite unlocked on this PC.
- Not official PulseChain software.
