# Fixer queue — Pulse Sandbox

> Auditor lane feeds this. Fixer bot pops **open** P0→P2, marks `status: done` in `fixer-queue.json`, re-runs check/smoke.

**Last tick:** 2026-12-01T20:58:00.000Z  
**Note:** walk-audit · hours-057–078 desk-verified done · 5 open · 119 total

## Open

### P1 · `hours-010`
- **The private release matches this desk**
- Why: Zip built from current source, attached to the private GitHub release. Leave the public demo alone unless asked.
- Hint: Zip built from current source, attached to the private GitHub release. Leave the public demo alone unless asked.
- Seen: 1

### P1 · `hours-043`
- **9mm V2 exact-out is a quote**
- Why: Same rule as PulseX: amount out, amount in, clear-sign matches. V3 is a separate sitting.
- Hint: Same rule as PulseX: amount out, amount in, clear-sign matches. V3 is a separate sitting.
- Seen: 1

### P2 · `godfile-src-modules-registryShelf.ts`
- **src/modules/registryShelf.ts at 482 lines (warn band)**
- Why: Approaching god-file hygiene threshold
- Hint: Extract one panel/section module before it crosses 500
- Seen: 1

### P2 · `godfile-src-ui-WalletWatchPanel.tsx`
- **src/ui/WalletWatchPanel.tsx at 497 lines (warn band)**
- Why: Approaching god-file hygiene threshold
- Hint: Extract one panel/section module before it crosses 500
- Seen: 2

### P2 · `speculos-no-eth-elf`
- **Speculos compose has no eth.elf mounted**
- Why: Ledger lab profile cannot honestly smoke APDU
- Hint: Drop real Nano ETH app ELF or deep-link-only until then
- Seen: 5

## Done (recent)

- [x] P1 Earn cards point with the money (`hours-001`)
- [x] P1 A swap arrow shows the coin that came back (`hours-002`)
- [x] P1 Piteas follows the last quote (`hours-003`)
- [x] P1 9mm V3 swap stays on the desk (`hours-004`)
- [x] P1 Send follows the last payment (`hours-005`)
- [x] P1 A vault is a deposit (`hours-006`)
- [x] P1 Grid uses a live price (`hours-007`)
- [x] P1 Fee map tells a live quote from a story (`hours-008`)
- [x] P1 One RPC (`hours-009`)
- [x] P1 Bridge claim is a clear-sign (`hours-011`)
- [x] P1 Revoke shows this wallet’s spenders (`hours-012`)
- [x] P1 HEX arrow matches the stake (`hours-013`)
- [x] P1 Bag and Wallet Watch are one wallet (`hours-014`)
- [x] P1 Path lines stay a path (`hours-015`)
- [x] P1 PulseX LP on the desk (`hours-016`)
- [x] P1 A PLS send says the amount and the destination (`hours-017`)
- [x] P1 A token send names the coin (`hours-018`)
- [x] P1 An approval says who and how much (`hours-019`)
- [x] P1 Dust in history cannot be copied as the destination (`hours-020`)
- [x] P1 A lookalike address needs the middle digits (`hours-021`)
