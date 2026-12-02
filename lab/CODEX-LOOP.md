# Codex loop — Pulse Sandbox (5h burn)

Paste the **Prompt** block into Codex. Working directory = this repo root.

## Paths (absolute)

| Role | Path |
|------|------|
| Repo root | `C:\Users\punki\Desktop\windows-clone\pulse-sandbox` |
| Build order | `lab\ROI-PLAN.md` |
| Library board | `lab\TODO-LIBRARY.md` |
| Swarm drip | `lab\TODO-SWARM.md` |
| **Primary 5h queue** | `lab\clone\BACKLOG.md` |
| Clone queue JSON | `lab\clone\queue.json` (if present — update when shipping) |
| Desk ship rules | `.cursor\rules\desk-ship.mdc` |
| Stop clone wakes | create `lab\STOP_CLONE_WAKES` or human says stop clone |

GitHub: `https://github.com/ihelpmaybe/pulse-sandbox` (private).

## Loop rules

1. `cd` to repo root. Read `lab/ROI-PLAN.md` (desk vs modules — don’t blur).
2. **Primary lane for this burn:** `lab/clone/BACKLOG.md` — unofficial PulseChain.com board at `tape.html`.
3. Prefer open **P0**, then oldest **P1**. One ID per slice.
4. Ship → typecheck/smoke → check the box (or mark `queue.json`) → next ID.
5. Do **not** invent a second desk, fake burn totals, or mainnet “try a tiny swap.”
6. Lab HD ≠ Trezor. Dark-first. No white IDE browser babysitting — verify with `npm run typecheck` / smoke / curl.
7. Stop if you see `lab/STOP_CLONE_WAKES`.
8. After clone P0/P1 thin: only then touch `TODO-LIBRARY.md` **G** gaps or **D0** clear-sign items from `ROI-PLAN.md`.
9. Commit locally when a slice is real; push only if remotes already set and human didn’t ban push. Prefer small commits.
10. Keep looping until the session budget ends (~5 hours). Never idle-exit while open P0/P1 remain in the clone backlog.

## Prompt (copy all)

```
You are Codex working the private repo Pulse Sandbox on Windows.

WORKING DIRECTORY (required):
C:\Users\punki\Desktop\windows-clone\pulse-sandbox

READ FIRST (in order):
1) lab/ROI-PLAN.md — desk first, modules second
2) lab/clone/BACKLOG.md — THIS is your main queue for a ~5 hour burn
3) lab/TODO-LIBRARY.md — only after clone P0/P1 are thin; then G / D0 items
4) .cursor/rules/desk-ship.mdc — done = typecheck green + wired slice

PRODUCT:
- Vite/React PulseChain desk + unofficial markets board at tape.html
- Goal of clone backlog: beat pulsechain.com honesty (hero, ranges, $, candles, liquid coins) without inventing burn totals
- Live board when dev is up: http://127.0.0.1:5179/tape.html

LOOP (repeat until time runs out):
1. Pick ONE open ID from lab/clone/BACKLOG.md — prefer P0, then oldest P1
2. Announce: Taking <ID> — done when <acceptance from table>
3. Implement the smallest shippable slice in the real source (not essays)
4. Verify: npm run typecheck (and smoke if relevant). No mainnet nag. No IDE browser.
5. Check off the ID in BACKLOG.md (and queue.json if used)
6. Immediately pick the next open ID and continue

HARD BANS:
- No inventing a parallel app or second wallet stack
- Never label Lab HD / mnemonic path as Trezor or hardware
- No fake PLSX “burned supply” marketing numbers
- No secrets in commits; no Origin (origin.cursor.com)
- Do not stop after one item — keep looping for the full session
- Stop only if lab/STOP_CLONE_WAKES exists or human says stop

START NOW with the highest-priority open clone item (likely Domain D first-paint / Domain B ATL / Domain E honesty — read the file and pick).
```
