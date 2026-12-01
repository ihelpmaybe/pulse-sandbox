# PAIR 1 — Entry break (Pulse Sandbox lab)

**Sim:** `http://127.0.0.1:5179/` · fresh-user browser pass · 2026-11-28

## Steps taken

1. **Reset desk** — restored default canvas: PulseChain + PulseChain RPC; strip showed `no address yet` / `add Fee Map for corridor`.
2. **Add PulseX** (Trade → Add to map) — in-module swap panel; default 1000 PLS → HEX, 1% slippage.
3. **Add Trezor Wallet** — auto-pulled **Trezor Suite** node (`requires` dep); both show `Remove` in catalog.
4. **Quote** (no wallet address) — succeeded: `≈ 4.691555 HEX`, `native PLS in`, `pool 29 bps (~2.9 PLS)`; **Swap (Trezor)** stayed **disabled**; hint `Set Lab HD in top bar or Trezor on Wallet module`.
5. **Suite** — before init: `Connect not inited` · `Init Connect (real)`. After init (this PC had Suite Desktop on `:21335`): `Connect ready · desktop`.
6. **Get address** — wallet screen `Init Suite Connect` → **confirm on device…**; ended with error **`Trezor address export failed`** (no physical confirm in sim). Header still no Trezor-linked address for swap.
7. **Lab check** — **Use Lab HD (Anvil #0)** set `0xf39F…2266`; PulseX showed `signer Lab HD · …`; button **Swap (Lab — dry run)** enabled; click surfaced **`Lab HD: quote and gas exercise only — broadcast needs Trezor (Connect → device)`** (no broadcast — correct).

## Exact break (what blocks end-to-end)

**Trezor path (quote → sign → broadcast) does not complete without a human/device finish.**

| Stage | Result |
|--------|--------|
| Quote / RPC | **Works** without address |
| Swap (Trezor) | **Blocked** until desk has `address` from Trezor export (not Lab/paste-only intent) |
| Connect | **Manual** — user must run **Init Connect (real)** on Suite; adding Wallet does not init Connect |
| Suite Desktop | Required for desktop wire (`ws://127.0.0.1:21335/connect-ws`); without it, Wallet shows **Start Suite Desktop** / **need-init** |
| Get address | Stalls on **confirm on device…**; export fails if user does not approve on Trezor |
| Lab HD | Unblocks UI for quote/gas exercise only; **explicitly refuses** Trezor-less broadcast |

So the **product gap is not “fake swap”** — it is **discoverability + ordering**: new user can quote immediately but hits a dead **Swap (Trezor)** until they find Suite init → device export, with little corridor guidance beyond per-node hints.

## What Build should fix

- **Honest Lab path (keep):** Top-bar **Use Lab HD (Anvil #0)** / paste is fine for RPC quote + gas dry-run; never label Lab as Trezor or route Lab `addressSource` through `signAndBroadcastLegacy` as hardware.
- **First-run spine (UX, not protocol):** After adding Wallet + PulseX, surface one strip: *Start Suite (if needed) → Init Connect on Suite node → Get address on Wallet → Quote again (gas) → Swap (Trezor)*.
- **Connect coupling:** Consider auto-**warmSuiteModule** when Wallet `Get address` is pressed (already partial) but **still** require explicit Init Connect or clear failure if Suite missing — do not invent addresses.
- **Disabled swap copy:** When `!address`, tie disabled **Swap (Trezor)** to the active blocker (no address vs quoting vs need Suite) using existing `TrezorWalletNode` status.
- **Node layout:** Default placement stacks Suite / Wallet / PulseX; **Init Connect** is easy to miss under overlaps (Fit View helps). Prefer offset spawn or “focus Suite” when Wallet added.
- **Optional:** After Trezor address lands, nudge **re-Quote** so gas estimate fills (quote before address skips gas in panel).

**Do not:** software-seed “Trezor”, skip Connect, or enable broadcast on Lab HD.

## What remains human / device-only

- Trezor Suite Desktop running (or Suite Web popup path).
- **Init Connect (real)** consent in browser.
- **Get address** + **swap sign** — confirm/export on physical Trezor (Connect → Suite → device).
- Mainnet/fork funds and broadcast approval on device for real txs.