---
id: DESK-CHROME-donate-honesty
sev: P0
burn_order: 8
lane: desk
group: chrome
hours: 0.5
status: ready
phase: D0
---

# JOB
Topbar donate chip is optional tip-jar chrome — never framed as unlock / paywall / required.

# WHAT THIS IS
Desk shell tip chip (`DeskDonateChip`) resolving signed donate.json → bunker fallback.

# WHAT IT DOES
Copy address only. No “unlock features” language. Title/tooltip stay tip-jar honest.

# TOUCH
- `src/ui/DeskDonateChip.tsx`
- CSS class `desk-donate-*` in desk styles if copy changes need spacing

# DONE WHEN
- [ ] Visible label is tip/donate optional (no required/unlock wording in component or title)
- [ ] Copy button still works; no wallet connect from this chip
- [ ] `npm run typecheck` green
- [ ] If already true at inspection: add one-line proof under NOTES and move to `_done/` (no rubber-stamp without that note)

# DIRECTION AFTER
`DESK-CHROME-update-chip` — confirm update chip stays user-gated Reload/Later.

# BANS
- No Connect / sign from donate chip
- No skipWaiting / silent reload
- No Origin / mainnet nag
- Do not edit `lab/starters/clone/**` or markets PulseHome/TapeBoard faces
