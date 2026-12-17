# OBS — LookalikeAckGate missing on revoke / Omni confirm

**When:** 2026-12-07 observe wave (Obs-6)
**Severity:** smell · honesty yellow (not pretend-hardware)

## Mechanism

Send path uses typed-middle `LookalikeAckGate`. `RevokePanel` batch confirm and Omni bridge receiver confirm do not. Unlimited revoke copy and Omni wrong-chain gate are otherwise honest.

Related soft: `deskCanBroadcast` can show Anvil-ready on Lite `:8545` while send-time `web3_clientVersion` rejects (Obs-3).

## Fix shape

Wire LookalikeAckGate (or shared helper) on revoke spenders + Omni receiver; optionally tighten UI ready gate to match Anvil peer probe.
