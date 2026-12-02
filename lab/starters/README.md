# Starter files = the queue

**Not a todo table.** Each open file under `lab/starters/` *is* the job. Instructions live in the file. Agents do not invent work from essays.

## Layout

| Folder | Lane |
|--------|------|
| `gap/` | Make-perfect leftovers after a Codex/Cursor ship |
| `desk/` | **Entire desk** — empty starters for chrome, clear-sign faces, every shelf module, every canvas node kind |
| `found/` | **Full foundation spine** — auto-minted from `TODO-LIBRARY.md` (G gaps + A–J subjects) |
| `tape/` | PulseChain.com clone / `tape.html` polish — **drained 2026-12-02**; board of record `lab/clone/STATUS.md` |
| `swarm/` | Auto-minted from open `TODO-SWARM.md` (bulk explorer drip) |
| `_done/` | Finished starters moved here (keep the file; don’t delete) |

**Codex 2026-12-02 note:** that seat burned the **clone/tape** lane (`lab/clone/queue.json`), not desk. Live Pulse Sandbox work = `gap/` → `desk/` → `found/` → remaining `swarm/`.

## Agent loop

1. Stop if `lab/STOP_CLONE_WAKES` exists.
2. Pick **one** open starter — prefer:
   1. `gap/`
   2. `desk/` with `sev: P0` then `P1`
   3. `found/` with `sev: P0` then `P1` (G load-bearing + desk contract)
   4. `tape/`
   5. remaining `found/` / `desk/` P2
   6. oldest `swarm/`
3. Read **only that file** + the paths it names. Ship the smallest real code change.
4. `npm run typecheck` green when code touched.
5. Move the starter into `_done/` (same basename).
6. Immediately pick the next open starter. Never idle while any open file remains.

## Who fills the farm

- **Cursor:** after each burn, audit → new `gap/` starters. Re-mint when library/swarm grow.
- **Mint scripts** (idempotent):
  - `scripts/mint-desk-starters.ps1` → complete `desk/` empty starters (chrome + modules + clear-sign + nodes)
  - `scripts/mint-foundation-starters.ps1` → `found/` from `TODO-LIBRARY.md`
  - `scripts/mint-starters.ps1` → `swarm/` from `TODO-SWARM.md` (+ calls foundation mint)
- **Codex A/B seats:** consume starters + ship code only.

## Template (hand-dropped starters)

```md
---
id: short-kebab
sev: P1
lane: gap|desk|found|tape|swarm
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
```
