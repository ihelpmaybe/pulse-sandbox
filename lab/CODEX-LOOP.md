# Codex loop — Pulse Sandbox **desk** seat

Working directory = this repo root.

**Owner map:** `lab/SEATS.md` — this seat does **not** own PulseChain.com clone or HEX websites (other AI).

## Paths

| Role | Path |
|------|------|
| Repo root | `C:\Users\punki\Desktop\windows-clone\pulse-sandbox` |
| **Primary queue** | `lab\starters\{gap,desk,found,swarm}\` |
| How it works | `lab\starters\README.md` · `lab\SEATS.md` |
| Build order | `lab\ROI-PLAN.md` (desk first) |
| Desk ship | `.cursor\rules\desk-ship.mdc` |
| Stop desk wakes | create `lab\STOP_DESK_WAKES` |
| Clone stop (other AI) | `lab\STOP_CLONE_WAKES` |

GitHub: `https://github.com/ihelpmaybe/pulse-sandbox` (private).

## Loop rules

1. Stop if `lab/STOP_DESK_WAKES` exists.
2. Pick **one** open starter — prefer `gap/` → `desk/` P0/P1 → `found/` P0/P1 → other P2 → oldest `swarm/`. **Skip** `clone/`, `tape/`, `_done/`, `README.md`.
3. Read that file. Ship the smallest real code change. Do not invent a parallel backlog.
4. `npm run typecheck` green.
5. Move the starter into `lab/starters/_done/` (same filename).
6. Immediately pick the next open starter. Never idle while open **desk** starters remain.
7. Lab HD ≠ Trezor. No fake PLSX burns. No Origin. No mainnet “try a tiny swap.”
8. Commit locally when a slice is real; push only if remotes set and human didn’t ban push.
9. **Never** take PulseChain.com clone or HEX website work — other AI owns those.

## Prompt (copy all)

Use `lab/_codex-prompt.txt` (kept in sync with this seat). Do not paste older prompts that mention `tape/` or `clone/` as this seat’s queue.
