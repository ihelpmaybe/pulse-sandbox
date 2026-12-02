# Codex loop — Pulse Sandbox (starter files)

Working directory = this repo root.

## Paths

| Role | Path |
|------|------|
| Repo root | `C:\Users\punki\Desktop\windows-clone\pulse-sandbox` |
| **Primary queue** | `lab\starters\` (each open `.md` is one job) |
| How it works | `lab\starters\README.md` |
| Build order | `lab\ROI-PLAN.md` |
| Desk ship | `.cursor\rules\desk-ship.mdc` |
| Stop | create `lab\STOP_CLONE_WAKES` |
| Re-mint swarm | `scripts\mint-starters.ps1` |

GitHub: `https://github.com/ihelpmaybe/pulse-sandbox` (private).

## Loop rules

1. Stop if `lab/STOP_CLONE_WAKES` exists.
2. Pick **one** open starter under `lab/starters/` — prefer `gap/` → `desk/` P0/P1 → `found/` P0/P1 → `tape/` → other P2 → oldest `swarm/`. Skip `_done/` and `README.md`.
3. Read that file. Ship the smallest real code change. Do not invent a parallel backlog.
4. `npm run typecheck` green.
5. Move the starter into `lab/starters/_done/` (same filename).
6. Immediately pick the next open starter. Never idle while open starters remain.
7. Lab HD ≠ Trezor. No fake PLSX burns. No Origin. No mainnet “try a tiny swap.”
8. Commit locally when a slice is real; push only if remotes set and human didn’t ban push.

Legacy tables (`TODO-LIBRARY.md`, `TODO-SWARM.md`, clone BACKLOG) are **sources for minting**, not the live queue. Re-mint: `scripts/mint-foundation-starters.ps1` + `scripts/mint-starters.ps1`. Cursor audits → `gap/` starters.

## Prompt (copy all)

```
You are Codex working the private repo Pulse Sandbox on Windows.

WORKING DIRECTORY (required):
C:\Users\punki\Desktop\windows-clone\pulse-sandbox

READ FIRST:
1) lab/starters/README.md — open files ARE the queue
2) lab/ROI-PLAN.md — desk vs modules (don’t blur)
3) .cursor/rules/desk-ship.mdc — done = typecheck green + wired slice

LOOP (until time runs out):
1. Pick ONE open starter: gap/ → desk/ P0-P1 → found/ P0-P1 → tape/ → other P2 → oldest swarm/
2. Announce: Taking <id from frontmatter>
3. Implement the JOB in real source (paths under TOUCH)
4. npm run typecheck
5. Move that starter file into lab/starters/_done/
6. Immediately take the next open starter

HARD BANS:
- No second app / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake PLSX burned-supply marketing numbers
- No secrets; no Origin (origin.cursor.com)
- No mainnet nag
- Stop only if lab/STOP_CLONE_WAKES exists

START NOW with the highest-priority open starter file.
```
