# Walk lanes (until the desk is calm)

| Lane | Brain | Writes for |
|------|--------|------------|
| **Auditor** | Eng hunter (bugs, footguns, zip lies) | **Fixer** eng bot |
| **Novice** | “I don’t understand this” | **Docs / usability** bot |
| **Fixer** | Ships code/check/smoke | drains `fixer-queue` |
| **Docs** | Tutorials, copy, first-run cues | drains `novice-queue` |

## Product shape (don’t confuse lanes)
Pulse Sandbox is a **desktop desk**, not a mobile app.  
Phones belong in the story as **Coinbase (or other CEX) on the phone** → scan a **receive QR on the desk screen** → send to **Trezor** (Get address).  
Do **not** steer docs/fixer toward “make it a phone wallet” or require WalletConnect for that path.

Commands: `npm run walk:audit` · `npm run walk:novice`  
Cadence: **SPEED MODE** — auditor wake ~180s · novice ~240s. On wake: **drain the whole open queue**, then scan.  
**Forever:** empty queue → seed known walk-MD / money-path debt · drain · rotate. Never idle.  
Prefer P0/P1 money-path over copy nits.  
ETH/EVM = **evm-corridor** inside auditor (`lab/EVM-NATIVE.md`). Not a third wake.  
Stop: pump says **stop walk** / **stop novice** only.