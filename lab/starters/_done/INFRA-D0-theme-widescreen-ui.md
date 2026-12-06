---
id: INFRA-D0-theme-widescreen-ui
sev: P0
burn_order: 5
lane: desk
phase: D0
group: infra-ui
hours: 2-4
status: ready
---

# JOB
Ideal desk UI base: dark-first theme tokens + shelf/cards use width (grid), not a tall empty single column.

# WHAT THIS IS
Chrome/visual contract modules inherit — not a one-off pretty panel.

# WHAT IT DOES
Centralize tokens (or document existing CSS vars); shelf/module cards `auto-fill` grid on wide desk; compact faces.

# TOUCH
- Desk theme/CSS vars (grep `--` in desk styles / `theme`)
- Shelf / ModuleShelf / card layout CSS

# DONE WHEN
- [ ] Tokens (or documented vars) exist for bg/ink/line/accent used by shelf cards
- [ ] Wide viewport: multiple module cards across — not one skinny stack with empty right half
- [ ] `npm run typecheck` green if TS touched

# DIRECTION AFTER
`INFRA-D1-module-scaffold` — stub for user/third-party modules.

# BANS
- No light-theme flash / white screens
- Don’t redesign markets PulseHome
