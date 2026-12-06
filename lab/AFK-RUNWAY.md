# AFK runway — press go, do not ask

**Purpose:** Codex usage windows burn unattended. The operator only arms an account and says go.

## Live queues (this seat)

| Queue | Path | Role |
|---|---|---|
| Desk burn_order | `lab/starters/desk/*.md` with `burn_order:` | Planned #1–#18 first |
| Already-true park | `lab/starters/desk/_already_true/` | Picker skip — never re-loop |
| Found | `lab/starters/found/` | **~230** open cook tickets after burn_order (contamination + dupes in `_seat_ban/`) |
| Swarm | `lab/starters/swarm/` | **~500** open cook tickets after found |

## Picker
1. Lowest desk `burn_order` (not `_already_true/`, not `DESK-NODE-*` / defer / M0)
2. Then `found/`
3. Then `swarm/`
4. STOP only if operator flag **or** those queues have no open shippable `.md`

## Agent duty before “go”
If found+swarm is thin, **fill it** from `lab/TODO-LIBRARY.md` / ROI plan before arming. Do not make the operator choose a backlog.
