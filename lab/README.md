# Pulse sandbox lab

## Lab HD vs Trezor

| Mode | What it is |
|------|------------|
| **Lab HD** | Anvil account #0 (`0xf39F…2266`) or another pasted test address. Software signer for **local fork** exercise only. |
| **Trezor** | Real hardware via Connect + bridge — same desk, different path. Never label Lab HD as Trezor. |

On the desk, use **Lab HD** in the address bar when RPC is `http://127.0.0.1:8545`.

## Anvil RPC

- **URL:** `http://127.0.0.1:8545`
- **Chain ID:** `369` (forked PulseChain)
- Listed in the desk **RPC** node as the local Anvil entry (allowlisted for dev proxy).

## Fork + swap script

From repo root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\scripts\lab-fork-swap.ps1"
```

- Starts Anvil if nothing is listening on `:8545`, else uses the running node.
- Sends **1000 PLS → HEX** through PulseX v2 Router02 (`--legacy`).
- Prints HEX `balanceOf` when `eth_call` works on the fork.

**Keep Anvil up** for desk testing:

```powershell
.\scripts\lab-fork-swap.ps1 -KeepAnvil
```

Default (no switch): script **stops** the Anvil process it started.

**Requires:** Foundry (`anvil`, `cast`) on PATH or under `%USERPROFILE%\.foundry\bin`.

Exit sim notes and gotchas: `lab/EXIT-BREAK.md`.