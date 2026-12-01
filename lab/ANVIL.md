# Anvil :8545 (lab only)

**URL:** `http://127.0.0.1:8545` · **chainId:** `369` (Pulse fork)

Desk **Network** RPC dropdown lists this entry first. Probes stay **down** until a process listens — the desk does **not** auto-start Anvil.

## Start (manual)

From `pulse-sandbox` root:

```powershell
.\scripts\lab-fork-swap.ps1 -KeepAnvil
```

That forks Pulse on `:8545`, swaps PLS→HEX for Anvil #0, and leaves the node up.

### Desk sim broadcast

1. Network → `http://127.0.0.1:8545`
2. Lab bar → **Use Lab HD (Anvil #0)**
3. PulseX / 9mm / Piteas / HEX → preview → **Broadcast on Anvil (sim)**

Test HD only — never labeled Trezor. See `lab/HARDWARE-HONEST.md`.

## Reach board

`Desk Reach` row **Anvil :8545** uses JSON-RPC `eth_blockNumber` + **chainId 369** check. Wrong chain or closed port → **down** (honest).

## Encode smoke (no fork required)

```powershell
npm run smoke:anvil-clearsign
```

PulseX exact-in, WPLS wrap, HEX stakeStart, Liquid Loans open, Omni Pulse→ETH relay, farm deposit — asserts non-empty calldata. With Anvil up, `eth_call`-simulates each step; add `--broadcast` for one WPLS.wrap on fork.

See also: `lab/README.md` · `lab/EXIT-BREAK.md`