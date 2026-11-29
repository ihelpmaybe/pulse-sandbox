# CEX / Coast / Suggest walk todos

## Walked
- Desk `:5179` · Reset to core → empty (on-map 0). **Blank** adds a blank node — does not clear.
- Suggest → **Add CEX path** → Apply · modules land (Coinbase + Pulse Bridge inbound + PulseX/Piteas/9mm + network; ~5 shelf modules).
- Suggest → **Add Coast + DEX set** → Apply · Coast lands; strip flips to `0xCoast → PulseX · keep ~$972 · fees ~$28`.
- Apply chain **Drop Coinbase** → **Drop bridge-in** · corridor cleans (ids: `entry-0xcoast` + three DEX + `network-pulsechain`).
- **Stamp all** · PulseX + Piteas quote (~few s). **9mm** stayed on `Quoting…` ~20–30s then finished (`≈ 4.81 HEX`). Strip showed `agg Piteas` once quotes raced.
- Fee strip face after Coast path: **keep ~$972 · fees ~$28** readable; next cue prompts Stamp.
- **Save desk** → hard reload · path + fee strip **survived** (Coast + 3 DEX still on map; next = Stamp all).
- Frictions: stacked/overlapping cards after Apply; Atlas can cover fee panels; Blank vs Reset confusion; mid-session Reset (other tab/focus) wiped a dirty desk once during walk.

## Priority todos (P0–P2)
- [x] P0 · 9mm Stamp-all Quoting UI timeout 20s · shipped 2026-11-28 · `NineMmQuotePanel.tsx`
- [x] P0 · Strip “agg X” only with real compare (cue/face) · shipped 2026-11-28 · `deskFeeTally.ts`
- [x] P0 · Suggest-Apply fan-out place · shipped 2026-11-28 · `App.tsx` placeNearView
- [ ] P1 · Rename or clarify **Blank** vs **Reset to core** (Blank ≠ clear desk) · why: walk script + users hit wrong control · suggested owner: `src/App.tsx` toolbar copy
- [ ] P1 · Soften Reset adjacency / confirm when many nodes on map · why: accidental Reset wiped Coast path mid-walk · suggested owner: `src/App.tsx`
- [ ] P1 · Ecosystem Atlas opens huge and covers corridor cards after CEX Apply · why: next-hop Apply/Stamp hard to aim · suggested owner: atlas node defaults / z-order
- [ ] P1 · After clean Coast corridor, Suggest Apply jumps to **Add ProveX + DEX** while Stamp-all is still the money step · why: splits attention before quotes · suggested owner: `src/desk/deskFeeTally.ts` priority order
- [ ] P1 · Stamp-all + Strip should surface per-venue fail/timeout on face (not only Quoting forever) · why: 9mm lag looks like hang · suggested owner: `DeskStrip.tsx` + quote bus settle UI
- [ ] P2 · Dual **Save desk** controls (toolbar + Desk panel) · why: mild chrome noise · suggested owner: toolbar / Desk chrome
- [ ] P2 · on-map count excludes `network-pulsechain` (4 vs 5 nodes) · why: small trust/count confusion · suggested owner: shelf on-map filter
- [ ] P2 · Auto-layout or “Tidy path” after Suggest Apply drops · why: overlap persists even after Drop Coinbase/bridge · suggested owner: desk apply / Fit View companion

## Not bugs / ignore
- Coast fee strip keep/$ (~$972 / ~$28 on $100→10×) works as designed once Coinbase dropped.
- Fee Map prefers Coast when both doors present (copy says so) — not a scoring bug.
- Save → reload survival of Coast corridor works without Load desk.
- 9mm `Wait 3s` polite gate right after reload — expected rate-limit, not a hang.
- Blank adding a blank node is intentional product behavior (naming is the issue).

## Blocked
- None for this lane once rebuilt; one mid-walk Reset (external focus / other tab) briefly wiped state before Save — re-ran Coast path then Save/reload OK.
