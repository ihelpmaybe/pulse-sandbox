# Fixer queue — Pulse Sandbox

> Auditor lane feeds this. Fixer bot pops **open** P0→P2, marks `status: done` in `fixer-queue.json`, re-runs check/smoke.

**Last tick:** 2026-12-01T09:10:18.415Z  
**Note:** walk-audit · +1 new · 1 open · 1 total

## Open

### P2 · `speculos-no-eth-elf`
- **Speculos compose has no eth.elf mounted**
- Why: Ledger lab profile cannot honestly smoke APDU
- Hint: Drop real Nano ETH app ELF or deep-link-only until then
- Seen: 1
