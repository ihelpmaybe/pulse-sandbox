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
| `gap/` | Make-perfect leftovers after a Codex/Cursor ship |
| `desk/` | **Entire desk** — chrome, clear-sign faces, shelf modules, canvas nodes |
| `found/` | **Full foundation spine** — auto-minted from `TODO-LIBRARY.md` |
| `clone/` | **PulseChain.com clone track** — mint from `lab/clone/SITE-BACKLOG.md` |
| `tape/` | Stub only — points at `clone/` (do not put new jobs here) |
| `swarm/` | Auto-minted from open `TODO-SWARM.md` |
| `_done/` | Finished starters moved here (keep the file; don’t delete) |

**Default Pulse Sandbox work:** `gap/` → `desk/` → `found/` → `swarm/`.  
**Only when the job is beat/submit pulsechain.com:** `clone/`.

## Agent loop

1. Stop if `lab/STOP_CLONE_WAKES` exists (pauses clone wakes; desk work may continue unless pump says stop).
2. Pick **one** open starter — prefer:
   1. `gap/`
   2. `desk/` with `sev: P0` then `P1`
   3. `found/` with `sev: P0` then `P1`
   4. `clone/` with `sev: P0` then `P1` **only if** the assigned job is the PulseChain.com track
   5. remaining `found/` / `desk/` / `clone/` P2
   6. oldest `swarm/`
3. Read **only that file** + the paths it names. Ship the smallest real code change.
4. `npm run typecheck` green when code touched.
5. Move the starter into `_done/` (same basename).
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
