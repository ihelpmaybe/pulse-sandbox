# Sandbox fixer bot (consumer of the walk queue)

**Role:** Drain `lab/walks/fixer-queue.json` — fix real P0/P1 first, then P2.  
**Does not** invent parallel products. Prefer wrap / existing desk modules.

## Each work block
1. Read queue — pick highest open `sev` (`P0`→`P1`→`P2`), skip `wontfix`.
2. Fix one item (or a tight cluster with the same root).
3. `npm run check` + relevant smoke (`smoke`, `smoke:wallets`, `smoke:spine`, anvil if up).
4. Set item `status: "done"`, `doneAt: ISO` in `fixer-queue.json`.
5. Re-run `npm run walk:audit` so MD regenerates (done items drop from Open).

## Rules
- Don’t-pretend · no Lab-as-hardware · no mainnet nag.
- One bot owns a hot file per slice (`App.tsx` / styles race).
- If blocked (needs ELF, WC project id, Anvil binary) → set `status: "blocked"` + `blockedWhy`, leave for pump.

## Pair with
Auditor: `lab/walks/AUDITOR.md` · queue: `FIXER-QUEUE.md` / `fixer-queue.json`