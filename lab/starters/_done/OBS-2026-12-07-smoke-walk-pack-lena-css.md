# OBS — smoke:walk-pack fails on lenaHost.css

**When:** 2026-12-07 observe wave (Obs-5)
**Severity:** broke script · charts stay killed as product

## Mechanism

`npm run smoke:walk-pack` → `WalkPackPoster` lazy-loads `LenaViewHost` → Node/tsx hits `ERR_UNKNOWN_FILE_EXTENSION` on `src/ui/lenaHost.css`.

Author path is green (`smoke-desk-walk-author`, `walk:audit`). No `deskPersist` cycle.

## Fix shape

Isolate Lena host from the walk-pack smoke import graph (stub / conditional) without shipping in-desk chart product work.
