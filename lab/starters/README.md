# Starter files = the queue

**Not a todo table.** Each open file under `lab/starters/` *is* the job. Instructions live in the file. Agents do not invent work from essays.

## Names (do not blur)

| Name | What it is |
|------|------------|
| **Pulse Sandbox** | The product / private GitHub repo (desk + modules + markets board) |
| **Pulse Tape** | Markets board surface (`tape.html`) inside Sandbox — **not** “the PulseChain.com job” |
| **PulseChain.com clone** | Work track under `lab/clone/` + starters in `clone/` — may ship on the markets board |

## Layout

| Folder | Lane |
|--------|------|
| `gap/` | Make-perfect leftovers after a Codex/Cursor ship (desk-safe only) |
| `desk/` | **Entire desk** — chrome, clear-sign faces, shelf modules, canvas nodes |
| `found/` | **Full foundation spine** — auto-minted from `TODO-LIBRARY.md` |
| `clone/` | **OTHER AI** — PulseChain.com website/clone. This desk seat must not pick these. |
| `clone/gap-from-desk/` | Former `gap/` tickets that TOUCH markets/Tape faces — **other AI**; desk never picks |
| `tape/` | Stub only — do not put jobs here |
| `swarm/` | Auto-minted from open `TODO-SWARM.md` |
| `_done/` | Finished starters moved here (keep the file; don’t delete) |

**This seat (Cursor / Codex desk):** follow `lab/BURN-ORDER.md` (`desk/` `burn_order` 1→18).  
**Priority:** base infrastructure + ideal UI before protocol door flood. **found/swarm banned this usage window.**  
**Other AI:** `clone/` + HEX websites. See `lab/SEATS.md`. Do not cross.

## Door vs deep (DESK-MOD)

- **Door** (`eco-*`, `hw-*`, `entry-*`, companion open-tab faces): honesty + open destination + reality badge. Not a deep in-desk protocol panel. Mint uses door acceptance text.
- **Deep** (trade / lend / HEX / portfolio / atlas / fee-map / clear-sign modules): real panel + primary in-desk actions. An external link alone is not done.
- Do **not** move a starter to `_done/` unless you changed a named TOUCH path (or wrote a gap that DONE WHEN was already true). Rubber-stamps create redo.

## Agent loop

1. Stop if `lab/STOP_DESK_WAKES` exists. (`STOP_CLONE_WAKES` is for the other AI’s clone track.)
2. Pick **one** open starter — prefer:
   1. `gap/`
   2. `desk/` with `sev: P0` then `P1`
   3. `found/` with `sev: P0` then `P1`
   4. remaining `found/` / `desk/` P2
   5. oldest `swarm/`
   6. **Never** `clone/` or `tape/` unless pump reassigned this seat in chat
3. Read **only that file** + the paths it names. Ship the smallest real code change.
4. `npm run typecheck` green when code touched.
5. Move the starter into `_done/` (same basename) **only if** quality gates above pass.
6. Immediately pick the next open starter. Never idle while any open file remains.

## Who fills the farm

- **Cursor:** after each burn, audit → new `gap/` starters. Re-mint when library/swarm grow.
- **Mint scripts** (idempotent):
  - `scripts/mint-desk-starters.ps1` → `desk/`
  - `scripts/mint-foundation-starters.ps1` → `found/`
  - `scripts/mint-starters.ps1` → `swarm/` (+ foundation mint)
  - `scripts/mint-clone-starters.ps1` → `clone/` from `lab/clone/SITE-BACKLOG.md` (alias: `mint-tape-starters.ps1`)
- **Codex A/B seats:** consume starters + ship code only.

## Template (hand-dropped starters)

```md
---
id: short-kebab
sev: P1
lane: gap|desk|found|clone|swarm
hours: 2
---

# JOB
One sentence: what exists when done.

# DONE WHEN
Bullet acceptance checks (observable).

# TOUCH
- `src/...` paths likely involved

# BANS
- No second app / fake burns / Lab HD as Trezor / Origin / mainnet nag
```

## Re-mint

```powershell
powershell -NoProfile -File scripts/mint-foundation-starters.ps1
powershell -NoProfile -File scripts/mint-starters.ps1
powershell -NoProfile -File scripts/mint-clone-starters.ps1
```
