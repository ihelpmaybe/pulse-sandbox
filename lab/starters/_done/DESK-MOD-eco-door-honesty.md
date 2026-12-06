---
id: DESK-MOD-eco-door-honesty
sev: P1
lane: desk
group: module
hours: 1
status: reopen
---

# JOB
Honesty for **shared EcoDoor** chrome: every eco catalog door stays labeled door, no fake live/bag/quote.

# DONE WHEN
- Shared `EcoDoorNode` / eco shelf notes stay honest (door ≠ live).
- No fake quotes or bag counts on eco doors.
- `npm run typecheck` green if code touched.

# TOUCH
- `src/EcoDoorNode.tsx`
- `src/modules/reality.ts` (`inferStaticReality` for `eco-*`)

# BANS
- Don’t invent a deep eco-door panel
- Lab HD ≠ Trezor / Origin / mainnet nag
