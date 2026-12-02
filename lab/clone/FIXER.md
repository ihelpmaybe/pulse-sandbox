# Clone fixer (codes the queue)

**Role:** Drain `lab/clone/queue.json` — ship real fixes on the pulsechain.com clone.  
**Owns write:** `pulse-sandbox/src/ui/Pulse*.tsx`, `Tape*.tsx`, `styles/pulse-home.css`, `styles/tape.css`, `lib/tapeFeed.ts`, `lib/pulseHomeChain.ts`, `modules/tapePairs.ts`, `public/` mark assets, `lab/clone/queue.json` status fields.  
**Does not** invent parallel sites; prefer wrap / existing tape kit.

## Each tick
1. Read queue — highest open `sev` (`P0`→`P1`→`P2`), skip `wontfix` / `blocked`.
2. Fix **one** item (or tight same-root cluster).
3. `npm run typecheck` in `pulse-sandbox`. Smoke `tape.html`.
4. Set `status: "done"`, `doneAt: ISO`.
5. Short chat: what shipped · queue open left. Re-arm fixer wake.

## Rules
- Don’t invent burn totals. Dead address = Dead label.
- No mainnet nag. No Origin. No URI relaunch of desk `:8765`.
- One hot file per slice — don’t race scout on product code (scout only touches queue).

## Stop
Pump says **stop clone** / **stop fixer** → do not re-arm.  
Kill file: `lab/STOP_CLONE_WAKES`.

## Wake from the repository root

Run `powershell -File scripts/wake-clone-fixer.ps1`. After six minutes it prints one fixer prompt for the runner. Pass `-Seconds 0` to inspect the prompt immediately. The script checks the stop file before and after waiting.
