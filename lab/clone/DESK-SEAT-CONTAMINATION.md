# Desk-seat contamination → other AI handoff

**Problem:** The Pulse Sandbox **desk** Codex/Cursor seat burned the PulseChain.com track and shipped it on `main`. That mixes with the **other AI** who owns pulsechain.com + HEX websites (`hex-com-clone`).

**This file is the fence.** Desk seat must not keep editing these. Other AI treats the listed burn as foreign input to merge, keep, or discard.

## Git pointers

| Ref | Meaning |
|-----|---------|
| `3bbc943` | Desk-seat Codex clone burn commit on `main` |
| `origin/tape/clone-burn` | Same burn tip (misnamed branch — ignore “tape”) |
| `origin/clone/desk-seat-burn-handoff` | Handoff branch for the other AI (this burn only) |

## Product / lab files the desk seat wrote into the clone track

Do **not** treat these as desk-owned after this date (2026-12-02):

### Lab / queue (other AI)
- `lab/clone/**` (queue, backlog, scout, golden shots, lighthouse, get-started, SITE-BACKLOG, STATUS, …)
- `lab/starters/clone/**`
- `lab/starters/tape/**` (stub)
- `scripts/mint-clone-starters.ps1` · `scripts/mint-tape-starters.ps1` · `scripts/wake-clone-*.ps1`

### Markets / pulsechain.com face in this repo (other AI for clone work)
- `src/ui/PulseHome.tsx`
- `src/ui/PulseNetBg.tsx`
- `src/ui/PulseType.tsx`
- `src/ui/TapeBoard.tsx`
- `src/ui/TapeChart.tsx`
- `src/ui/TapePairSearch.tsx`
- `src/styles/pulse-home.css`
- `src/styles/tape.css`
- `src/lib/tapeFeed.ts`
- `scripts/tape-pack.mjs` · `scripts/Open-Markets.cmd`
- Markets-facing bits of `README.md` / `START-HERE.md` that describe beating pulsechain.com

### Maybe shared — other AI decides
- `src/ui/HexChartCanvas.tsx` (touched in burn; also used by desk HEX card)
- `src/desk/useDeskCanvas.ts` (desk deep-link from board — desk seat may need later; coordinate)

## Desk seat must still own
- `lab/starters/{gap,desk,found,swarm}/`
- Desk modules, clear-sign, shelf, canvas — **not** “beat pulsechain.com”

## HEX websites
Other AI repo: `hex-com` → `https://github.com/ihelpmaybe/hex-com-clone`.  
Desk seat never edits that tree.

## Pulse Tape product
Separate public repo: `pulsetape` (`ihelpmaybe/pulsetape`). Not the pulsechain.com job. Desk seat does not drive that repo from this seat’s clone prompts.
