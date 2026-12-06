# Codex loop — Pulse Sandbox **desk** seat

Working directory = this repo root.

**Owner map:** `lab/SEATS.md` — this seat does **not** own PulseChain.com clone or HEX websites (other AI).

## Paths

| Role | Path |
|------|------|
| Repo root | `C:\Users\user\Desktop\windows-clone\pulse-sandbox` |
| **Primary queue** | `lab\BURN-ORDER.md` → `lab\starters\desk\` `burn_order` |
| How it works | `lab\starters\README.md` · `lab\SEATS.md` |
| Build order | `lab\BURN-ORDER.md` · `lab\ROI-PLAN.md` (desk first) |
| Desk ship | `.cursor\rules\desk-ship.mdc` |
| Stop desk wakes | create `lab\STOP_DESK_WAKES` |
| Clone stop (other AI) | `lab\STOP_CLONE_WAKES` |

GitHub: `https://github.com/ihelpmaybe/pulse-sandbox` (private).

## Loop rules

1. Stop if `lab/STOP_DESK_WAKES` exists.
2. Pick **one** open starter — lowest `burn_order` under `desk/` per `lab/BURN-ORDER.md`. If none: `found/` then `swarm/`. Always skip `clone/`, `tape/`, `_done/`, `found/_seat_ban/`, deferred `DESK-NODE-*`.
3. Read that file. Prefer a real TOUCH in `src/` / `worker/` / `scripts/`. Park docs-only fluff to `_seat_ban/` and take the next ticket.
4. `npm run typecheck` green.
5. Move to `lab/starters/_done/` **only** if you changed a named TOUCH path (or filed a gap for already-true). No rubber-stamps.
6. Door modules (`eco-*` / `hw-*` / `entry-*`): door chrome + honesty only — do not invent deep panels.
7. After desk burn_order is cleared/parked: cook `found/` then `swarm/` for the rest of the usage window. Already-true → gap → park → next. No mid-run diminishing-returns STOP. `STOP_DESK_WAKES` only when queues are empty or the operator placed it.
8. Lab HD ≠ Trezor. No fake PLSX burns. No Origin. No mainnet “try a tiny swap.”
9. Commit locally when a slice is real; push only if remotes set and human didn’t ban push.
10. **Never** take PulseChain.com clone or HEX website work — other AI owns those.

Quality prompt lives in `lab/_codex-prompt.txt` (door vs deep + no-redo gates).

## Prompt (copy all)

Use `lab/_codex-prompt.txt` (kept in sync with this seat). Do not paste older prompts that mention `tape/` or `clone/` as this seat’s queue.
